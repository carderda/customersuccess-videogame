import type { Source } from "../domain/source";
import type { TaskMode, TaskType, Term, Warmth, WeekItem } from "../domain/types";

/**
 * The scripted term (P2-M4-01), on the US school calendar: school started Mon 31 Aug 2026 and this is
 * Q2 of semester 1. Thanksgiving week has 2 school days; winter break (21 Dec to 1 Jan) is not a term week;
 * weeks 9–10 are report-card season. Invented people only (see docs/DATA.md).
 */
export const term: Term = {
  name: "Q2 · Semester 1",
  schoolYearStart: "2026-08-31",
  weeks: [
    { n: 1, start: "2026-10-26", schoolDays: 5 },
    { n: 2, start: "2026-11-02", schoolDays: 5 },
    { n: 3, start: "2026-11-09", schoolDays: 5 },
    { n: 4, start: "2026-11-16", schoolDays: 5 },
    { n: 5, start: "2026-11-23", schoolDays: 2, note: "Thanksgiving week" },
    { n: 6, start: "2026-11-30", schoolDays: 5 },
    { n: 7, start: "2026-12-07", schoolDays: 5 },
    { n: 8, start: "2026-12-14", schoolDays: 5, note: "last week before winter break" },
    { n: 9, start: "2027-01-04", schoolDays: 5, note: "report cards due" },
    { n: 10, start: "2027-01-11", schoolDays: 5, note: "semester ends Fri 15 Jan" },
  ],
};

/** "off:1 by-hand:4 ai:6" = off the platform from week 1, by hand on it from week 4, with AI from week 6. */
type Plan = string;
/** tone = how the words read toward the platform: the evidence P2-M4-06 reads warmth from. */
type Said = [week: number, day: number, time: string, channel: "ticket" | "email" | "call" | "chat", text: string, tone: Warmth];
type Survey = [week: number, score: number, comment: string];

export interface Arc {
  /** The warmth the script intends, week 1–10 (null = no evidence that week). The test oracle for P2-M4-06. */
  readonly warmth: readonly (Warmth | null)[];
  /** Why the arc moves: the cause a good player should be able to name. */
  readonly cause: string;
  readonly tasks: Partial<Record<TaskType, Plan>>;
  /** When each task usually happens: [day 0=Mon…6=Sun, "HH:MM"]. Falls back to WHEN. */
  readonly when?: Partial<Record<TaskType, [number, string]>>;
  readonly said?: readonly Said[];
  readonly survey?: readonly Survey[];
  readonly quiet?: Readonly<Record<number, "no-logins" | "same-as-last">>;
}

const WHEN: Record<TaskType, [number, string]> = {
  quizzes: [1, "15:40"],
  feedback: [2, "20:15"],
  essays: [3, "21:30"],
  reports: [4, "21:00"],
  "lesson-prep": [6, "19:00"],
  "usage-review": [0, "08:30"],
  "pd-planning": [3, "13:00"],
};

/** "c" cool, "m" mixed, "w" warm, "-" no evidence that week. */
const W = (s: string): (Warmth | null)[] =>
  s.split("").map((c) => (c === "c" ? "cool" : c === "m" ? "mixed" : c === "w" ? "warm" : null));

export const arcs: Record<string, Arc> = {
  // ---- Kestrel Bay (renews in 6 weeks) ----
  dana: {
    warmth: W("cmmmmwwwww"),
    cause: "a colleague showed her the AI first pass on essays at the week-5 staff meeting, and it matched her own marks",
    tasks: { quizzes: "off:1 ai:2", essays: "off:1 ai:6", feedback: "by-hand:1 ai:6", "lesson-prep": "off:1", reports: "by-hand:9" },
    said: [
      [1, 1, "16:10", "call", "I don't trust it with essays.", "cool"],
      [2, 3, "21:50", "chat", "Quizzes are fine on it. That's my Sunday back.", "mixed"],
      [4, 3, "21:40", "chat", "Essays still by hand at 9:40. Not ready to hand those over.", "mixed"],
      [6, 3, "20:05", "chat", "The AI first pass on the 9th-grade essays was close to mine.", "warm"],
    ],
    survey: [[3, 5, "fine for quizzes, not for anything that needs judgment"], [8, 8, "marking nights are shorter"]],
  },
  priya: {
    warmth: W("cccc-wwwmm"),
    cause: "support built her a custom rubric in week 6 after her ticket about generic feedback; report-card season then left her no time",
    tasks: { quizzes: "by-hand:1", essays: "off:1 ai:6", feedback: "by-hand:1 ai:6", reports: "off:9" },
    said: [
      [1, 2, "07:50", "chat", "The comments it writes could be about anyone's kid.", "cool"],
      [4, 2, "08:10", "ticket", "AI feedback too generic for 11th grade.", "cool"],
      [6, 1, "16:30", "email", "The custom rubric fixed the tone. Thank you.", "warm"],
      [9, 3, "22:15", "chat", "Report cards by hand this week. No time to learn the report tool.", "mixed"],
    ],
    quiet: { 5: "no-logins" },
  },
  callum: {
    warmth: W("cmmmc--ccc"),
    cause: "lab reports pile up before every break and he never got time to try the AI; he drifted off the platform",
    tasks: { quizzes: "by-hand:1 off:5", essays: "off:1", feedback: "off:1", "lesson-prep": "off:1", reports: "off:9" },
    said: [
      [2, 4, "15:20", "chat", "I'll look at the AI thing after the break.", "mixed"],
      [8, 4, "16:00", "email", "Swamped with lab reports. Can we talk in January?", "cool"],
    ],
    survey: [[5, 3, "no time to learn another tool"]],
    quiet: { 6: "no-logins", 7: "no-logins" },
  },
  hale: {
    warmth: W("wwmmmmmwww"),
    cause: "the board wants usage numbers before it signs; a staff PD slot in week 8 gave him a story to tell",
    tasks: { "usage-review": "by-hand:1", "pd-planning": "off:1 by-hand:8" },
    said: [
      [1, 0, "09:00", "email", "Glad we picked this. Staff seem keen.", "warm"],
      [3, 3, "14:00", "call", "Asked about next year's budget.", "mixed"],
      [6, 0, "09:10", "email", "The board wants usage numbers before we sign.", "mixed"],
      [8, 2, "11:30", "email", "Can we book a staff PD slot in January?", "warm"],
    ],
  },
  // ---- Harlow Grove (renews in 10 weeks; patchy internet in town) ----
  ines: {
    warmth: W("ccccccmmmm"),
    cause: "uploads kept failing on her home internet until the offline upload fix in week 6",
    tasks: { quizzes: "off:1 by-hand:6", essays: "off:1 by-hand:7", feedback: "off:1", reports: "off:9" },
    said: [
      [1, 2, "22:00", "chat", "I mark on paper. The upload never finishes at home.", "cool"],
      [4, 4, "22:05", "ticket", "Upload failed on home internet.", "cool"],
      [7, 2, "21:15", "chat", "Offline upload worked. Trying essays by hand on it.", "mixed"],
    ],
  },
  marco: {
    warmth: W("wwwwwwmmww"),
    cause: "his rubric bank didn't copy to a new class in week 7; support fixed it within the week",
    tasks: { quizzes: "ai:1", essays: "ai:1", feedback: "ai:1", "lesson-prep": "by-hand:1", reports: "ai:9" },
    said: [
      [7, 1, "17:40", "ticket", "My rubric bank didn't copy to the new class.", "mixed"],
      [9, 0, "08:20", "email", "Fixed, thanks. Using it for report comments too.", "warm"],
    ],
    quiet: { 2: "same-as-last", 3: "same-as-last" },
  },
  june: {
    warmth: W("mmmc--mmmm"),
    cause: "outages across town made staff give up uploading; the offline fix brought her back to mixed",
    tasks: { "usage-review": "off:1 by-hand:7" },
    said: [
      [1, 1, "10:30", "email", "Staff like it when the uploads go through.", "mixed"],
      [4, 1, "10:00", "email", "Outage again. Staff have given up uploading.", "cool"],
      [7, 3, "14:30", "call", "The offline upload helped. Still watching.", "mixed"],
    ],
    quiet: { 5: "no-logins", 6: "no-logins" },
  },
  // ---- Banksia Heights ----
  kofi: {
    warmth: W("wwwwwwwwww"),
    cause: "marks in a free period with AI from day one; a steady user whose quiet weeks mean 'same as last week'",
    tasks: { quizzes: "ai:1", essays: "ai:1", feedback: "ai:1", "lesson-prep": "by-hand:1", reports: "ai:9" },
    said: [[1, 2, "13:10", "chat", "Students ask better questions since we started.", "warm"]],
    quiet: { 3: "same-as-last", 4: "same-as-last", 8: "same-as-last" },
  },
  elena: {
    warmth: W("wwwwmwwwww"),
    cause: "parents asked at fall conferences whether the AI marks their kids; the school's parent letter settled it",
    tasks: { quizzes: "ai:1", essays: "by-hand:1 ai:3", feedback: "by-hand:1 ai:2", reports: "ai:9" },
    said: [
      [1, 2, "16:00", "chat", "Quizzes mark themselves now. Love it.", "warm"],
      [5, 1, "18:00", "chat", "Two parents asked at conferences if a robot grades their kid.", "mixed"],
      [6, 2, "16:45", "chat", "The parent letter went out. No more questions.", "warm"],
    ],
  },
  ruth: {
    warmth: W("mmmmmmmwww"),
    cause: "parents asking about AI worried her; the parent letter template in week 8 worked",
    tasks: { "usage-review": "by-hand:1", "pd-planning": "off:1" },
    said: [
      [1, 1, "09:00", "email", "Happy so far. I'll check usage in a few weeks.", "mixed"],
      [3, 6, "09:30", "email", "Parents are asking about AI use.", "mixed"],
      [8, 1, "10:20", "email", "The parent letter template worked. Thank you.", "warm"],
    ],
    survey: [[6, 6, "useful, but I need help explaining it to parents"]],
  },
  // ---- Wattle Creek (virtual school, remote students) ----
  mae: {
    warmth: W("mmwwwwwwww"),
    cause: "offline sync meant feedback reached students in a day instead of a week by mail",
    tasks: { quizzes: "by-hand:1 ai:2", essays: "by-hand:1 ai:4", feedback: "by-hand:1 ai:3" },
    when: { quizzes: [0, "07:15"], essays: [2, "07:15"], feedback: [6, "07:15"] },
    said: [
      [1, 0, "07:30", "chat", "My feedback reaches them days late by mail.", "mixed"],
      [4, 6, "07:15", "chat", "Synced 15 submissions offline before the bus.", "warm"],
    ],
  },
  rafi: {
    warmth: W("cccccccwww"),
    cause: "he can't see students while they work; the live view in the week-8 release is what he wanted",
    tasks: { quizzes: "by-hand:1", essays: "off:1 by-hand:8", feedback: "off:1" },
    said: [
      [2, 2, "11:00", "call", "I can't see my students while they work.", "cool"],
      [8, 3, "19:30", "chat", "The live view in the new release is what I wanted.", "warm"],
    ],
  },
  dev: {
    warmth: W("m----m---m"),
    cause: "reads usage once a quarter and otherwise never logs in; the silence is the signal",
    tasks: { "usage-review": "off:2 by-hand:1" },
    when: { "usage-review": [0, "09:00"] },
    said: [[1, 0, "09:20", "email", "I'll look at usage at the end of the quarter.", "mixed"]],
    quiet: { 2: "no-logins", 3: "no-logins", 4: "no-logins", 5: "no-logins", 7: "no-logins", 8: "no-logins", 9: "no-logins" },
  },
  // ---- North Point (tutoring) ----
  arlo: {
    warmth: W("wwww-wwwww"),
    cause: "small Saturday groups where every student improved; uses it the same way every week",
    tasks: { quizzes: "ai:1", feedback: "ai:1" },
    when: { quizzes: [5, "09:00"], feedback: [5, "12:30"] },
    said: [[1, 5, "13:00", "chat", "Every one of them improved this term.", "warm"]],
    quiet: { 2: "same-as-last", 3: "same-as-last", 4: "same-as-last", 6: "same-as-last", 7: "same-as-last" },
  },
  hamish: {
    warmth: W("mmmmm--mmm"),
    cause: "the owner who signs is overseas until March, so nobody can say yes to the renewal",
    tasks: { "usage-review": "off:1" },
    said: [
      [1, 0, "11:00", "call", "Use it how you like. I'm not technical.", "mixed"],
      [5, 5, "11:00", "call", "The owner is overseas until March.", "mixed"],
      [8, 1, "10:00", "email", "I can't sign anything until she's back.", "mixed"],
    ],
    quiet: { 6: "no-logins", 7: "no-logins" },
  },
  // ---- Red Gum (tutoring) ----
  noor: {
    warmth: W("mmmmmmmmmm"),
    cause: "uploads only work at the center, not at home, so feedback stays on paper",
    tasks: { quizzes: "by-hand:1 ai:5", essays: "by-hand:1", feedback: "off:1" },
    when: { essays: [1, "17:30"] },
    said: [[6, 2, "21:00", "chat", "Uploads only work at the center, not at home.", "mixed"]],
    survey: [[3, 6, "good when the internet works"]],
  },
  gus: {
    warmth: W("wwwwwwmwww"),
    cause: "a ticket about misread chemistry symbols was fixed in a day",
    tasks: { quizzes: "by-hand:1 ai:4", feedback: "ai:1" },
    said: [
      [1, 3, "15:00", "chat", "Feedback with AI saves me an hour a night.", "warm"],
      [7, 2, "18:20", "ticket", "It misreads the periodic table symbols.", "mixed"],
      [8, 0, "16:00", "chat", "Fixed in a day. Impressed.", "warm"],
    ],
  },
  wren: {
    warmth: W("--c---c---"),
    cause: "doesn't know who decides on the renewal and has started asking about cancelling",
    tasks: {},
    survey: [[3, 3, "not sure who decides on the renewal"]],
    said: [[7, 3, "15:00", "email", "Can we cancel mid-year?", "cool"]],
    quiet: { 1: "no-logins", 2: "no-logins", 4: "no-logins", 5: "no-logins", 6: "no-logins", 8: "no-logins", 9: "no-logins", 10: "no-logins" },
  },
};

function modeIn(plan: Plan, week: number): TaskMode | undefined {
  let mode: TaskMode | undefined;
  for (const step of plan.split(" ")) {
    const [m, from] = step.split(":") as [TaskMode, string];
    if (week >= Number(from)) mode = m;
  }
  return mode;
}

function isoAt(start: string, day: number, time: string): string {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + day);
  return `${d.toISOString().slice(0, 10)}T${time}:00`;
}

/** Every scripted item for every playable person, built from the arcs. Deterministic. */
export function weekItems(): WeekItem[] {
  const out: WeekItem[] = [];
  for (const [personId, arc] of Object.entries(arcs)) {
    for (const wk of term.weeks) {
      const quiet = arc.quiet?.[wk.n];
      const mine: WeekItem[] = [];
      for (const [type, plan] of Object.entries(arc.tasks) as [TaskType, Plan][]) {
        if (type === "reports" && wk.n < 9) continue;
        let mode = modeIn(plan, wk.n);
        if (!mode) continue;
        if (quiet === "no-logins") {
          if (mode !== "off") continue; // nothing on the platform in a no-login week
        }
        const [day, time] = arc.when?.[type] ?? WHEN[type];
        if (day < 5 && day >= wk.schoolDays) continue; // no school that day
        if (wk.schoolDays < 5 && day >= 5) continue; // holiday weekend
        mine.push({ id: `${personId}-w${wk.n}-${type}`, personId, week: wk.n, at: isoAt(wk.start, day, time), kind: "task", task: { type, mode } });
      }
      for (const [w, day, time, channel, text, tone] of arc.said ?? [])
        if (w === wk.n) mine.push({ id: `${personId}-w${wk.n}-said-${day}`, personId, week: wk.n, at: isoAt(wk.start, day, time), kind: "words", words: { channel, text, tone } });
      for (const [w, score, comment] of arc.survey ?? [])
        if (w === wk.n) mine.push({ id: `${personId}-w${wk.n}-survey`, personId, week: wk.n, at: isoAt(wk.start, 4, "12:00"), kind: "survey", survey: { score, comment } });
      const q = quiet ?? (mine.length === 0 ? "no-logins" : undefined);
      if (q) mine.push({ id: `${personId}-w${wk.n}-quiet`, personId, week: wk.n, at: isoAt(wk.start, Math.min(4, wk.schoolDays - 1), "17:00"), kind: "quiet", quiet: q });
      out.push(...mine);
    }
  }
  return out;
}

/**
 * Planted patterns for the weekly digest (P2-M4-11). Each is noisy on purpose: it holds for most of its group,
 * at least one person breaks it, and it also holds for a few people outside (the base rate). Checked by test.
 */
export interface TermPattern {
  readonly id: string;
  readonly claim: string;
  readonly inGroup: (src: Source, personId: string) => boolean;
  readonly holds: (items: readonly WeekItem[]) => boolean;
}

const role = (src: Source, id: string) => src.listPeople().find((p) => p.id === id)?.role;
const fact = (src: Source, id: string, key: string) => src.getProfile(id)?.facts.find((f) => f.key === key)?.value;
const account = (src: Source, id: string) => src.listAccounts().find((a) => a.id === src.listPeople().find((p) => p.id === id)?.accountId);
const modes = (items: readonly WeekItem[], type: TaskType) => items.filter((i) => i.kind === "task" && i.task!.type === type).map((i) => ({ week: i.week, mode: i.task!.mode }));
const askAiShare = (src: Source, teacherId: string) => {
  const cls = src.listClasses().find((c) => c.teacherId === teacherId);
  const kids = src.listPeople().filter((p) => p.classId === cls?.id);
  return kids.filter((k) => fact(src, k.id, "asks_ai_before_teacher") === "yes").length / Math.max(1, kids.length);
};

export const termPatterns: readonly TermPattern[] = [
  {
    id: "essays-off-near-renewal",
    claim: "Teachers at schools renewing by the end of February kept essays off the platform for the first 5 weeks",
    inGroup: (src, id) => role(src, id) === "teacher" && (account(src, id)?.renewsOn ?? "9999") <= "2027-02-28",
    holds: (items) => {
      const e = modes(items, "essays").filter((m) => m.week <= 5);
      return e.length > 0 && e.every((m) => m.mode === "off");
    },
  },
  {
    id: "patchy-internet-feedback-not-ai",
    claim: "Teachers with patchy internet at home rarely give feedback with AI",
    inGroup: (src, id) => role(src, id) === "teacher" && fact(src, id, "patchy_internet_at_home") === "yes",
    holds: (items) => {
      const f = modes(items, "feedback");
      return f.length > 0 && f.filter((m) => m.mode !== "ai").length >= 7;
    },
  },
  {
    id: "ai-first-classes-quizzes-ai-early",
    claim: "Teachers whose students mostly ask the AI first had quizzes on AI by week 3",
    inGroup: (src, id) => role(src, id) === "teacher" && askAiShare(src, id) >= 0.6,
    holds: (items) => modes(items, "quizzes").some((m) => m.week <= 3 && m.mode === "ai"),
  },
];
