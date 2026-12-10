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
  /** Weeks until renewal, when known. */
  readonly renewalInWeeks?: number;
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
