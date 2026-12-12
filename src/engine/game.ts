// The whole run's state, driven by the screens. Pure: every function returns a new Game.
import type { Source } from "../domain/source";
import { riskOf, type RiskRead } from "./school";
import { bubbles, type Bubble } from "./bubbles";
import { choose, currentMoment, isDayOver, startDay, type Day } from "./day";
import { decide, startNoticing, submitNote, type Noticing } from "./noticing";
import { chapters, currentChapter, isChapterComplete, isSweepComplete, LENSES, startRoam, startSweep, visit, type Chapter, type Lens, type Sweep, type SweepKind } from "./sweep";
import { proposalsOf } from "./noticing";
import { releasedItems } from "./term";

export interface GapMet {
  readonly id: string;
  readonly personId: string;
  readonly question: string;
}

/** A note the player pins on the map, at the clock time they pinned it (P2-M2-05). */
export interface Pin {
  readonly id: string;
  /** hours, e.g. 21.67 = 9:40 pm */
  readonly at: number;
  readonly text: string;
}

/** The town sweep's ending: the player's own closing note first, then the game's proposals per lens group. */
export interface Closing {
  readonly note: string;
  /** one noticing per lens group that has people the player played, restricted to those people */
  readonly groups: readonly Noticing[];
}

export interface Game {
  readonly lens: SweepKind;
  readonly sweep: Sweep;
  readonly roles: Readonly<Record<string, "teacher" | "admin">>;
  /** the person being played right now */
  readonly active?: Day;
  /** finished days, by person: the comic page draws these */
  readonly days: Readonly<Record<string, Day>>;
  /** `${personId}|${bubbleId}` of every bubble the player popped */
  readonly popped: readonly string[];
  readonly gapsMet: readonly GapMet[];
  readonly noticings: Readonly<Record<string, Noticing>>;
  readonly pins: readonly Pin[];
  readonly closing?: Closing;
  /** The term week this sweep plays (M4). Undefined only for old non-town games. */
  readonly week?: number;
}

export function newGame(src: Source, lens: Lens): Game {
  const roles: Record<string, "teacher" | "admin"> = {};
  for (const p of src.listPeople()) if (p.role !== "student") roles[p.id] = p.role;
  return { lens, sweep: startSweep(src, lens), roles, days: {}, popped: [], gapsMet: [], noticings: {}, pins: [] };
}

// spec: P2-M2-04
/** The town sweep: the map is the hub; any school, any person, any order. */
export function newTownGame(src: Source, week?: number): Game {
  return { ...newGame(src, "risk"), lens: "town", sweep: startRoam(src), week };
}

/** A school's risk for the week being played (P2-M4-04); a game without a week falls back to the seed. */
export function riskFor(src: Source, g: Game, accountId: string, now: Date = new Date()): RiskRead {
  if (g.week) return riskOf(src, accountId, g.week, now);
  return { level: src.listAccounts().find((a) => a.id === accountId)!.attributes.risk, score: 0, reasons: [] };
}

const isTown = (g: Game) => g.lens === "town";

/** A finished chapter still waiting for the player's note. */
export const pendingNoticing = (g: Game): Chapter | undefined =>
  isTown(g) ? undefined : g.sweep.chapters.find((c) => isChapterComplete(g.sweep, c.id) && !g.noticings[c.id]?.note);

export const isFinished = (g: Game): boolean => (isTown(g) ? !!g.closing && !g.active : isSweepComplete(g.sweep) && !pendingNoticing(g) && !g.active);

/** Town sweep: Finish is open once one person's day is done, nobody is mid-day, and the closing note isn't written yet. */
export const canFinish = (g: Game): boolean => isTown(g) && !g.active && g.sweep.visited.size > 0 && !g.closing;

export function enterPerson(g: Game, personId: string): Game {
  if (g.active) throw new Error("finish the current person's day first");
  if (g.closing) throw new Error("the sweep is closed");
  if (pendingNoticing(g)) throw new Error("notice the finished chapter first");
  if (g.sweep.visited.has(personId)) throw new Error(`${personId} is already visited`);
  if (isTown(g)) {
    if (!g.roles[personId]) throw new Error(`${personId} is not a teacher or admin`);
  } else if (!currentChapter(g.sweep)?.personIds.includes(personId)) throw new Error(`${personId} is not in the current chapter`);
  return { ...g, active: startDay(personId, g.roles[personId]!) };
}

export function chooseOption(g: Game, choiceId: string): Game {
  if (!g.active) throw new Error("nobody is being played");
  const day = choose(g.active, choiceId);
  if (!isDayOver(day)) return { ...g, active: day };
  const { active: _done, ...rest } = g;
  return { ...rest, days: { ...g.days, [day.personId]: day }, sweep: visit(g.sweep, day.personId) };
}

/** Pop a bubble. A gap bubble logs itself the first time it is tapped. */
export function tapBubble(g: Game, src: Source, b: Bubble): Game {
  const day = g.active;
  const m = day && currentMoment(day);
  if (!day || !m || !bubbles(src, day.personId, m.id).some((x) => x.id === b.id)) throw new Error("that bubble is not on screen");
  const key = `${day.personId}|${b.id}`;
  const popped = g.popped.includes(key) ? g.popped : [...g.popped, key];
  const gapsMet = b.gap && !g.gapsMet.some((x) => x.id === b.gap!.id) ? [...g.gapsMet, { id: b.gap.id, personId: day.personId, question: b.gap.question }] : g.gapsMet;
  return { ...g, popped, gapsMet };
}

export function submitChapterNote(g: Game, src: Source, chapterId: string, note: string): Game {
  const ch = g.sweep.chapters.find((c) => c.id === chapterId);
  if (!ch || !isChapterComplete(g.sweep, chapterId)) throw new Error("the chapter is not finished");
  return { ...g, noticings: { ...g.noticings, [chapterId]: submitNote(src, startNoticing(ch), note) } };
}

export function decideProposal(g: Game, chapterId: string, proposalId: string, choice: "keep" | "drop"): Game {
  const n = g.noticings[chapterId];
  if (!n) throw new Error("no note for that chapter yet");
  return { ...g, noticings: { ...g.noticings, [chapterId]: decide(n, proposalId, choice) } };
}

/** Worries and gaps the player has found at one school so far: shown on its renewal track (information, not a score). */
export function schoolSignals(src: Source, g: Game, accountId: string): { worries: number; gaps: number } {
  const here = new Set(src.listPeople().filter((p) => p.accountId === accountId).map((p) => p.id));
  // one per person and worry rule: a worry seen at two moments, or one citing many students, counts once
  const worries = new Set<string>();
  for (const key of g.popped) {
    const [personId, bubbleId] = key.split("|") as [string, string];
    if (!here.has(personId)) continue;
    const b = bubbles(src, personId, bubbleId.split(":")[0]!).find((x) => x.id === bubbleId);
    if (b?.kind === "worry") worries.add(`${personId}:${b.ruleId}`);
  }
  return { worries: worries.size, gaps: g.gapsMet.filter((m) => here.has(m.personId)).length };
}

// spec: P2-M4-05
/** Opening a school's page shows every person's week at once: they all count as seen. */
export function openSchool(g: Game, src: Source, accountId: string): Game {
  if (g.closing) throw new Error("the sweep is closed");
  const ids = src.listPeople().filter((p) => p.accountId === accountId && g.roles[p.id]).map((p) => p.id);
  let sweep = g.sweep;
  for (const id of ids) if (!sweep.visited.has(id)) sweep = visit(sweep, id);
  return sweep === g.sweep ? g : { ...g, sweep };
}

/** Tap a bubble on a person's strip: their words or survey answer, released this week. */
export function tapItem(g: Game, src: Source, personId: string, itemId: string, now: Date = new Date()): Game {
  if (g.closing) throw new Error("the sweep is closed");
  const item = releasedItems(src, personId, now).find((i) => i.id === itemId && i.week === g.week);
  if (!item || (item.kind !== "words" && item.kind !== "survey")) throw new Error("that bubble is not on screen");
  const key = `${personId}|${itemId}`;
  return g.popped.includes(key) ? g : { ...g, popped: [...g.popped, key] };
}

// spec: P2-M2-05
export function addPin(g: Game, text: string, at: number): Game {
  const t = text.trim();
  if (!t) throw new Error("write something to pin");
  if (g.closing) throw new Error("the sweep is closed");
  return { ...g, pins: [...g.pins, { id: `pin-${g.pins.length + 1}`, at, text: t.slice(0, 280) }] };
}

/**
 * The closing note: the player's words go in first; only then are proposals worked out, per lens group,
 * over the people the player actually played. A trait with exactly the same holders in two groups is proposed once.
 */
export function submitClosingNote(g: Game, src: Source, note: string): Game {
  if (!canFinish(g)) throw new Error("play at least one person, and finish their day, before closing");
  const played = g.sweep.visited;
  const groups: Noticing[] = [];
  const seen = new Set<string>();
  for (const lens of LENSES) {
    for (const ch of chapters(src, lens)) {
      const personIds = ch.personIds.filter((id) => played.has(id));
      if (personIds.length === 0) continue;
      const n = submitNote(src, startNoticing({ ...ch, personIds }), note);
      const fresh = proposalsOf(n).filter((p) => {
        const key = `${p.role}|${p.scope}|${p.key}|${[...p.holders].sort().join(",")}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      groups.push({ ...n, proposals: fresh } as Noticing);
    }
  }
  return { ...g, closing: { note: note.trim(), groups } };
}

export function decideClosing(g: Game, chapterId: string, proposalId: string, choice: "keep" | "drop"): Game {
  if (!g.closing) throw new Error("write your closing note first");
  const groups = g.closing.groups.map((n) => (n.chapter.id === chapterId ? decide(n, proposalId, choice) : n));
  if (groups.every((n, i) => n === g.closing!.groups[i])) throw new Error(`no group ${chapterId}`);
  return { ...g, closing: { ...g.closing, groups } };
}
