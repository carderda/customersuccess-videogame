import type { Account, Confidence, Event, Fact, Person, SchoolClass } from "../domain/types";

/**
 * The invented world: 6 schools, 12 teachers, 6 admins, and one class of 15–20 anonymous students per teacher.
 * No real people, schools or company data (see docs/DATA.md).
 *
 * Only teachers and admins are playable. Students are evidence: their facts show up in teacher and admin bubbles.
 * Authored on purpose so that:
 *  (a) insights can be derived by combining facts (late marking + no AI trial → AI marking would give nights back),
 *  (b) some facts are missing (gaps): why teachers mark late, whether admins see usage reports, some students' homework time,
 *  (c) each lens has at least one planted shared trait, and no accidental ones (listed in patterns.ts, checked by a test).
 */

export const accounts: Account[] = [
  { id: "kestrel-bay", name: "Kestrel Bay College", attributes: { risk: "high", location: "metro", institutionType: "traditional" }, renewsOn: "2027-01-18", contract: { seats: 5, valueUsd: 18000, signerId: "hale" } },
  { id: "harlow-grove", name: "Harlow Grove Public School", attributes: { risk: "high", location: "regional", institutionType: "traditional" }, renewsOn: "2027-02-15", contract: { seats: 4, valueUsd: 9500, championId: "marco", signerId: "june" } },
  { id: "banksia-heights", name: "Banksia Heights High", attributes: { risk: "medium", location: "metro", institutionType: "traditional" }, renewsOn: "2027-04-26", contract: { seats: 6, valueUsd: 22000, championId: "kofi", signerId: "ruth", expansion: "the science department asked for a demo" } },
  { id: "wattle-creek", name: "Wattle Creek Virtual Academy", attributes: { risk: "medium", location: "remote", institutionType: "distance-ed" }, renewsOn: "2027-03-29", contract: { seats: 3, valueUsd: 7200, championId: "mae", signerId: "dev", expansion: "a sister virtual school in the same district" } },
  { id: "north-point", name: "North Point Tutoring", attributes: { risk: "low", location: "metro", institutionType: "tutoring" }, renewsOn: "2027-07-05", contract: { seats: 2, valueUsd: 4800, championId: "arlo", expansion: "a second center opening in spring" } },
  { id: "red-gum", name: "Red Gum Learning Center", attributes: { risk: "low", location: "regional", institutionType: "tutoring" }, contract: { seats: 3, valueUsd: 3600, championId: "gus" } },
];

const P = (id: string, name: string, role: Person["role"], accountId: string): Person => ({ id, name, role, accountId });

const staff: Person[] = [
  P("dana", "Dana Whitlow", "teacher", "kestrel-bay"),
  P("priya", "Priya Anand", "teacher", "kestrel-bay"),
  P("callum", "Callum Reyes", "teacher", "kestrel-bay"),
  P("hale", "Mr Hale", "admin", "kestrel-bay"),
  P("ines", "Ines Calder", "teacher", "harlow-grove"),
  P("marco", "Marco Bellini", "teacher", "harlow-grove"),
  P("june", "June Whitaker", "admin", "harlow-grove"),
  P("kofi", "Kofi Mensah", "teacher", "banksia-heights"),
  P("elena", "Elena Duarte", "teacher", "banksia-heights"),
  P("ruth", "Ruth Tanaka", "admin", "banksia-heights"),
  P("mae", "Mae Lindqvist", "teacher", "wattle-creek"),
  P("rafi", "Rafi Okafor", "teacher", "wattle-creek"),
  P("dev", "Dev Sharma", "admin", "wattle-creek"),
  P("arlo", "Arlo Finch", "teacher", "north-point"),
  P("hamish", "Hamish Doyle", "admin", "north-point"),
  P("noor", "Noor Haddad", "teacher", "red-gum"),
  P("gus", "Gus Halloran", "teacher", "red-gum"),
  P("wren", "Wren Abbott", "admin", "red-gum"),
];

// ---------- teacher and admin facts: [key, value, source, confidence] ----------
type Row = [string, string, string, Confidence];
const authored: Record<string, Row[]> = {
  // Kestrel Bay (high risk, metro, traditional)
  dana: [
    ["parents_ask_about_ai", "yes", "check-in notes", 2],
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "14 of the last 20 nights", "usage log", 3],
    ["ai_marking_trial", "not started", "feature flags", 4],
    ["proud_of", "9th-grade results up on last quarter", "check-in notes", 2],
    ["worry", "report-card deadline in 2 weeks", "check-in notes", 2],
  ],
  priya: [
    ["parents_ask_about_ai", "yes", "check-in notes", 2],
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "11 of the last 20 nights", "usage log", 3],
    ["ai_marking_trial", "trialled once, stopped", "feature flags", 3],
    ["worry", "the AI marks feel generic", "support ticket", 2],
  ],
  callum: [
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "10 of the last 20 nights", "usage log", 2],
    ["ai_marking_trial", "not started", "feature flags", 4],
    ["worry", "lab reports pile up before each break", "check-in notes", 1],
  ],
  hale: [
    ["trusts_platform", "yes", "renewal call notes", 2],
    ["renewal_owner_unclear", "no", "contract record", 3],
    ["worry", "budget for next year", "renewal call notes", 2],
    ["proud_of", "school-wide rollout last year", "renewal call notes", 2],
  ],
  // Harlow Grove (high risk, regional, traditional)
  ines: [
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "12 of the last 20 nights", "usage log", 3],
    ["ai_marking_trial", "not started", "feature flags", 4],
    ["patchy_internet_at_home", "yes", "support ticket", 2],
    ["trusts_platform", "wary", "check-in notes", 2],
  ],
  marco: [
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "9 of the last 20 nights", "usage log", 2],
    ["ai_marking_trial", "using", "feature flags", 4],
    ["patchy_internet_at_home", "yes", "support ticket", 2],
    ["proud_of", "built the 10th-grade rubric bank", "check-in notes", 2],
  ],
  june: [
    ["trusts_platform", "wary", "check-in notes", 2],
    ["renewal_owner_unclear", "no", "contract record", 3],
    ["worry", "internet outages across town", "check-in notes", 2],
  ],
  // Banksia Heights (medium risk, metro, traditional)
  kofi: [
    ["parents_ask_about_ai", "yes", "check-in notes", 2],
    ["marks_after_9pm", "no", "usage log", 3],
    ["ai_marking_trial", "using", "feature flags", 4],
    ["proud_of", "students ask better questions", "check-in notes", 2],
    ["why_marks_late", "doesn't: marks in a free period", "check-in notes", 2],
  ],
  elena: [
    ["parents_ask_about_ai", "yes", "check-in notes", 2],
    ["marks_after_9pm", "no", "usage log", 2],
    ["ai_marking_trial", "using", "feature flags", 4],
    ["proud_of", "her 7th graders finished the fractions unit early", "check-in notes", 1],
  ],
  ruth: [
    ["trusts_platform", "wary", "procurement email", 2],
    ["renewal_owner_unclear", "no", "contract record", 3],
    ["sees_usage_reports", "monthly", "admin settings", 3],
    ["worry", "parents asking about AI", "procurement email", 2],
  ],
  // Wattle Creek (medium risk, remote, virtual school)
  mae: [
    ["marks_after_9pm", "no", "usage log", 2],
    ["works_offline_first", "yes", "usage log", 3],
    ["worry", "feedback arrives days late by post", "check-in notes", 2],
  ],
  rafi: [
    ["marks_after_9pm", "no", "usage log", 2],
    ["ai_marking_trial", "not started", "feature flags", 4],
    ["worry", "can't see students while they work", "check-in notes", 2],
  ],
  dev: [
    ["trusts_platform", "wary", "check-in notes", 1],
    ["renewal_owner_unclear", "no", "contract record", 3],
    ["sees_usage_reports", "each term", "admin settings", 3],
  ],
  // North Point (low risk, metro, tutoring)
  arlo: [
    ["marks_after_9pm", "no", "usage log", 3],
    ["ai_marking_trial", "using", "feature flags", 4],
    ["proud_of", "every student improved", "check-in notes", 2],
  ],
  hamish: [
    ["renewal_owner_unclear", "yes", "contract record", 3],
    ["trusts_platform", "neutral", "check-in notes", 2],
    ["worry", "owner is overseas until March", "check-in notes", 2],
  ],
  // Red Gum (low risk, regional, tutoring)
  noor: [
    ["marks_after_9pm", "no", "usage log", 2],
    ["patchy_internet_at_home", "yes", "support ticket", 2],
    ["proud_of", "waitlist of new students", "check-in notes", 1],
  ],
  gus: [
    ["marks_after_9pm", "no", "usage log", 2],
    ["ai_marking_trial", "using", "feature flags", 4],
    ["proud_of", "chemistry pass rate up", "check-in notes", 1],
  ],
  wren: [
    ["renewal_owner_unclear", "yes", "contract record", 2],
    ["trusts_platform", "wary", "check-in notes", 1],
  ],
};

// ---------- classes: one per teacher; share of students for whom each fact is true ----------
interface ClassPlan {
  teacherId: string;
  name: string;
  size: number;
  askAi: number;
  patchy: number;
  offline: number;
  after9: number;
  /** share of students with no homework-time data (a gap) */
  hwUnknown: number;
}
const plans: ClassPlan[] = [
  { teacherId: "dana", name: "9th Grade Math", size: 18, askAi: 0.2, patchy: 0.05, offline: 0, after9: 0.3, hwUnknown: 0.1 },
  { teacherId: "priya", name: "11th Grade Math", size: 17, askAi: 0.25, patchy: 0.05, offline: 0, after9: 0.35, hwUnknown: 0.1 },
  { teacherId: "callum", name: "8th Grade Science", size: 19, askAi: 0.15, patchy: 0.1, offline: 0, after9: 0.25, hwUnknown: 0.15 },
  { teacherId: "ines", name: "10th Grade English", size: 16, askAi: 0.3, patchy: 0.65, offline: 0, after9: 0.4, hwUnknown: 0.2 },
  { teacherId: "marco", name: "10th Grade Math", size: 18, askAi: 0.25, patchy: 0.6, offline: 0, after9: 0.3, hwUnknown: 0.1 },
  { teacherId: "kofi", name: "9th Grade Science", size: 20, askAi: 0.7, patchy: 0.05, offline: 0, after9: 0.2, hwUnknown: 0.1 },
  { teacherId: "elena", name: "7th Grade Math", size: 17, askAi: 0.65, patchy: 0.1, offline: 0, after9: 0.15, hwUnknown: 0.2 },
  { teacherId: "mae", name: "9th Grade Math", size: 15, askAi: 0.6, patchy: 0.3, offline: 0.8, after9: 0.1, hwUnknown: 0.3 },
  { teacherId: "rafi", name: "10th Grade English", size: 16, askAi: 0.7, patchy: 0.35, offline: 0.75, after9: 0.1, hwUnknown: 0.25 },
  { teacherId: "arlo", name: "Saturday Math Group", size: 15, askAi: 0.2, patchy: 0, offline: 0, after9: 0.1, hwUnknown: 0 },
  { teacherId: "noor", name: "After-school English", size: 15, askAi: 0.2, patchy: 0.6, offline: 0, after9: 0.2, hwUnknown: 0.1 },
  { teacherId: "gus", name: "11th Grade Chemistry Tutoring", size: 15, askAi: 0.2, patchy: 0.4, offline: 0, after9: 0.2, hwUnknown: 0.1 },
];

/** Deterministic choice of round(share × n) of n students, so the seed is identical on every run. */
function pick(seed: string, n: number, share: number): Set<number> {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let a = h >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = idx[i]!;
    idx[i] = idx[j]!;
    idx[j] = tmp;
  }
  return new Set(idx.slice(0, Math.round(share * n)));
}

const staffById = new Map(staff.map((p) => [p.id, p]));

export const classes: SchoolClass[] = plans.map((c) => ({
  id: `${c.teacherId}-class`,
  name: c.name,
  teacherId: c.teacherId,
  accountId: staffById.get(c.teacherId)!.accountId,
}));

const students: Person[] = [];
const studentRows: Record<string, Row[]> = {};
for (const c of plans) {
  const classId = `${c.teacherId}-class`;
  const askAi = pick(`${classId}:ai`, c.size, c.askAi);
  const patchy = pick(`${classId}:net`, c.size, c.patchy);
  const offline = pick(`${classId}:offline`, c.size, c.offline);
  const after9 = pick(`${classId}:hw9`, c.size, c.after9);
  const hwUnknown = pick(`${classId}:hw?`, c.size, c.hwUnknown);
  for (let i = 0; i < c.size; i++) {
    const id = `${classId}-s${String(i + 1).padStart(2, "0")}`;
    students.push({ id, name: `Student ${i + 1}`, role: "student", accountId: staffById.get(c.teacherId)!.accountId, classId });
    const rows: Row[] = [
      ["asks_ai_before_teacher", askAi.has(i) ? "yes" : "no", "usage log", 3],
      ["patchy_internet_at_home", patchy.has(i) ? "yes" : "no", "support tickets", 2],
      ["works_offline_first", offline.has(i) ? "yes" : "no", "usage log", 3],
    ];
    if (!hwUnknown.has(i)) rows.push(["homework_time", after9.has(i) ? "after 9pm" : "after school", "usage log", 2]);
    studentRows[id] = rows;
  }
}

export const people: Person[] = [...staff, ...students];

export const facts: Fact[] = Object.entries({ ...authored, ...studentRows }).flatMap(([personId, rows]) =>
  rows.map(([key, value, source, confidence], i) => ({ id: `${personId}-${i + 1}`, personId, key, value, source, confidence })),
);

const E = (personId: string, n: number, kind: string, at: string, detail: string): Event => ({ id: `${personId}-e${n}`, personId, kind, at, detail });

export const events: Event[] = [
  E("dana", 1, "login", "2026-11-24T21:42:00", "marking session, 1 h 50 m"),
  E("priya", 1, "support_ticket", "2026-11-18T08:10:00", "AI feedback too generic for 11th grade"),
  E("hale", 1, "renewal_call", "2026-11-12T14:00:00", "asked about next year's budget"),
  E("ines", 1, "support_ticket", "2026-11-20T22:05:00", "upload failed on home internet"),
  E("ruth", 1, "email", "2026-11-15T09:30:00", "parents asking about AI use"),
  E("mae", 1, "login", "2026-11-22T07:15:00", "offline sync of 15 submissions"),
  E("hamish", 1, "renewal_call", "2026-11-28T11:00:00", "owner overseas until March"),
];
