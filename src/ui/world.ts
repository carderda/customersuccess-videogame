import type { Source } from "../domain/source";
import type { Account, Person } from "../domain/types";
import { seedSource } from "../seed/seedSource";
import { bodyOf, crest, facade } from "./art";

/** The one data source the screens read. Swap here for a real adapter later. */
export const src: Source = seedSource();

export const person = (id: string): Person => src.getProfile(id)!.person;
export const account = (id: string): Account => src.listAccounts().find((a) => a.id === id)!;
export const staffOf = (accountId: string) =>
  src.listPeople().filter((p) => p.accountId === accountId && p.role !== "student").sort((a, b) => (a.role === b.role ? 0 : a.role === "teacher" ? -1 : 1));

const variantOf = (a: Account) => src.listAccounts().filter((x) => x.attributes.institutionType === a.attributes.institutionType).findIndex((x) => x.id === a.id);

export const facadeFor = (a: Account, u = 4) =>
  facade({ type: a.attributes.institutionType, loc: a.attributes.location, variant: variantOf(a), staff: staffOf(a.id).map((p) => ({ role: p.role as "teacher" | "admin", body: bodyOf(p.id) })) }, u);

export const crestFor = (a: Account) => crest({ id: a.id, name: a.name, type: a.attributes.institutionType, loc: a.attributes.location });

/** Three students from the teacher's class, for the 3:30 pm classroom panel. */
export function crowdOf(teacherId: string): number[] {
  const c = src.listClasses().find((k) => k.teacherId === teacherId);
  return c ? src.listPeople().filter((p) => p.classId === c.id).slice(0, 3).map((p) => bodyOf(p.id)) : [];
}

export const TYPE_WORD = { traditional: "Traditional", "distance-ed": "Virtual school", tutoring: "Tutoring" } as const;
export const confDots = (c: number) => "●".repeat(c) + "○".repeat(4 - c);

/** The school picture on the town map: the building only, sized for the map. */
export const mapFacadeFor = (a: Account) =>
  facade({ type: a.attributes.institutionType, loc: a.attributes.location, variant: variantOf(a), staff: [] }, 1.6).replace('width="100%"', 'width="102" height="70"');
