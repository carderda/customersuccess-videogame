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

export type MapState = "seen" | "now" | "unseen";
export interface DayMap {
  readonly nodes: readonly { readonly id: string; readonly slot: 0 | 1 | 2; readonly row: number; readonly state: MapState }[];
  readonly edges: readonly { readonly from: string; readonly to: string; readonly taken: boolean }[];
}

/** A person's day as a small map: every moment of their role by slot, what was seen, where they are now, and the path taken. */
export function dayMap(role: "teacher" | "admin", d: Day | undefined): DayMap {
  const ms = MOMENTS.filter((m) => m.role === role);
  const nodes = ms.map((m) => ({
    id: m.id, slot: m.slot, row: ms.filter((x) => x.slot === m.slot).indexOf(m),
    state: (d?.current === m.id ? "now" : d?.path.includes(m.id) ? "seen" : "unseen") as MapState,
  }));
  const path = d?.path ?? [];
  const edges = ms.flatMap((m) => [...new Set(m.choices.map((c) => c.next).filter((n): n is string => !!n))].map((to) => ({
    from: m.id, to, taken: path.some((p, i) => p === m.id && path[i + 1] === to),
  })));
  return { nodes, edges };
}
