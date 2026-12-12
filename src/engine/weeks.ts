// spec: P2-M4-02 — played weeks are locked; missed weeks are caught up in order or skipped, and a skipped week stays skipped.

export interface WeekLog {
  /** Weeks already decided: played (locked) or skipped (never playable again). */
  readonly done: Readonly<Record<number, "played" | "skipped">>;
  /** The week being played; undefined when caught up (or before the term). */
  readonly playing: number | undefined;
}

const lastDone = (log: WeekLog) => Math.max(0, ...Object.keys(log.done).map(Number));

/** Weeks the player may play now: every released week after the last decided one. */
export function offeredWeeks(log: WeekLog, current: number): number[] {
  const out: number[] = [];
  for (let w = lastDone(log) + 1; w <= current; w++) out.push(w);
  return out;
}

/** A fresh run starts on the earliest released week: catch up in order by default. */
export function newWeekLog(current: number): WeekLog {
  return { done: {}, playing: current >= 1 ? 1 : undefined };
}

/**
 * Play week `n` instead: allowed only for an offered week, and only before anything is played in the current one.
 * Every missed week before `n` becomes skipped, for good.
 */
export function chooseWeek(log: WeekLog, n: number, current: number, started: boolean): WeekLog {
  if (!offeredWeeks(log, current).includes(n)) throw new Error(`week ${n} is not open`);
  if (started && n !== log.playing) throw new Error("this week is under way: finish it first");
  const done = { ...log.done };
  for (let w = lastDone(log) + 1; w < n; w++) done[w] = "skipped";
  return { done, playing: n };
}

/** Lock the week being played and move on to the next missed one, if any. */
export function finishWeek(log: WeekLog, current: number): WeekLog {
  const n = log.playing;
  if (n === undefined || log.done[n]) throw new Error("no open week to finish");
  const done = { ...log.done, [n]: "played" as const };
  const next = offeredWeeks({ done, playing: undefined }, current)[0];
  return { done, playing: next };
}
