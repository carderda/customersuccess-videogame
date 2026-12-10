// spec: P2-M1-06
import type { Source } from "../domain/source";
import type { Chapter } from "./sweep";

/** Which time column (0–2) the trait shows up in on the comic page; drives the proof grid. */
const TRAITS: Record<string, { teacher?: { self?: string; class?: string }; admin?: { self?: string }; slot: 0 | 1 | 2 }> = {
  parents_ask_about_ai: { teacher: { self: "Parents keep asking teachers about the AI" }, slot: 0 },
  marks_after_9pm: { teacher: { self: "Teachers mark after 9pm" }, slot: 2 },
  asks_ai_before_teacher: { teacher: { class: "Most of their students ask the AI before the teacher" }, slot: 1 },
  patchy_internet_at_home: { teacher: { self: "Teachers themselves have patchy internet at home", class: "Most of their students have patchy internet at home" }, slot: 1 },
  works_offline_first: { teacher: { self: "Teachers work offline first", class: "Most of their students work offline first" }, slot: 1 },
  renewal_owner_unclear: { admin: { self: "Admins aren't sure who signs the renewal" }, slot: 0 },
  trusts_platform: { admin: { self: "Admins trust the platform" }, slot: 0 },
};

/** A shared trait the game proposes after the player has written their own note. */
export interface Proposal {
  readonly id: string;
  readonly role: "teacher" | "admin";
  readonly scope: "self" | "class";
  readonly key: string;
  readonly value: "yes";
  readonly label: string;
  /** people in the chapter who hold the trait */
  readonly holders: readonly string[];
  /** people in the chapter with this role */
  readonly of: number;
  readonly slot: 0 | 1 | 2;
  readonly source: "game-suggested";
}

/** Step 1 state holds only the chapter: no proposals exist until a note is submitted. */
export interface Noticing {
  readonly chapter: Chapter;
  readonly note?: string;
  readonly decisions?: Readonly<Record<string, "keep" | "drop">>;
}
interface Noticed extends Noticing {
  readonly note: string;
  readonly proposals: readonly Proposal[];
  readonly decisions: Readonly<Record<string, "keep" | "drop">>;
}

export const startNoticing = (chapter: Chapter): Noticing => ({ chapter });

/** Step 2 only happens here: the player's note goes in first, then the game works out its proposals. */
export function submitNote(src: Source, n: Noticing, note: string): Noticed {
  if (!note.trim()) throw new Error("write what you noticed first");
  return { chapter: n.chapter, note: note.trim(), proposals: findTraits(src, n.chapter), decisions: {} };
}

export function proposalsOf(n: Noticing): readonly Proposal[] {
  if (!("proposals" in n)) throw new Error("write your note first");
  return (n as Noticed).proposals;
}

export function decide(n: Noticing, proposalId: string, choice: "keep" | "drop"): Noticed {
  const props = proposalsOf(n);
  if (!props.some((p) => p.id === proposalId)) throw new Error(`no proposal ${proposalId}`);
  const done = n as Noticed;
  return { ...done, decisions: { ...done.decisions, [proposalId]: choice } };
}

export const keptProposals = (n: Noticing): Proposal[] =>
  "proposals" in n ? (n as Noticed).proposals.filter((p) => (n as Noticed).decisions[p.id] === "keep") : [];

/** ≥ 2 and ≥ 60% of the chapter's teachers (or admins) hold it. "class" = over half the teacher's class. */
function findTraits(src: Source, chapter: Chapter): Proposal[] {
  const people = src.listPeople();
  const yes = (id: string, key: string) => src.getProfile(id)!.facts.some((f) => f.key === key && f.value === "yes");
  const classOf = (teacherId: string) => {
    const c = src.listClasses().find((k) => k.teacherId === teacherId);
    return c ? people.filter((p) => p.classId === c.id).map((p) => p.id) : [];
  };
  const holds = (id: string, scope: "self" | "class", key: string) => {
    if (scope === "self") return yes(id, key);
    const kids = classOf(id);
    return kids.filter((k) => yes(k, key)).length * 2 > kids.length;
  };
  const out: Proposal[] = [];
  for (const role of ["teacher", "admin"] as const) {
    const members = chapter.personIds.filter((id) => people.find((p) => p.id === id)?.role === role);
    if (members.length === 0) continue;
    for (const scope of role === "teacher" ? (["self", "class"] as const) : (["self"] as const)) {
      const pool = scope === "self" ? members : members.flatMap(classOf);
      const keys = [...new Set(pool.flatMap((id) => src.getProfile(id)!.facts.filter((f) => f.value === "yes").map((f) => f.key)))].sort();
      for (const key of keys) {
        const holders = members.filter((id) => holds(id, scope, key));
        if (holders.length < 2 || holders.length / members.length < 0.6) continue;
        const t = TRAITS[key];
        const roleLabels = (t?.[role] ?? {}) as { self?: string; class?: string };
        const label = roleLabels[scope] ?? `${role === "teacher" ? "Teachers" : "Admins"}${scope === "class" ? "' classes" : ""}: ${key.replace(/_/g, " ")}`;
        out.push({ id: `${chapter.id}:${role}:${scope}:${key}`, role, scope, key, value: "yes", label, holders, of: members.length, slot: t?.slot ?? 1, source: "game-suggested" });
      }
    }
  }
  return out;
}
