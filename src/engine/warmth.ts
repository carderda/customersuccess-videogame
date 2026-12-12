// spec: P2-M4-06
// A person's warmth toward the platform each week, read only from released evidence:
// their own words (each scripted line carries its tone), survey answers, and how their use shifted.
import type { Source } from "../domain/source";
import type { Warmth, WeekItem } from "../domain/types";
import { releasedItems } from "./term";

export interface Evidence {
  readonly kind: "words" | "survey" | "usage" | "steady";
  /** what the player reads on hover */
  readonly text: string;
}

export interface WarmthRead {
  /** undefined = no evidence this week: a grey "?" */
  readonly warmth?: Warmth;
  readonly evidence: readonly Evidence[];
}

const LEVELS: readonly Warmth[] = ["cool", "mixed", "warm"];
const idx = (w: Warmth) => LEVELS.indexOf(w);
/** Survey answers are 0–10: 0–4 cool, 5–6 mixed, 7–10 warm. */
export const surveyWarmth = (score: number): Warmth => (score <= 4 ? "cool" : score <= 6 ? "mixed" : "warm");

const MODE_SCORE = { off: 0, "by-hand": 1, ai: 2 } as const;
const tasks = (items: readonly WeekItem[]) => items.filter((i) => i.kind === "task");
/** Use level from the tasks alone: mostly AI = warm, mostly off = cool. */
function useLevel(items: readonly WeekItem[]): Warmth | undefined {
  const t = tasks(items);
  if (!t.length) return undefined;
  const ai = t.filter((i) => i.task!.mode === "ai").length / t.length;
  const off = t.filter((i) => i.task!.mode === "off").length / t.length;
  return ai >= 0.6 ? "warm" : off >= 0.5 ? "cool" : "mixed";
}
/** Tasks that moved toward (+) or away from (−) the platform since the last week they happened. */
function shifts(now: readonly WeekItem[], before: readonly WeekItem[]): { up: string[]; down: string[] } {
  const up: string[] = [], down: string[] = [];
  for (const t of tasks(now)) {
    const prev = tasks(before).find((b) => b.task!.type === t.task!.type);
    if (!prev) continue;
    const d = MODE_SCORE[t.task!.mode] - MODE_SCORE[prev.task!.mode];
    const name = t.task!.type.replace("-", " ");
    if (d > 0) up.push(`${name}: ${prev.task!.mode} → ${t.task!.mode}`);
    if (d < 0) down.push(`${name}: ${prev.task!.mode} → ${t.task!.mode}`);
  }
  return { up, down };
}

const CH = { ticket: "ticket", email: "email", call: "call", chat: "chat" } as const;

/**
 * Warmth for each week 1..upTo. Direct words and surveys decide a week; without them a shift in use moves
 * last week's warmth one step; steady use (or a "same as last week") carries it; a week with no logins and no words is "?".
 */
export function warmthSeries(src: Source, personId: string, upTo: number, now: Date = new Date()): WarmthRead[] {
  const all = releasedItems(src, personId, now);
  const out: WarmthRead[] = [];
  let last: Warmth | undefined;
  let lastTasks: WeekItem[] = [];
  for (let w = 1; w <= upTo; w++) {
    const items = all.filter((i) => i.week === w);
    const ev: Evidence[] = [];
    const direct: Warmth[] = [];
    for (const i of items) {
      if (i.kind === "words") { direct.push(i.words!.tone); ev.push({ kind: "words", text: `${CH[i.words!.channel]}: “${i.words!.text}”` }); }
      if (i.kind === "survey") { direct.push(surveyWarmth(i.survey!.score)); ev.push({ kind: "survey", text: `survey ${i.survey!.score}/10: “${i.survey!.comment}”` }); }
    }
    const { up, down } = shifts(items, lastTasks);
    for (const s of up) ev.push({ kind: "usage", text: `moved onto the platform: ${s}` });
    for (const s of down) ev.push({ kind: "usage", text: `moved off: ${s}` });
    let warmth: Warmth | undefined;
    if (direct.length) {
      // the latest words weigh most: average, ties broken toward the last thing said
      const avg = direct.reduce((a, d) => a + idx(d), 0) / direct.length;
      warmth = Number.isInteger(avg * 2) && !Number.isInteger(avg) ? direct[direct.length - 1] : LEVELS[Math.round(avg)];
    } else if (last && (up.length || down.length)) {
      // one step toward how they use it overall, never past it: one task moving doesn't make a whole person warm
      const net = Math.sign(up.length - down.length);
      const cap = useLevel(items);
      let next = idx(last) + net;
      if (cap && net > 0) next = Math.min(next, Math.max(idx(last), idx(cap)));
      if (cap && net < 0) next = Math.max(next, Math.min(idx(last), idx(cap)));
      warmth = LEVELS[Math.max(0, Math.min(2, next))];
    } else if (items.some((i) => i.kind === "quiet" && i.quiet === "no-logins")) {
      // no logins and nothing said: work done off the platform tells us nothing about how they feel
    } else if (items.some((i) => i.kind === "quiet" && i.quiet === "same-as-last") || tasks(items).length) {
      warmth = last ?? useLevel(items) ?? useLevel(lastTasks);
      if (warmth) ev.push({ kind: "steady", text: last ? `same use as last week, so still ${warmth}` : `uses the platform: ${describe(items)}` });
    }
    if (tasks(items).length) lastTasks = items;
    if (warmth) last = warmth;
    out.push({ warmth, evidence: ev.slice(0, 3) });
  }
  return out;
}

function describe(items: readonly WeekItem[]): string {
  const t = tasks(items);
  const n = (m: string) => t.filter((i) => i.task!.mode === m).length;
  return [n("ai") && `${n("ai")} with AI`, n("by-hand") && `${n("by-hand")} by hand`, n("off") && `${n("off")} off it`].filter(Boolean).join(", ");
}

export const warmthOf = (src: Source, personId: string, week: number, now: Date = new Date()): WarmthRead =>
  warmthSeries(src, personId, week, now)[week - 1] ?? { evidence: [] };
