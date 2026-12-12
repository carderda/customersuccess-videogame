// spec: P2-M4-11 — the weekly digest, written for three readers: the player next week, their CS team and the product team.
// Your read comes first; the game's patterns are worked out only after it. Reads only: nothing is written back.
import type { Source } from "../domain/source";
import type { TaskType, Warmth } from "../domain/types";
import { blockers } from "../seed/blockers";
import { termPatterns } from "../seed/term";
import { MOVE_LABEL, plansOfWeek, planOf, defaultTarget, type Plans } from "./moves";
import { notesOfWeek, type Notes } from "./notes";
import { releasedItems } from "./term";
import { warmthOf } from "./warmth";

export type Reader = "me" | "cs" | "product";
export const READER_LABEL: Record<Reader, string> = { me: "Me next week", cs: "CS team", product: "Product" };
export type SectionId = "read" | "since" | "off" | "patterns" | "next" | "notes";
/** Who each section is for: the routing stamps. */
export const ROUTE: Record<SectionId, readonly Reader[]> = {
  read: ["me", "cs", "product"],
  since: ["me", "cs"],
  off: ["cs", "product"],
  patterns: ["me", "cs", "product"],
  next: ["me", "cs"],
  notes: ["me"],
};
export const SECTION_TITLE: Record<SectionId, string> = {
  read: "Your read",
  since: "1 · Since last week",
  off: "2 · Still off the platform, and why",
  patterns: "3 · Patterns",
  next: "4 · Next moves and open questions",
  notes: "Margin notes",
};

export const TASK_WORD: Record<TaskType, string> = { essays: "Essays", quizzes: "Quizzes", feedback: "Feedback", reports: "Report cards", "lesson-prep": "Lesson prep", "usage-review": "Usage review", "pd-planning": "PD planning" };

export interface WeeklyDigest {
  readonly week: number;
  readonly dates: string;
  readonly read?: string;
  readonly since: readonly { personId: string; name: string; school: string; bet: Warmth; actual?: Warmth; reason: string }[];
  readonly off: readonly { accountId: string; school: string; tasks: readonly { type: TaskType; people: readonly string[]; blocker?: string }[] }[];
  /** empty until the player has written their read */
  readonly patterns: readonly { id: string; claim: string; holds: number; of: number; counter: readonly string[]; baseHolds: number; baseOf: number }[];
  readonly moves: readonly { accountId: string; school: string; text?: string }[];
  readonly gaps: readonly { question: string; who: readonly string[] }[];
  readonly notes: readonly { name: string; text: string }[];
}

const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function weeklyDigest(src: Source, week: number, plans: Plans, notes: Notes, read: string | undefined, now: Date = new Date()): WeeklyDigest {
  const people = src.listPeople();
  const accounts = src.listAccounts();
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? id;
  const schoolOf = (id: string) => accounts.find((a) => a.id === id)?.name ?? id;
  const staff = people.filter((p) => p.role !== "student");
  const upTo = (id: string) => releasedItems(src, id, now).filter((i) => i.week <= week);
  const wk = src.getTerm().weeks.find((w) => w.n === week)!;
  const start = new Date(`${wk.start}T00:00:00`), end = new Date(start.getTime() + (wk.schoolDays - 1) * 86_400_000);

  // 1 · bets made last week against this week's warmth, with the evidence behind it
  const since = plansOfWeek(plans, week - 1).flatMap(({ accountId, plan }) =>
    Object.entries(plan.bets).map(([personId, bet]) => {
      const r = warmthOf(src, personId, week, now);
      return { personId, name: nameOf(personId), school: schoolOf(accountId), bet, actual: r.warmth, reason: r.evidence[0]?.text ?? "no logins and nothing said this week" };
    }),
  );

  // 2 · this week's tasks still off the platform, per school, with what blocks each
  const off = accounts.flatMap((a) => {
    const byType = new Map<TaskType, Set<string>>();
    for (const p of staff.filter((x) => x.accountId === a.id))
      for (const i of releasedItems(src, p.id, now)) if (i.week === week && i.kind === "task" && i.task!.mode === "off") byType.set(i.task!.type, (byType.get(i.task!.type) ?? new Set()).add(p.name));
    if (!byType.size) return [];
    return [{ accountId: a.id, school: a.name, tasks: [...byType].map(([type, ps]) => ({ type, people: [...ps], blocker: blockers[a.id]?.[type] })) }];
  });

  // 3 · the planted patterns over everything released so far, each with its counter-examples and base rate
  const patterns = read?.trim()
    ? termPatterns.map((pat) => {
        const inGroup = staff.filter((p) => pat.inGroup(src, p.id));
        const role = inGroup[0]?.role;
        const outside = staff.filter((p) => p.role === role && !pat.inGroup(src, p.id));
        const holds = (id: string) => pat.holds(upTo(id));
        return { id: pat.id, claim: pat.claim, holds: inGroup.filter((p) => holds(p.id)).length, of: inGroup.length, counter: inGroup.filter((p) => !holds(p.id)).map((p) => p.name), baseHolds: outside.filter((p) => holds(p.id)).length, baseOf: outside.length };
      })
        // a pattern shows once it holds for most of its group (60%, as planted) and more often than elsewhere
        .filter((p) => p.of > 0 && p.holds / p.of >= 0.6 && p.holds / p.of > p.baseHolds / Math.max(1, p.baseOf))
    : [];

  // 4 · this week's moves per school, and the open questions grouped by question (one line each, listing who)
  const moves = accounts.map((a) => {
    const plan = planOf(plans, a.id, week);
    if (!plan) return { accountId: a.id, school: a.name };
    const who = plan.move && nameOf(plan.targetId ?? defaultTarget(src, a.id, plan.move) ?? "");
    const move = plan.move ? `${MOVE_LABEL[plan.move]}${plan.move === "wait" ? "" : ` with ${who}`}` : "";
    return { accountId: a.id, school: a.name, text: [move, plan.text && `“${plan.text}”`].filter(Boolean).join(" · ") };
  });
  const gaps: { question: string; who: string[] }[] = [];
  const add = (question: string, who: string[]) => who.length && gaps.push({ question, who });
  add("Who signs the renewal?", accounts.filter((a) => !a.contract?.signerId).map((a) => a.name));
  add("When does the contract renew?", accounts.filter((a) => !a.renewsOn).map((a) => a.name));
  add("Why no logins and nothing said this week?", staff.filter((p) => !warmthOf(src, p.id, week, now).warmth).map((p) => p.name));

  return {
    week,
    dates: `${fmt(start)}–${start.getMonth() === end.getMonth() ? end.getDate() : fmt(end)}, ${end.getFullYear()}`,
    read: read?.trim() || undefined,
    since,
    off,
    patterns,
    moves,
    gaps,
    notes: notesOfWeek(notes, week).map(({ personId, note }) => ({ name: nameOf(personId), text: note.text })),
  };
}

/** Player text can't break the export: lines that would start a heading, quote, list or rule are escaped. */
export const escapeMd = (s: string) =>
  s
    .split(/\r?\n/)
    .map((l) =>
      l
        // inline: emphasis, links, code spans, raw HTML
        .replace(/([\\`*_[\]<>])/g, "\\$1")
        // line starts: headings, lists, rules, setext underlines, code fences
        .replace(/^(\s*)([#+-]|~|=+$|\d+[.)])/, "$1\\$2"),
    )
    .join("  \n");

const forReader = (id: SectionId, r: Reader | "all") => r === "all" || ROUTE[id].includes(r);

export function weeklyMarkdown(d: WeeklyDigest, reader: Reader | "all" = "all", exportedAt: Date = new Date()): string {
  const out = [`# Weekly digest · Week ${d.week} · ${d.dates}`, "", `_Exported ${exportedAt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}${reader === "all" ? "" : ` · ${READER_LABEL[reader]}'s copy`}_`];
  const sec = (id: SectionId, lines: string[]) => {
    if (!forReader(id, reader)) return;
    out.push("", `## ${SECTION_TITLE[id]}`, `_for: ${ROUTE[id].map((r) => READER_LABEL[r]).join(", ")}_`, "", ...(lines.length ? lines : ["- nothing this week"]));
  };
  sec("read", d.read ? [escapeMd(d.read)] : ["- not written yet"]);
  sec("since", d.since.map((s) => `- ${escapeMd(s.name)} (${s.school}): you expected ${s.bet}, it was ${s.actual ?? "no evidence"}. ${escapeMd(s.reason)}`));
  sec("off", d.off.flatMap((s) => [`- **${s.school}**`, ...s.tasks.map((t) => `  - ${TASK_WORD[t.type]} (${t.people.join(", ")}): ${t.blocker ?? "blocker ?"}`)]));
  sec("patterns", d.patterns.map((p) => `- ${p.claim}: ${p.holds} of ${p.of} in the group, ${p.of - p.holds} counter-example${p.of - p.holds === 1 ? "" : "s"}${p.counter.length ? ` (${p.counter.join(", ")})` : ""}; base rate ${p.baseHolds} of ${p.baseOf} elsewhere`));
  sec("next", [...d.moves.map((m) => `- ${m.school}: ${m.text ? escapeMd(m.text) : "no move logged"}`), ...d.gaps.map((g) => `- ${g.question} ${g.who.join(", ")}`)]);
  if (d.notes.length) sec("notes", d.notes.map((n) => `- ${n.name}: ${escapeMd(n.text)}`));
  return out.join("\n") + "\n";
}
