// spec: P2-M2-02
// The town's day clock: where a teacher or admin is at a given time of day. Pure; times are hours (15.5 = 3:30 pm).
import type { Source } from "../domain/source";
import type { Confidence } from "../domain/types";

export type Status = "school" | "commute" | "home" | "late" | "asleep";
export interface Resident {
  readonly role: "teacher" | "admin";
  /** their profile says they mark after 9 pm */
  readonly late: boolean;
}

export const DAY_START = 6;
export const DAY_END = 23.5;
const WAKE = 6.5;
const SET_OFF = 7.4;
const ARRIVE = 8;
const LEAVE = { teacher: 15.5, admin: 17 } as const;
const TRIP_HOME = 0.75;
const LATE_FROM = 21;
const LATE_UNTIL = 23.4;
const BED = 22.5;

/** 0 = home, 1 = school, while travelling; null otherwise. */
export function commuteAt(r: Resident, t: number): number | null {
  if (t >= SET_OFF && t < ARRIVE) return (t - SET_OFF) / (ARRIVE - SET_OFF);
  const leave = LEAVE[r.role];
  if (t >= leave && t < leave + TRIP_HOME) return 1 - (t - leave) / TRIP_HOME;
  return null;
}

export function statusAt(r: Resident, t: number): Status {
  if (commuteAt(r, t) !== null) return "commute";
  if (t >= ARRIVE && t < LEAVE[r.role]) return "school";
  if (r.late && t >= LATE_FROM && t < LATE_UNTIL) return "late";
  if (t < WAKE || t >= BED) return "asleep";
  return "home";
}

/** How dark the map is: 0 by day, deepening after 5 pm. */
export function nightAt(t: number): number {
  if (t < WAKE) return 0.5;
  if (t < 17) return 0;
  return Math.min(0.55, (t - 17) / 4.5);
}

export function clockLabel(t: number): string {
  const h = Math.floor(t);
  let m = Math.round(((t - h) * 60) / 5) * 5;
  let hh = h;
  if (m === 60) { m = 0; hh += 1; }
  return `${((hh + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${hh < 12 ? "am" : "pm"}`;
}

const fact = (src: Source, id: string, key: string) => src.getProfile(id)?.facts.find((f) => f.key === key);

export function residentOf(src: Source, personId: string): Resident {
  const p = src.getProfile(personId)!.person;
  if (p.role === "student") throw new Error(`${personId} is a student: only teachers and admins live on the map`);
  return { role: p.role, late: fact(src, personId, "marks_after_9pm")?.value === "yes" };
}

/** The words behind a late glow, with where they came from. Undefined for anyone not marked as working late. */
export function lateEvidence(src: Source, personId: string): { text: string; source: string; confidence: Confidence } | undefined {
  if (!residentOf(src, personId).late) return undefined;
  const f = fact(src, personId, "late_night_logins") ?? fact(src, personId, "marks_after_9pm")!;
  return { text: f.key === "late_night_logins" ? f.value : "marks after 9 pm", source: f.source, confidence: f.confidence };
}
