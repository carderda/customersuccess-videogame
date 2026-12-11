// spec: P2-M1-05
import { MOMENTS, momentById, type Moment } from "./moments";

/** One person's pass through their day. path = moments visited (in order); null current = day over. */
export interface Day {
  readonly personId: string;
  readonly path: readonly string[];
  readonly choices: readonly string[];
  readonly current: string | null;
}

export function startDay(personId: string, role: "teacher" | "admin"): Day {
  const first = MOMENTS.find((m) => m.role === role && m.slot === 0)!;
  return { personId, path: [first.id], choices: [], current: first.id };
}

export const currentMoment = (d: Day): Moment | undefined => (d.current ? momentById(d.current) : undefined);
export const isDayOver = (d: Day): boolean => d.current === null;

export function choose(d: Day, choiceId: string): Day {
  const m = currentMoment(d);
  if (!m) throw new Error("the day is over");
  const c = m.choices.find((x) => x.id === choiceId);
  if (!c) throw new Error(`no choice ${choiceId} at ${m.id}`);
  return { ...d, choices: [...d.choices, c.id], current: c.next, path: c.next ? [...d.path, c.next] : d.path };
}
