// spec: P2-M1-04
import type { Source } from "../domain/source";
import type { Confidence, Fact, Person } from "../domain/types";
import { momentById } from "./moments";

export type BubbleKind = "time" | "ai" | "pride" | "trust" | "worry" | "gap";

/** What the player sees instead of the sentence (spec CHANGE 2026-12-11, P2-M1-04 rev 1). The words stay one hover away. */
export type Picture =
  | { readonly kind: "count"; readonly n: number; readonly of: number; readonly unit: "student" | "teacher" }
  | { readonly kind: "nights"; readonly n: number; readonly of: number }
  | { readonly kind: "parents" }
  | { readonly kind: "self" }
  | { readonly kind: "unknown"; readonly about: Exclude<BubbleKind, "gap"> };
export type Mood = "worried" | "tired" | "proud";

/** An icon thought over a person. Either a thought with evidence, or a gap (what the data can't say). */
export interface Bubble {
  /** unique within a moment: `${momentId}:${ruleId}` */
  readonly id: string;
  readonly ruleId: string;
  readonly kind: BubbleKind;
  readonly thought?: string;
  readonly evidence: readonly Fact[];
  readonly confidence?: Confidence;
  /** id is stable across moments, so meeting the same gap twice logs it once */
  readonly gap?: { readonly id: string; readonly question: string };
  readonly picture?: Picture;
}

type Thing = Exclude<BubbleKind, "gap">;
type Outcome = { kind: Thing; thought: string; evidence: Fact[]; picture?: Picture } | { gap: string; about: Thing } | null;

interface Ctx {
  person: Person;
  first: string;
  fact(key: string): Fact | undefined;
  /** facts with `key` on students in this teacher's class */
  classFacts(key: string): { facts: Fact[]; size: number };
  /** facts with `key` on everyone of `role` in this person's school */
  schoolFacts(role: Person["role"], key: string): { facts: Fact[]; size: number };
}

interface Rule {
  id: string;
  moments: readonly string[];
  build(c: Ctx): Outcome;
}

const thought = (kind: Thing, text: string, evidence: Fact[], picture?: Picture): Outcome => ({ kind, thought: text, evidence, picture });
const unknown = (gap: string, about: Thing): Outcome => ({ gap, about });

/** "n of N <phrase>", citing the yes facts (or all facts when n is 0). Null when there is no data at all. */
function countOf(kind: Thing, { facts, size }: { facts: Fact[]; size: number }, phrase: string, min = 0, unit: "student" | "teacher" = "student"): Outcome {
  if (facts.length === 0) return null;
  const yes = facts.filter((f) => f.value === "yes");
  if (yes.length < min) return null;
  return thought(kind, `${yes.length} of ${size} ${phrase}`, yes.length ? yes : facts, { kind: "count", n: yes.length, of: size, unit });
}

const TEACHER: Rule[] = [
  { id: "parents", moments: ["t-330"], build: (c) => (c.fact("parents_ask_about_ai")?.value === "yes" ? thought("worry", "Parents keep asking me about the AI", [c.fact("parents_ask_about_ai")!], { kind: "parents" }) : null) },
  { id: "pride", moments: ["t-330"], build: (c) => (c.fact("proud_of") ? thought("pride", `Proud: ${c.fact("proud_of")!.value}`, [c.fact("proud_of")!]) : null) },
  {
    id: "ai-marking",
    moments: ["t-330", "t-940-ai"],
    build: (c) => {
      const f = c.fact("ai_marking_trial");
      if (!f) return unknown(`Has ${c.first} tried AI marking?`, "ai");
      const text = f.value === "using" ? "AI marking gives me my evenings back" : f.value === "not started" ? "Haven't tried the AI marking yet" : `AI marking: ${f.value}`;
      return thought("ai", text, [f]);
    },
  },
  { id: "worry", moments: ["t-600-staff", "t-940-hand"], build: (c) => (c.fact("worry") ? thought("worry", `Worried: ${c.fact("worry")!.value}`, [c.fact("worry")!]) : null) },
  {
    id: "trust",
    moments: ["t-600-staff"],
    build: (c) => {
      const f = c.fact("trusts_platform");
      if (!f) return unknown(`Does ${c.first} trust the platform?`, "trust");
      return thought("trust", f.value === "yes" ? "I trust the platform" : `I'm ${f.value} of the platform`, [f]);
    },
  },
  { id: "class-ai", moments: ["t-600-class", "t-940-ai"], build: (c) => countOf("ai", c.classFacts("asks_ai_before_teacher"), "ask the AI before asking me") },
  { id: "class-net", moments: ["t-600-class"], build: (c) => countOf("worry", c.classFacts("patchy_internet_at_home"), "have patchy internet at home", 3) },
  { id: "class-offline", moments: ["t-600-class"], build: (c) => countOf("time", c.classFacts("works_offline_first"), "work offline first", 3) },
  {
    id: "class-homework",
    moments: ["t-600-class"],
    build: (c) => {
      const { facts, size } = c.classFacts("homework_time");
      if (facts.length === 0) return null;
      const late = facts.filter((f) => f.value === "after 9pm");
      return thought("time", `${late.length} of ${size} do homework after 9pm`, late.length ? late : facts, { kind: "count", n: late.length, of: size, unit: "student" });
    },
  },
  {
    id: "class-homework-gap",
    moments: ["t-600-class"],
    build: (c) => {
      const { facts, size } = c.classFacts("homework_time");
      return facts.length < size ? unknown(`When do ${size - facts.length} of ${c.first}'s ${size} students do homework?`, "time") : null;
    },
  },
  {
    id: "night",
    moments: ["t-940-hand"],
    build: (c) => {
      const f = c.fact("marks_after_9pm");
      if (!f) return unknown(`Does ${c.first} mark at night?`, "time");
      if (f.value !== "yes") return thought("time", "Marking's done before 9", [f]);
      const logins = c.fact("late_night_logins");
      const m = logins && /(\d+) of the last (\d+) nights/.exec(logins.value);
      return thought("time", logins ? `Marking past 9 again: ${logins.value}` : "Marking past 9 again", logins ? [f, logins] : [f], m ? { kind: "nights", n: Number(m[1]), of: Number(m[2]) } : undefined);
    },
  },
  {
    id: "why-late",
    moments: ["t-940-hand"],
    build: (c) => {
      if (c.fact("marks_after_9pm")?.value !== "yes") return null;
      const why = c.fact("why_marks_late");
      return why ? thought("time", `Marking late because: ${why.value}`, [why]) : unknown(`Why does ${c.first} mark at night?`, "time");
    },
  },
  { id: "own-net", moments: ["t-940-ai"], build: (c) => (c.fact("patchy_internet_at_home")?.value === "yes" ? thought("worry", "Will the upload work on this internet?", [c.fact("patchy_internet_at_home")!]) : null) },
  { id: "own-offline", moments: ["t-940-ai"], build: (c) => (c.fact("works_offline_first")?.value === "yes" ? thought("time", "Syncing the offline work first", [c.fact("works_offline_first")!]) : null) },
];

const ADMIN: Rule[] = [
  {
    id: "renewal",
    moments: ["a-900", "a-1530-budget"],
    build: (c) => {
      const f = c.fact("renewal_owner_unclear");
      if (!f) return unknown(`Who signs ${c.first}'s renewal?`, "worry");
      return f.value === "yes" ? thought("worry", "Who actually signs our renewal?", [f]) : thought("trust", "I sign off the renewal", [f]);
    },
  },
  {
    id: "trust",
    moments: ["a-900", "a-1530-quiet"],
    build: (c) => {
      const f = c.fact("trusts_platform");
      if (!f) return unknown(`Does ${c.first} trust the platform?`, "trust");
      return thought("trust", f.value === "yes" ? "I trust the platform" : `I'm ${f.value} about the platform`, [f]);
    },
  },
  {
    id: "usage-report",
    moments: ["a-1200-report"],
    build: (c) => {
      const f = c.fact("sees_usage_reports");
      return f ? thought("trust", `I read the usage report ${f.value}`, [f]) : unknown(`Does ${c.first} see usage reports?`, "trust");
    },
  },
  { id: "school-ai", moments: ["a-1200-report"], build: (c) => countOf("ai", c.schoolFacts("student", "asks_ai_before_teacher"), "students ask the AI before their teacher") },
  { id: "school-late", moments: ["a-1200-teachers"], build: (c) => countOf("time", c.schoolFacts("teacher", "marks_after_9pm"), "teachers mark after 9pm", 0, "teacher") },
  {
    id: "school-ai-marking",
    moments: ["a-1200-teachers"],
    build: (c) => {
      const { facts, size } = c.schoolFacts("teacher", "ai_marking_trial");
      if (facts.length === 0) return unknown(`Which of ${c.first}'s teachers use AI marking?`, "ai");
      const using = facts.filter((f) => f.value === "using");
      return thought("ai", `${using.length} of ${size} teachers use the AI marking`, using.length ? using : facts, { kind: "count", n: using.length, of: size, unit: "teacher" });
    },
  },
  { id: "worry", moments: ["a-1200-teachers", "a-1530-budget"], build: (c) => (c.fact("worry") ? thought("worry", `Worried: ${c.fact("worry")!.value}`, [c.fact("worry")!]) : null) },
  { id: "pride", moments: ["a-1530-quiet"], build: (c) => (c.fact("proud_of") ? thought("pride", `Proud: ${c.fact("proud_of")!.value}`, [c.fact("proud_of")!]) : null) },
  { id: "school-net", moments: ["a-1530-quiet"], build: (c) => countOf("worry", c.schoolFacts("student", "patchy_internet_at_home"), "students have patchy internet at home", 3) },
];

const firstName = (p: Person) => (/^(Mr|Ms|Mrs|Dr) /.test(p.name) ? p.name : p.name.split(" ")[0]!);

// A Source is read-only, so a person's bubbles at a moment never change: compute each once per source.
const cache = new WeakMap<Source, Map<string, readonly Bubble[]>>();

/** The bubbles over a teacher or admin at a day moment. Pure and deterministic. */
export function bubbles(src: Source, personId: string, momentId: string): Bubble[] {
  let bySrc = cache.get(src);
  if (!bySrc) cache.set(src, (bySrc = new Map()));
  const key = `${personId}|${momentId}`;
  let hit = bySrc.get(key);
  if (!hit) bySrc.set(key, (hit = Object.freeze(computeBubbles(src, personId, momentId))));
  return [...hit];
}

function computeBubbles(src: Source, personId: string, momentId: string): Bubble[] {
  const profile = src.getProfile(personId);
  if (!profile) throw new Error(`unknown person ${personId}`);
  const person = profile.person;
  if (person.role === "student") throw new Error("students are not playable");
  const moment = momentById(momentId);
  if (!moment || moment.role !== person.role) throw new Error(`moment ${momentId} is not a ${person.role} moment`);

  const people = src.listPeople();
  const factsFor = (ids: string[], key: string) => ids.flatMap((id) => src.getProfile(id)!.facts.filter((f) => f.key === key));
  const ctx: Ctx = {
    person,
    first: firstName(person),
    fact: (key) => profile.facts.find((f) => f.key === key),
    classFacts: (key) => {
      const cls = src.listClasses().find((c) => c.teacherId === person.id);
      const ids = cls ? people.filter((p) => p.classId === cls.id).map((p) => p.id) : [];
      return { facts: factsFor(ids, key), size: ids.length };
    },
    schoolFacts: (role, key) => {
      const ids = people.filter((p) => p.accountId === person.accountId && p.role === role).map((p) => p.id);
      return { facts: factsFor(ids, key), size: ids.length };
    },
  };

  const out: Bubble[] = [];
  for (const rule of person.role === "teacher" ? TEACHER : ADMIN) {
    if (!rule.moments.includes(momentId)) continue;
    const o = rule.build(ctx);
    if (!o) continue;
    const id = `${momentId}:${rule.id}`;
    if ("gap" in o) out.push({ id, ruleId: rule.id, kind: "gap", evidence: [], gap: { id: `${person.id}:${rule.id}`, question: o.gap }, picture: { kind: "unknown", about: o.about } });
    else out.push({ id, ruleId: rule.id, kind: o.kind, thought: o.thought, evidence: o.evidence, confidence: Math.min(...o.evidence.map((f) => f.confidence)) as Confidence, picture: o.picture ?? { kind: "self" } });
  }
  return out;
}

/** The feeling a face shows at a moment, strongest first: worried, then tired (time pressure), then proud. */
export function moodOf(bs: readonly Pick<Bubble, "kind">[]): Mood | null {
  if (bs.some((b) => b.kind === "worry")) return "worried";
  if (bs.some((b) => b.kind === "time")) return "tired";
  if (bs.some((b) => b.kind === "pride")) return "proud";
  return null;
}
