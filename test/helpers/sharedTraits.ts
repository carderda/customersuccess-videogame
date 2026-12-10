import type { Source } from "../../src/domain/source";
import type { PlantedPattern } from "../../src/seed/patterns";

const LENSES = ["risk", "location", "institutionType"] as const;

/**
 * Brute force: every (lens group, role, scope, fact key) where ≥ 2 and ≥ 60% of the group's
 * teachers or admins hold the trait. "self" = the person's own fact is "yes";
 * "class" = over half the teacher's class has the fact "yes".
 */
export function holdingTraits(src: Source): PlantedPattern[] {
  const people = src.listPeople();
  const yes = (id: string, key: string) => src.getProfile(id)!.facts.some((f) => f.key === key && f.value === "yes");
  const keysOf = (ids: string[]) => new Set(ids.flatMap((id) => src.getProfile(id)!.facts.filter((f) => f.value === "yes").map((f) => f.key)));
  const classOf = (teacherId: string) => {
    const c = src.listClasses().find((k) => k.teacherId === teacherId);
    return c ? people.filter((p) => p.classId === c.id).map((p) => p.id) : [];
  };
  const classYes = (teacherId: string, key: string) => {
    const kids = classOf(teacherId);
    return kids.filter((k) => yes(k, key)).length * 2 > kids.length;
  };
  const out: PlantedPattern[] = [];
  for (const lens of LENSES) {
    const groups = new Set(src.listAccounts().map((a) => a.attributes[lens]));
    for (const group of groups) {
      const ids = new Set(src.listAccounts().filter((a) => a.attributes[lens] === group).map((a) => a.id));
      for (const role of ["teacher", "admin"] as const) {
        const members = people.filter((p) => ids.has(p.accountId) && p.role === role).map((p) => p.id);
        if (members.length === 0) continue;
        const scopes = role === "teacher" ? (["self", "class"] as const) : (["self"] as const);
        for (const scope of scopes) {
          const keys = scope === "self" ? keysOf(members) : keysOf(members.flatMap(classOf));
          for (const key of keys) {
            const holders = members.filter((m) => (scope === "self" ? yes(m, key) : classYes(m, key)));
            if (holders.length >= 2 && holders.length / members.length >= 0.6) out.push({ lens, group, role, scope, key, value: "yes" });
          }
        }
      }
    }
  }
  return out;
}

export const patternKey = (p: PlantedPattern) => `${p.lens}:${p.group}:${p.role}:${p.scope}:${p.key}=${p.value}`;
