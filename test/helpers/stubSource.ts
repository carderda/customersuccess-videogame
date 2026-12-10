import type { Account, Event, Person, Profile } from "../../src/domain/types";
import type { Source } from "../../src/domain/source";
import { freeze } from "../../src/domain/freeze";

/** A hand-rolled second Source with different backing data, to prove the seed is swappable. */
export class StubSource implements Source {
  private readonly accounts: readonly Account[] = freeze([
    { id: "stub-a", name: "Stub Academy", attributes: { risk: "low", location: "metro", institutionType: "tutoring" } },
  ]);
  private readonly people: readonly Person[] = freeze([{ id: "stub-p", name: "Pat Stub", role: "teacher", accountId: "stub-a" }]);
  private readonly profiles: Readonly<Record<string, Profile>> = freeze({
    "stub-p": {
      person: { id: "stub-p", name: "Pat Stub", role: "teacher", accountId: "stub-a" },
      facts: [{ id: "f1", personId: "stub-p", key: "class_size", value: "12", source: "stub roster", confidence: 2 }],
    },
  });
  listAccounts() {
    return this.accounts;
  }
  listPeople() {
    return this.people;
  }
  getProfile(personId: string) {
    return this.profiles[personId];
  }
  listEvents(_personId: string): readonly Event[] {
    return [];
  }
}
