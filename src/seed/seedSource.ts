import type { Source } from "../domain/source";
import type { Profile } from "../domain/types";
import { freeze } from "../domain/freeze";
import * as universe from "./universe";

/** The seed: the first Source implementation, backed by the invented universe. */
export function seedSource(): Source {
  const accounts = freeze(universe.accounts.map((a) => ({ ...a, attributes: { ...a.attributes } })));
  const people = freeze(universe.people.map((p) => ({ ...p })));
  const profiles = new Map<string, Profile>(
    people.map((person) => [
      person.id,
      freeze({ person, facts: universe.facts.filter((f) => f.personId === person.id).map((f) => ({ ...f })) }),
    ]),
  );
  const classes = freeze(universe.classes.map((c) => ({ ...c })));
  const events = freeze(universe.events.map((e) => ({ ...e })));
  return freeze({
    listAccounts: () => accounts,
    listPeople: () => people,
    listClasses: () => classes,
    getProfile: (personId: string) => profiles.get(personId),
    listEvents: (personId: string) => freeze(events.filter((e) => e.personId === personId)),
  });
}
