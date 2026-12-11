// The whole run's state, driven by the screens. Pure: every function returns a new Game.
import type { Source } from "../domain/source";
import { bubbles, type Bubble } from "./bubbles";
import { choose, currentMoment, isDayOver, startDay, type Day } from "./day";
import { decide, startNoticing, submitNote, type Noticing } from "./noticing";
import { currentChapter, isChapterComplete, isSweepComplete, startSweep, visit, type Chapter, type Lens, type Sweep } from "./sweep";

export interface GapMet {
  readonly id: string;
  readonly personId: string;
  readonly question: string;
}

export interface Game {
  readonly lens: Lens;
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
}

export function newGame(src: Source, lens: Lens): Game {
  const roles: Record<string, "teacher" | "admin"> = {};
  for (const p of src.listPeople()) if (p.role !== "student") roles[p.id] = p.role;
  return { lens, sweep: startSweep(src, lens), roles, days: {}, popped: [], gapsMet: [], noticings: {} };
}

/** A finished chapter still waiting for the player's note. */
export const pendingNoticing = (g: Game): Chapter | undefined =>
  g.sweep.chapters.find((c) => isChapterComplete(g.sweep, c.id) && !g.noticings[c.id]?.note);

export const isFinished = (g: Game): boolean => isSweepComplete(g.sweep) && !pendingNoticing(g) && !g.active;

export function enterPerson(g: Game, personId: string): Game {
  if (g.active) throw new Error("finish the current person's day first");
  if (pendingNoticing(g)) throw new Error("notice the finished chapter first");
  if (g.sweep.visited.has(personId)) throw new Error(`${personId} is already visited`);
  if (!currentChapter(g.sweep)?.personIds.includes(personId)) throw new Error(`${personId} is not in the current chapter`);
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
