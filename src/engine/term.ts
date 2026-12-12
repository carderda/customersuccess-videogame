import type { Source } from "../domain/source";
import type { WeekItem } from "../domain/types";

/** Local midnight of an ISO date, so weeks turn over at the player's midnight. */
const day = (iso: string) => new Date(`${iso}T00:00:00`);

/**
 * The term week a moment falls in: the last week that has started. 0 before the term.
 * During winter break this stays on the last week before it; after the term it is the last week.
 */
export function weekOf(src: Source, now: Date): number {
  let n = 0;
  for (const w of src.getTerm().weeks) if (day(w.start).getTime() <= now.getTime()) n = w.n;
  return n;
}

/** The newest released week: the one a player opening the game now would land on. */
export const currentWeek = weekOf;

/** A person's items whose time has passed, oldest first. Nothing dated after `now` is ever returned. */
export function releasedItems(src: Source, personId: string, now: Date): WeekItem[] {
  return src
    .listWeekItems(personId)
    .filter((i) => new Date(i.at).getTime() <= now.getTime())
    .slice()
    .sort((a, b) => a.at.localeCompare(b.at));
}
