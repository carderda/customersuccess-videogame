import type { Account, Confidence, Event, Fact, Person } from "../domain/types";

/**
 * The invented world: 6 schools, 20 people. No real people, schools or company data (see docs/DATA.md).
 *
 * Authored on purpose so that:
 *  (a) insights can be derived by combining facts (late marking + big class + no AI trial → AI marking would give nights back),
 *  (b) some facts are missing (gaps): e.g. nobody knows why Dana marks late, or whether Mr Hale sees usage reports,
 *  (c) each lens grouping has at least one planted shared trait (listed in patterns.ts).
 */

export const accounts: Account[] = [
  { id: "kestrel-bay", name: "Kestrel Bay College", attributes: { risk: "high", location: "metro", institutionType: "traditional" }, renewalInWeeks: 6 },
  { id: "harlow-grove", name: "Harlow Grove State School", attributes: { risk: "high", location: "regional", institutionType: "traditional" }, renewalInWeeks: 10 },
  { id: "banksia-heights", name: "Banksia Heights High", attributes: { risk: "medium", location: "metro", institutionType: "traditional" }, renewalInWeeks: 20 },
  { id: "wattle-creek", name: "Wattle Creek School of Distance Education", attributes: { risk: "medium", location: "remote", institutionType: "distance-ed" }, renewalInWeeks: 16 },
  { id: "north-point", name: "North Point Tutoring", attributes: { risk: "low", location: "metro", institutionType: "tutoring" }, renewalInWeeks: 30 },
  { id: "red-gum", name: "Red Gum Learning Centre", attributes: { risk: "low", location: "regional", institutionType: "tutoring" } },
];

const P = (id: string, name: string, role: Person["role"], accountId: string): Person => ({ id, name, role, accountId });

export const people: Person[] = [
  P("dana", "Dana Whitlow", "teacher", "kestrel-bay"),
  P("priya", "Priya Anand", "teacher", "kestrel-bay"),
  P("hale", "Mr Hale", "admin", "kestrel-bay"),
  P("theo", "Theo Marsh", "student", "kestrel-bay"),
  P("ines", "Ines Calder", "teacher", "harlow-grove"),
  P("marco", "Marco Bellini", "teacher", "harlow-grove"),
  P("sam", "Sam Okoro", "student", "harlow-grove"),
  P("kofi", "Kofi Mensah", "teacher", "banksia-heights"),
  P("ruth", "Ruth Tanaka", "admin", "banksia-heights"),
  P("lena", "Lena Vos", "student", "banksia-heights"),
  P("jai", "Jai Patel", "student", "banksia-heights"),
  P("mae", "Mae Lindqvist", "teacher", "wattle-creek"),
  P("ollie", "Ollie Brandt", "student", "wattle-creek"),
  P("tess", "Tess Moreau", "student", "wattle-creek"),
  P("arlo", "Arlo Finch", "teacher", "north-point"),
  P("bea", "Bea Santos", "student", "north-point"),
  P("hamish", "Hamish Doyle", "admin", "north-point"),
  P("noor", "Noor Haddad", "teacher", "red-gum"),
  P("ivy", "Ivy Nakamura", "student", "red-gum"),
  P("wren", "Wren Abbott", "admin", "red-gum"),
];

// fact rows: [key, value, source, confidence]
type Row = [string, string, string, Confidence];
const authored: Record<string, Row[]> = {
  // ---- Kestrel Bay (high risk, metro, traditional) ----
  dana: [
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "14 of the last 20 nights", "usage log", 3],
    ["class_size", "28", "class roster", 2],
    ["ai_marking_trial", "not started", "feature flags", 4],
    ["proud_of", "Year 9 results up on last term", "check-in notes", 2],
    ["worry", "report-card deadline in 2 weeks", "check-in notes", 2],
    // gap: why_marks_late (nobody has asked)
  ],
  priya: [
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "11 of the last 20 nights", "usage log", 3],
    ["class_size", "31", "class roster", 2],
    ["ai_marking_trial", "trialled once, stopped", "feature flags", 3],
    ["worry", "the AI marks feel generic", "support ticket", 2],
    // gap: why_marks_late
  ],
  hale: [
    ["trusts_platform", "yes", "renewal call notes", 2],
    ["renewal_owner_unclear", "no", "contract record", 3],
    ["worry", "budget for next year", "renewal call notes", 2],
    ["proud_of", "school-wide rollout last year", "renewal call notes", 2],
    // gap: sees_usage_reports
  ],
  theo: [
    ["homework_time", "after school", "usage log", 2],
    ["asks_ai_before_teacher", "no", "usage log", 2],
    ["proud_of", "first B+ in maths", "teacher comment", 1],
  ],
  // ---- Harlow Grove (high risk, regional, traditional) ----
  ines: [
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "12 of the last 20 nights", "usage log", 3],
    ["ai_marking_trial", "not started", "feature flags", 4],
    ["patchy_internet_at_home", "yes", "support ticket", 2],
    ["trusts_platform", "wary", "check-in notes", 2],
    // gaps: class_size, why_marks_late
  ],
  marco: [
    ["marks_after_9pm", "yes", "usage log", 3],
    ["late_night_logins", "9 of the last 20 nights", "usage log", 2],
    ["class_size", "26", "class roster", 2],
    ["ai_marking_trial", "using", "feature flags", 4],
    ["patchy_internet_at_home", "yes", "support ticket", 2],
    ["proud_of", "built the Year 10 rubric bank", "check-in notes", 2],
    // gap: why_marks_late
  ],
  sam: [
    ["homework_time", "after 9pm", "usage log", 2],
    ["patchy_internet_at_home", "yes", "support ticket", 1],
    ["worry", "falls behind when the internet drops", "teacher comment", 1],
  ],
  // ---- Banksia Heights (medium risk, metro, traditional) ----
  kofi: [
    ["marks_after_9pm", "no", "usage log", 3],
    ["class_size", "24", "class roster", 2],
    ["ai_marking_trial", "using", "feature flags", 4],
    ["proud_of", "students ask better questions", "check-in notes", 2],
    ["why_marks_late", "doesn't: marks in a free period", "check-in notes", 2],
  ],
  ruth: [
    ["trusts_platform", "wary", "procurement email", 2],
    ["renewal_owner_unclear", "no", "contract record", 3],
    ["sees_usage_reports", "monthly", "admin settings", 3],
    ["worry", "parents asking about AI", "procurement email", 2],
  ],
  lena: [
    ["asks_ai_before_teacher", "yes", "usage log", 3],
    ["homework_time", "after school", "usage log", 2],
    ["proud_of", "won the debate", "teacher comment", 1],
  ],
  jai: [
    ["asks_ai_before_teacher", "yes", "usage log", 3],
    ["worry", "doesn't want to look slow in class", "teacher comment", 1],
    // gap: homework_time
  ],
  // ---- Wattle Creek (medium risk, remote, distance ed) ----
  mae: [
    ["marks_after_9pm", "no", "usage log", 2],
    ["class_size", "40 across 3 year levels", "class roster", 2],
    ["works_offline_first", "yes", "usage log", 3],
    ["worry", "feedback arrives days late by post", "check-in notes", 2],
    // gap: ai_marking_trial unknown
  ],
  ollie: [
    ["asks_ai_before_teacher", "yes", "usage log", 3],
    ["works_offline_first", "yes", "usage log", 3],
    ["homework_time", "mornings", "usage log", 2],
  ],
  tess: [
    ["asks_ai_before_teacher", "no", "usage log", 2],
    ["works_offline_first", "yes", "usage log", 3],
    ["proud_of", "finished the unit early", "teacher comment", 1],
    // gap: homework_time
  ],
  // ---- North Point (low risk, metro, tutoring) ----
  arlo: [
    ["marks_after_9pm", "no", "usage log", 3],
    ["class_size", "6", "class roster", 3],
    ["ai_marking_trial", "using", "feature flags", 4],
    ["proud_of", "every student improved", "check-in notes", 2],
  ],
  bea: [
    ["asks_ai_before_teacher", "no", "usage log", 2],
    ["homework_time", "after school", "usage log", 2],
  ],
  hamish: [
    ["renewal_owner_unclear", "yes", "contract record", 3],
    ["trusts_platform", "yes", "check-in notes", 2],
    ["worry", "owner is overseas until March", "check-in notes", 2],
    // gap: sees_usage_reports
  ],
  // ---- Red Gum (low risk, regional, tutoring) ----
  noor: [
    ["marks_after_9pm", "no", "usage log", 2],
    ["patchy_internet_at_home", "yes", "support ticket", 2],
    ["proud_of", "waitlist of new students", "check-in notes", 1],
    // gap: class_size
  ],
  ivy: [
    ["homework_time", "after school", "usage log", 2],
    ["patchy_internet_at_home", "yes", "support ticket", 1],
  ],
  wren: [
    ["renewal_owner_unclear", "yes", "contract record", 2],
    ["trusts_platform", "wary", "check-in notes", 1],
    // gap: sees_usage_reports
  ],
};

export const facts: Fact[] = Object.entries(authored).flatMap(([personId, rows]) =>
  rows.map(([key, value, source, confidence], i) => ({ id: `${personId}-${i + 1}`, personId, key, value, source, confidence })),
);

const E = (personId: string, n: number, kind: string, at: string, detail: string): Event => ({ id: `${personId}-e${n}`, personId, kind, at, detail });

export const events: Event[] = [
  E("dana", 1, "login", "2026-11-24T21:42:00", "marking session, 1 h 50 m"),
  E("priya", 1, "support_ticket", "2026-11-18T08:10:00", "AI feedback too generic for Year 11"),
  E("hale", 1, "renewal_call", "2026-11-12T14:00:00", "asked about next year's budget"),
  E("ines", 1, "support_ticket", "2026-11-20T22:05:00", "upload failed on home internet"),
  E("ruth", 1, "email", "2026-11-15T09:30:00", "parents asking about AI use"),
  E("mae", 1, "login", "2026-11-22T07:15:00", "offline sync of 40 submissions"),
  E("hamish", 1, "renewal_call", "2026-11-28T11:00:00", "owner overseas until March"),
];
