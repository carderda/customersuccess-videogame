import type { Account, Event, Person, Profile, SchoolClass } from "./types";

/**
 * The only way the game reads data. Read-only by design: there is no write method,
 * and implementations return frozen objects so a write throws.
 * The seed is the first implementation; a real adapter can implement this later.
 */
export interface Source {
  listAccounts(): readonly Account[];
  listPeople(): readonly Person[];
  listClasses(): readonly SchoolClass[];
  getProfile(personId: string): Profile | undefined;
  listEvents(personId: string): readonly Event[];
}
