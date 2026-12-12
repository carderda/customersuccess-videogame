/** Domain shapes. See CONTEXT.md for the words. Everything here is read-only. */

export type Role = "teacher" | "student" | "admin";
export type Risk = "high" | "medium" | "low";
export type Location = "metro" | "regional" | "remote";
export type InstitutionType = "traditional" | "distance-ed" | "tutoring";
/** 1 = weak, 4 = strong. Shown as ●●○○. */
export type Confidence = 1 | 2 | 3 | 4;

export interface Account {
  readonly id: string;
  readonly name: string;
  readonly attributes: {
    readonly risk: Risk;
    readonly location: Location;
    readonly institutionType: InstitutionType;
  };
  /** Renewal date (ISO, a Monday), when known. Weeks to renewal are counted from the week being viewed. */
  readonly renewsOn?: string;
  /** What the contract record says (P2-M4-03). Missing people are gaps, never guesses. */
  readonly contract?: Contract;
}

export interface Contract {
  /** Teacher seats bought. */
  readonly seats: number;
  /** Contract value per year, US dollars. */
  readonly valueUsd: number;
  /** The person inside the school who pushes for the platform. */
  readonly championId?: string;
  /** The person who signs the renewal. */
  readonly signerId?: string;
  /** Another department or a sister school showing interest. */
  readonly expansion?: string;
}

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
  readonly accountId: string;
  /** Students only: the class they belong to. */
  readonly classId?: string;
}

/** The one class a teacher has on the platform (15–20 anonymous students). */
export interface SchoolClass {
  readonly id: string;
  readonly name: string;
  readonly teacherId: string;
  readonly accountId: string;
}

/** One thing the data says about a person, with where it came from and how sure it is. */
export interface Fact {
  readonly id: string;
  readonly personId: string;
  /** What the fact is about, e.g. "late_night_logins". Bubble rules look facts up by key. */
  readonly key: string;
  readonly value: string;
  readonly source: string;
  readonly confidence: Confidence;
}

/** Static record of facts about one person. Read-only in play. */
export interface Profile {
  readonly person: Person;
  readonly facts: readonly Fact[];
}

export interface Event {
  readonly id: string;
  readonly personId: string;
  readonly kind: string;
  /** ISO date-time. */
  readonly at: string;
  readonly detail: string;
}

// ---------- M4 weekly town: the term ----------

/** Teaching work for teachers; usage-review and pd-planning are admin work. */
export type TaskType = "essays" | "quizzes" | "feedback" | "reports" | "lesson-prep" | "usage-review" | "pd-planning";
/** On the platform with AI, on the platform by hand, or off the platform. */
export type TaskMode = "ai" | "by-hand" | "off";
export type Warmth = "cool" | "mixed" | "warm";

export interface TermWeek {
  /** 1-based week of the term. */
  readonly n: number;
  /** Monday, ISO date. */
  readonly start: string;
  /** School days this week (Mon onwards). Thanksgiving week has 2. */
  readonly schoolDays: number;
  readonly note?: string;
}

/** The scripted term the town runs through, pinned to the real calendar. */
export interface Term {
  readonly name: string;
  /** First day of the school year, ISO date (US calendar). */
  readonly schoolYearStart: string;
  readonly weeks: readonly TermWeek[];
}

/** One dated thing in a person's week. Released once its time has passed. */
export interface WeekItem {
  readonly id: string;
  readonly personId: string;
  readonly week: number;
  /** ISO date-time. */
  readonly at: string;
  readonly kind: "task" | "words" | "survey" | "quiet";
  readonly task?: { readonly type: TaskType; readonly mode: TaskMode };
  readonly words?: { readonly channel: "ticket" | "email" | "call" | "chat"; readonly text: string; readonly tone: Warmth };
  readonly survey?: { readonly score: number; readonly comment: string };
  /** A quiet week is a signal too: no logins at all, or the same use as last week. */
  readonly quiet?: "no-logins" | "same-as-last";
}
