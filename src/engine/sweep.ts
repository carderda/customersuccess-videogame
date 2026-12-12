// spec: P2-M1-03
import type { Source } from "../domain/source";
import type { Account } from "../domain/types";

export const LENSES = ["risk", "location", "institutionType"] as const;
export type Lens = (typeof LENSES)[number];
/** "town" = the roaming sweep on the map: one chapter per school, any order (P2-M2-04). */
export type SweepKind = Lens | "town";

/** Fixed chapter order per lens: the guided order. */
const ORDER: Record<Lens, readonly string[]> = {
  risk: ["high", "medium", "low"],
  location: ["metro", "regional", "remote"],
  institutionType: ["traditional", "distance-ed", "tutoring"],
};

export const LENS_LABEL: Record<SweepKind, string> = { risk: "Risk", location: "Location", institutionType: "School type", town: "Town" };

/** One group of schools under the chosen lens. People = the playable teachers and admins in those schools. */
export interface Chapter {
  readonly id: string;
  readonly lens: SweepKind;
  readonly group: string;
  /** shown instead of the group word, e.g. the school's name in a town sweep */
  readonly label?: string;
  readonly accountIds: readonly string[];
  readonly personIds: readonly string[];
}

export interface Sweep {
  readonly lens: SweepKind;
  readonly chapters: readonly Chapter[];
  readonly visited: ReadonlySet<string>;
}

export function chapters(src: Source, lens: Lens): Chapter[] {
  const byGroup = new Map<string, Account[]>();
  for (const a of src.listAccounts()) byGroup.set(a.attributes[lens], [...(byGroup.get(a.attributes[lens]) ?? []), a]);
  const rank = (g: string) => (ORDER[lens].includes(g) ? ORDER[lens].indexOf(g) : ORDER[lens].length);
  return [...byGroup.keys()]
    .sort((x, y) => rank(x) - rank(y) || x.localeCompare(y))
    .map((group) => {
      const accountIds = byGroup.get(group)!.map((a) => a.id);
      const personIds = src
        .listPeople()
        .filter((p) => p.role !== "student" && accountIds.includes(p.accountId))
        .map((p) => p.id);
      return { id: `${lens}:${group}`, lens, group, accountIds, personIds };
    });
}

export const startSweep = (src: Source, lens: Lens): Sweep => ({ lens, chapters: chapters(src, lens), visited: new Set() });

// spec: P2-M2-04
/** The roaming sweep: one chapter per school, played in any order from the town map. */
export function startRoam(src: Source): Sweep {
  const people = src.listPeople();
  const chs = src.listAccounts().map((a) => ({
    id: `town:${a.id}`, lens: "town" as const, group: a.id, label: a.name, accountIds: [a.id],
    personIds: people.filter((p) => p.role !== "student" && p.accountId === a.id).map((p) => p.id),
  }));
  return { lens: "town", chapters: chs, visited: new Set() };
}

export const isChapterComplete = (s: Sweep, chapterId: string): boolean =>
  s.chapters.find((c) => c.id === chapterId)?.personIds.every((id) => s.visited.has(id)) ?? false;

export const currentChapter = (s: Sweep): Chapter | undefined => s.chapters.find((c) => !isChapterComplete(s, c.id));

export const isSweepComplete = (s: Sweep): boolean => currentChapter(s) === undefined;

export function progress(s: Sweep): number {
  const total = s.chapters.reduce((n, c) => n + c.personIds.length, 0);
  return total === 0 ? 100 : Math.round((100 * s.visited.size) / total);
}

/** Mark a person as visited. Guided: only people in the current chapter. Returns a new sweep. */
export function visit(s: Sweep, personId: string): Sweep {
  if (s.lens === "town") {
    if (!s.chapters.some((c) => c.personIds.includes(personId))) throw new Error(`${personId} is not on the map`);
    return { ...s, visited: new Set([...s.visited, personId]) };
  }
  const cur = currentChapter(s);
  if (!cur || !cur.personIds.includes(personId)) throw new Error(`${personId} is not in the current chapter`);
  return { ...s, visited: new Set([...s.visited, personId]) };
}

const GROUP_LABEL: Record<string, string> = {
  high: "High risk", medium: "Medium risk", low: "Low risk",
  metro: "Metro", regional: "Regional", remote: "Remote",
  traditional: "Traditional", "distance-ed": "Virtual school", tutoring: "Tutoring",
};
export const chapterLabel = (c: Chapter): string => c.label ?? GROUP_LABEL[c.group] ?? c.group;
