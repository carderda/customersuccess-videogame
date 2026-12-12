import type { Account, Event, Person, Profile, SchoolClass, Term, WeekItem } from "../../src/domain/types";
import type { Source } from "../../src/domain/source";
import { freeze } from "../../src/domain/freeze";

/** A hand-rolled second Source with different backing data, to prove the seed is swappable. */
export class StubSource implements Source {
  private readonly accounts: readonly Account[] = freeze([
    { id: "stub-a", name: "Stub Academy", attributes: { risk: "low", location: "metro", institutionType: "tutoring" } },
  ]);
  private readonly people: readonly Person[] = freeze([
    { id: "stub-p", name: "Pat Stub", role: "teacher", accountId: "stub-a" },
    { id: "stub-s1", name: "Student 1", role: "student", accountId: "stub-a", classId: "stub-c" },
  ]);
  private readonly classes: readonly SchoolClass[] = freeze([{ id: "stub-c", name: "Stub Maths", teacherId: "stub-p", accountId: "stub-a" }]);
  private readonly profiles: Readonly<Record<string, Profile>> = freeze({
    "stub-p": {
      person: { id: "stub-p", name: "Pat Stub", role: "teacher", accountId: "stub-a" },
      facts: [{ id: "f1", personId: "stub-p", key: "marks_after_9pm", value: "no", source: "stub log", confidence: 2 }],
    },
    "stub-s1": {
      person: { id: "stub-s1", name: "Student 1", role: "student", accountId: "stub-a", classId: "stub-c" },
      facts: [{ id: "f2", personId: "stub-s1", key: "asks_ai_before_teacher", value: "yes", source: "stub log", confidence: 3 }],
    },
  });
  listAccounts() {
    return this.accounts;
  }
  listPeople() {
    return this.people;
  }
  listClasses() {
    return this.classes;
  }
  getProfile(personId: string) {
    return this.profiles[personId];
  }
  listEvents(_personId: string): readonly Event[] {
    return freeze([]);
  }
  getTerm(): Term {
    return freeze({ name: "Stub term", schoolYearStart: "2026-08-31", weeks: [{ n: 1, start: "2026-10-26", schoolDays: 5 }] });
  }
  listWeekItems(personId: string): readonly WeekItem[] {
    return freeze(personId === "stub-p" ? [{ id: "w1", personId, week: 1, at: "2026-10-27T15:00:00", kind: "quiet" as const, quiet: "no-logins" as const }] : []);
  }
}
