import type { Source } from "../domain/source";
import type { Profile } from "../domain/types";
import { freeze } from "../domain/freeze";
import * as universe from "./universe";
import * as termSeed from "./term";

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
  const term = freeze(termSeed.term);
  const weekItems = freeze(termSeed.weekItems());
  return freeze({
    listAccounts: () => accounts,
    listPeople: () => people,
    listClasses: () => classes,
    getProfile: (personId: string) => profiles.get(personId),
    listEvents: (personId: string) => freeze(events.filter((e) => e.personId === personId)),
    getTerm: () => term,
    listWeekItems: (personId: string) => freeze(weekItems.filter((i) => i.personId === personId)),
  });
}
