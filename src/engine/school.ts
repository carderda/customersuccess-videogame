import type { Source } from "../domain/source";
import type { Account, Risk, WeekItem } from "../domain/types";
import { warmthOf } from "./warmth";
import { releasedItems } from "./term";

const DAY = 86_400_000;
const monday = (src: Source, week: number) => src.getTerm().weeks.find((w) => w.n === week);

/** Whole weeks from the Monday of `week` to the renewal date; undefined when the date isn't on file. */
export function weeksToRenewal(src: Source, a: Account, week: number): number | undefined {
  const w = monday(src, week);
  if (!a.renewsOn || !w) return undefined;
  return Math.round((new Date(`${a.renewsOn}T00:00:00`).getTime() - new Date(`${w.start}T00:00:00`).getTime()) / (7 * DAY));
}

export type Trend = "up" | "flat" | "down";

export interface Contact {
  readonly personId: string;
  readonly name: string;
  /** Latest email, call or ticket from them released by then. Chat is overheard, not a contact. */
  readonly lastContact?: { readonly at: string; readonly channel: "email" | "call" | "ticket" };
}

export interface SchoolFacts {
  readonly seats?: number;
  /** Teachers with any task on the platform (AI or by hand) this week. */
  readonly active: number;
  readonly activeIds: readonly string[];
  /** Platform use per school day, this week vs two full weeks before (one in week 2); none in a short week. */
  readonly trend?: Trend;
  readonly champion?: Contact;
  readonly signer?: Contact;
  readonly valueUsd?: number;
  readonly expansion?: string;
  readonly renewalWeeks?: number;
  /** The week is still under way: seats and usage are "so far". */
  readonly partial: boolean;
}

const staffAt = (src: Source, accountId: string) => src.listPeople().filter((p) => p.accountId === accountId && p.role !== "student");

function weekItems(src: Source, accountId: string, week: number, now: Date): WeekItem[] {
  return staffAt(src, accountId).flatMap((p) => releasedItems(src, p.id, now).filter((i) => i.week === week));
}

const onPlatform = (i: WeekItem) => i.kind === "task" && i.task!.mode !== "off";

const startOf = (src: Source, week: number) => new Date(`${monday(src, week)!.start}T00:00:00`).getTime();
/** How far into `week` the player is: the whole week once it is over. */
const elapsed = (src: Source, week: number, now: Date) => Math.min(7 * DAY, Math.max(0, now.getTime() - startOf(src, week)));
/** The week isn't over yet (before its Saturday): its numbers are "so far". */
export const isPartialWeek = (src: Source, week: number, now: Date) => elapsed(src, week, now) < 5 * DAY;

/** On-platform tasks in the first `upTo` ms of a week, so a live week is compared with the same stretch of an earlier one. */
function used(src: Source, accountId: string, week: number, upTo: number, now: Date): number {
  const s = startOf(src, week);
  return weekItems(src, accountId, week, now).filter((i) => onPlatform(i) && new Date(i.at).getTime() - s <= upTo).length;
}

/** A change under 25% either way reads as flat: weekly use is noisy. */
export const TREND_BAND = 0.25;

/** A short week (Thanksgiving) has too little use to read a trend from, so it is never compared with. */
const fullWeek = (src: Source, week: number) => (monday(src, week)?.schoolDays ?? 0) >= 5;

function trendOf(src: Source, accountId: string, week: number, now: Date): Trend | undefined {
  if (week < 2 || !fullWeek(src, week)) return undefined;
  // two weeks back, or further back past a short week; one week back only in week 2
  let ref = Math.max(1, week - 2);
  while (ref > 1 && !fullWeek(src, ref)) ref--;
  // same stretch of both weeks: on Monday morning, Monday morning of the earlier week (both full weeks, so the same school days)
  const upTo = elapsed(src, week, now);
  const before = used(src, accountId, ref, upTo, now);
  const after = used(src, accountId, week, upTo, now);
  if (before === 0) return after > 0 ? "up" : "flat";
  if (after > before * (1 + TREND_BAND)) return "up";
  if (after < before * (1 - TREND_BAND)) return "down";
  return "flat";
}

function contactOf(src: Source, personId: string | undefined, week: number, now: Date): Contact | undefined {
  const p = personId ? src.listPeople().find((x) => x.id === personId) : undefined;
  if (!p) return undefined;
  const last = releasedItems(src, p.id, now)
    .filter((i) => i.week <= week && i.kind === "words" && i.words!.channel !== "chat")
    .at(-1);
  return { personId: p.id, name: p.name, lastContact: last && { at: last.at, channel: last.words!.channel as "email" | "call" | "ticket" } };
}

// spec: P2-M4-03 — what the contract record and the week's data say about a school.
export function schoolFacts(src: Source, accountId: string, week: number, now: Date): SchoolFacts {
  const a = src.listAccounts().find((x) => x.id === accountId)!;
  const items = weekItems(src, accountId, week, now);
  const teachers = staffAt(src, accountId).filter((p) => p.role === "teacher");
  const activeIds = teachers.filter((t) => items.some((i) => i.personId === t.id && onPlatform(i))).map((t) => t.id);
  return {
    seats: a.contract?.seats,
    active: activeIds.length,
    activeIds,
    trend: trendOf(src, accountId, week, now),
    champion: contactOf(src, a.contract?.championId, week, now),
    signer: contactOf(src, a.contract?.signerId, week, now),
    valueUsd: a.contract?.valueUsd,
    expansion: a.contract?.expansion,
    renewalWeeks: weeksToRenewal(src, a, week),
    partial: isPartialWeek(src, week, now),
  };
}

/** Points each signal adds to a school's risk score (P2-M4-04). 4+ is high, 2–3 medium, below 2 low. */
export const RISK_RULES = {
  renewalWithin6: 2,
  renewalWithin10: 1,
  renewalUnknown: 1,
  noSigner: 2,
  usageDown: 2,
  usageUp: -1,
  perTicket: 1,
  maxTickets: 2,
  /** At most half the seats bought were used this week. */
  fewSeatsUsed: 1,
  /** At least half the staff with a warmth reading this week are cool (P2-M4-06). */
  staffCool: 1,
  /** The person who signs the renewal is cool this week. */
  signerCool: 2,
  /** Everyone with a reading is warm. */
  allWarm: -1,
} as const;

export interface RiskRead {
  readonly level: Risk;
  readonly score: number;
  /** The two strongest reasons, strongest first (empty when low and nothing stands out). */
  readonly reasons: readonly string[];
}

const levelOf = (score: number): Risk => (score >= 4 ? "high" : score >= 2 ? "medium" : "low");

const RANK: Record<Risk, number> = { low: 0, medium: 1, high: 2 };
const LEVELS: readonly Risk[] = ["low", "medium", "high"];

/** Risk reads are pure in (source, school, week, release time): keep them, since the map asks every frame and each week needs the one before. */
const cache = new WeakMap<Source, Map<string, RiskRead>>();

// spec: P2-M4-04 — risk is worked out each week from the signals, not read from the seed.
// Risk rises as soon as the signals say so, but eases one level a week at most: fire dies down to smoke before it goes out,
// so the map never flips from high to low with nothing on screen to explain it (review round 2, 12 Dec 2026).
export function riskOf(src: Source, accountId: string, week: number, now: Date): RiskRead {
  let m = cache.get(src);
  if (!m) cache.set(src, (m = new Map()));
  if (m.size > 2000) m.clear();
  const key = `${accountId}|${week}|${Math.floor(now.getTime() / 60_000)}`;
  const hit = m.get(key);
  if (hit) return hit;
  const raw = rawRisk(src, accountId, week, now);
  const a = src.listAccounts().find((x) => x.id === accountId)!;
  const before: Risk = week <= 1 ? a.attributes.risk : riskOf(src, accountId, week - 1, now).level;
  // week 1 has nothing to compare yet: it is exactly the risk the school was handed over with (SPEC CHANGE 2026-12-12)
  const floor = week <= 1 ? RANK[before] : RANK[before] - 1;
  let out = raw;
  if (week <= 1 ? raw.level !== before : RANK[raw.level] < floor) {
    const level = LEVELS[floor]!;
    const why = week <= 1 ? `handed over as ${before} risk` : `easing from ${before} last week`;
    // held above this week's signals, those signals are reasons for the label, not things to watch
    const reasons = [why, ...(level === "low" ? raw.watch : raw.watch.map((x) => x.replace(/^watch: /, "")))];
    if (reasons.length < 2) reasons.push(raw.context);
    out = { level, score: raw.score, reasons: reasons.slice(0, 2), watch: raw.watch, context: raw.context };
  }
  const result = { level: out.level, score: out.score, reasons: out.reasons };
  m.set(key, result);
  return result;
}

/** This week's signals alone. `watch` holds what pushes risk up even when the level is low. */
function rawRisk(src: Source, accountId: string, week: number, now: Date): RiskRead & { watch: string[]; context: string } {
  const a = src.listAccounts().find((x) => x.id === accountId)!;
  const f = schoolFacts(src, accountId, week, now);
  const parts: [number, string][] = [];
  const w = f.renewalWeeks;
  if (w === undefined) parts.push([RISK_RULES.renewalUnknown, "renewal date unknown"]);
  else if (w <= 0) parts.push([RISK_RULES.renewalWithin6, "renewal due"]);
  else if (w <= 6) parts.push([RISK_RULES.renewalWithin6, `renews in ${w} wks`]);
  else if (w <= 10) parts.push([RISK_RULES.renewalWithin10, `renews in ${w} wks`]);
  if (!f.signer) parts.push([RISK_RULES.noSigner, "no known signer"]);
  if (f.trend === "down") parts.push([RISK_RULES.usageDown, "usage down"]);
  if (f.trend === "up") parts.push([RISK_RULES.usageUp, "usage up"]);
  const tickets = staffAt(src, accountId)
    .flatMap((p) => releasedItems(src, p.id, now))
    .filter((i) => (i.week === week || i.week === week - 1) && i.kind === "words" && i.words!.channel === "ticket").length;
  if (tickets) parts.push([RISK_RULES.perTicket * Math.min(tickets, RISK_RULES.maxTickets), `${tickets} new ticket${tickets > 1 ? "s" : ""}`]);
  // warmth (P2-M4-06): how the people feel, read from their own words, surveys and use
  const reads = staffAt(src, accountId).map((p) => ({ id: p.id, w: warmthOf(src, p.id, week, now).warmth })).filter((r) => r.w);
  const cool = reads.filter((r) => r.w === "cool").length;
  if (reads.length && cool * 2 >= reads.length) parts.push([RISK_RULES.staffCool, `${cool} of ${reads.length} staff cool`]);
  if (f.signer && reads.some((r) => r.id === f.signer!.personId && r.w === "cool")) parts.push([RISK_RULES.signerCool, "the signer is cool"]);
  if (reads.length && reads.every((r) => r.w === "warm")) parts.push([RISK_RULES.allWarm, "everyone warm"]);
  // seats are judged only on a finished week: on a Monday nobody has used it yet
  if (f.seats && !f.partial && f.active <= f.seats / 2) parts.push([RISK_RULES.fewSeatsUsed, `${f.active} of ${f.seats} seats used`]);

  const score = parts.reduce((s, [p]) => s + p, 0);
  let level = levelOf(score);
  // An unknown signer close to (or with no) renewal date is never low.
  if (!f.signer && (w === undefined || w <= 10) && level === "low") level = "medium";
  const up = parts.filter(([p]) => p > 0).sort((x, y) => y[0] - x[0]).map(([, why]) => why);
  const down = parts.filter(([p]) => p < 0).map(([, why]) => why);
  const watch = up.map((why) => `watch: ${why}`);
  let reasons: string[];
  if (level === "low") {
    // the "why" must argue for the label: what keeps it low, then what to keep an eye on
    reasons = [...(down.length ? down : ["no warning signs add up"]), ...watch].slice(0, 2);
  } else {
    reasons = [...up];
    const context = [f.trend ? `usage ${f.trend}` : "first week: nothing to compare yet", w === undefined ? "renewal date unknown" : `renews in ${w} wks`];
    for (const c of context) if (reasons.length < 2 && !reasons.includes(c)) reasons.push(c);
  }
  const context = f.trend ? `usage ${f.trend}` : "first week: nothing to compare yet";
  return { level, score, reasons: reasons.slice(0, 2), watch: watch.slice(0, 1), context };
}
