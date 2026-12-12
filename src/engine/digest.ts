// spec: P2-M1-07
import type { Source } from "../domain/source";
import type { Risk } from "../domain/types";
import { riskFor, type Game } from "./game";
import { keptProposals, type Noticing, type Proposal } from "./noticing";
import { clockLabel } from "./town";
import { notesOfWeek, type Notes } from "./notes";
import { chapterLabel, LENS_LABEL } from "./sweep";

const RISK_WEIGHT: Record<Risk, number> = { high: 3, medium: 2, low: 1 };

export interface Action {
  readonly id: string;
  readonly text: string;
  readonly people: readonly string[];
  /** 3 high, 2 medium, 1 low: the riskiest school among the people */
  readonly risk: number;
  /** risk × leverage, leverage = people reached */
  readonly score: number;
  /** the risk levels among the people, highest first, e.g. "high + low" */
  readonly riskMix: string;
  readonly from: { readonly kind: "insight" | "gap"; readonly label: string };
}

export interface ProofGrid {
  readonly rows: readonly { readonly personId: string; readonly name: string; readonly lit: readonly [boolean, boolean, boolean] }[];
}

export interface Insight {
  readonly id: string;
  readonly chapter: string;
  readonly text: string;
  readonly source: "you-noticed" | "game-suggested";
  readonly proof?: ProofGrid;
}

export interface Digest {
  readonly lens: string;
  readonly actions: readonly Action[];
  readonly gaps: readonly { readonly id: string; readonly personId: string; readonly question: string }[];
  readonly insights: readonly Insight[];
  /** town sweep: schools where nobody was played */
  readonly unvisited: readonly { readonly id: string; readonly name: string }[];
}

const ACTION_TEXT: Record<string, (names: string, p: Proposal) => string> = {
  parents_ask_about_ai: (n) => `Send ${n} the parent FAQ on how the AI is used`,
  marks_after_9pm: (n) => `Offer an AI-marking walkthrough to ${n}`,
  asks_ai_before_teacher: (n) => `Show ${n} what their students ask the AI`,
  patchy_internet_at_home: (n, p) => (p.scope === "class" ? `Send ${n} the offline-upload guide for their classes` : `Send ${n} the offline-upload guide`),
  works_offline_first: (n) => `Check offline sync works for ${n}'s classes`,
  renewal_owner_unclear: (n) => `Confirm who signs the renewal with ${n}`,
};

/** One action per kind of gap, by bubble rule id. */
const GAP_TEXT: Record<string, (names: string) => string> = {
  "why-late": (n) => `Ask ${n} why they mark at night`,
  night: (n) => `Find out whether ${n} mark at night`,
  trust: (n) => `Ask ${n} how they feel about the platform`,
  "ai-marking": (n) => `Find out whether ${n} have tried AI marking`,
  "class-homework-gap": (n) => `Find out when ${n}'s students do homework`,
  "usage-report": (n) => `Check whether ${n} see the usage reports`,
  renewal: (n) => `Find out who signs the renewal for ${n}`,
  "school-ai-marking": (n) => `Find out which of ${n}'s teachers use AI marking`,
};

const RISK_WORD = ["", "low", "medium", "high"];
const mixOf = (risks: number[]) => [...new Set(risks)].sort((a, b) => b - a).map((r) => RISK_WORD[r]).join(" + ");

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Builds the three end-of-sweep outputs. Reads only: nothing is written back to any profile. */
export function buildDigest(src: Source, g: Game, notes: Notes = {}): Digest {
  const people = src.listPeople();
  const person = (id: string) => people.find((p) => p.id === id)!;
  const first = (id: string) => (/^(Mr|Ms|Mrs|Dr) /.test(person(id).name) ? person(id).name : person(id).name.split(" ")[0]!);
  const riskOf = (id: string) => RISK_WEIGHT[riskFor(src, g, person(id).accountId).level];

  const insights: Insight[] = [];
  const actions: Action[] = [];
  const kept = (n: Noticing) => {
    const ch = n.chapter;
    for (const p of keptProposals(n)) {
      const rows = ch.personIds
        .filter((id) => person(id).role === p.role)
        .map((id) => {
          const on = p.holders.includes(id);
          return { personId: id, name: person(id).name, lit: [on && p.slot === 0, on && p.slot === 1, on && p.slot === 2] as [boolean, boolean, boolean] };
        });
      insights.push({ id: p.id, chapter: chapterLabel(ch), text: p.label, source: "game-suggested", proof: { rows } });
      const risk = Math.max(...p.holders.map(riskOf));
      const names = list(p.holders.map(first));
      const text = (ACTION_TEXT[p.key] ?? ((x: string) => `Follow up with ${x}: ${p.label}`))(names, p);
      actions.push({ id: `act:${p.id}`, text, people: p.holders, risk, score: risk * p.holders.length, riskMix: mixOf(p.holders.map(riskOf)), from: { kind: "insight", label: p.label } });
    }
  };
  for (const ch of g.sweep.chapters) {
    const n = g.noticings[ch.id];
    if (!n?.note) continue;
    insights.push({ id: `${ch.id}:note`, chapter: chapterLabel(ch), text: n.note, source: "you-noticed" });
    kept(n);
  }
  // spec: P2-M2-05 — the town sweep's closing note, then pins, then the kept proposals per lens group
  if (g.closing) {
    insights.push({ id: "closing:note", chapter: "Closing note", text: g.closing.note, source: "you-noticed" });
    for (const pin of g.pins) insights.push({ id: pin.id, chapter: `Pinned at ${clockLabel(pin.at)}`, text: pin.text, source: "you-noticed" });
    // spec: P2-M4-07 — this week's margin notes, by person
    if (g.week)
      notesOfWeek(notes, g.week).forEach(({ personId, note }, i) => {
        const p = people.find((x) => x.id === personId);
        insights.push({ id: `note:${personId}:${i}`, chapter: `Margin notes · week ${g.week}`, text: `${p?.name ?? personId}: ${note.text}`, source: "you-noticed" });
      });
    for (const n of g.closing.groups) kept(n);
  }
  // Gaps of the same kind (same bubble rule) in the same chapter become one action for everyone who has them.
  const byRule = new Map<string, typeof g.gapsMet>();
  for (const gap of g.gapsMet) {
    const chapter = g.sweep.chapters.find((c) => c.personIds.includes(gap.personId))?.id ?? "";
    const key = `${chapter}|${gap.id.slice(gap.personId.length + 1)}`;
    byRule.set(key, [...(byRule.get(key) ?? []), gap]);
  }
  for (const [key, gaps] of byRule) {
    const rule = key.slice(key.indexOf("|") + 1);
    const ids = gaps.map((x) => x.personId);
    const risk = Math.max(...ids.map(riskOf));
    const tpl = GAP_TEXT[rule];
    const text = gaps.length === 1 || !tpl ? (gaps.length === 1 ? `Find out: ${gaps[0]!.question}` : `Find out (${gaps.length} people): ${gaps[0]!.question}`) : tpl(list(ids.map(first)));
    actions.push({ id: `act:gap:${key}`, text, people: ids, risk, score: risk * ids.length, riskMix: mixOf(ids.map(riskOf)), from: { kind: "gap", label: gaps.length === 1 ? gaps[0]!.question : `${gaps.length} gaps you met` } });
  }
  // Ties: riskier first, then patterns before unknowns, then alphabetical.
  const kindRank = (a: Action) => (a.from.kind === "insight" ? 0 : 1);
  actions.sort((a, b) => b.score - a.score || b.risk - a.risk || kindRank(a) - kindRank(b) || a.text.localeCompare(b.text));
  const played = (aid: string) => people.some((p) => p.accountId === aid && g.sweep.visited.has(p.id));
  const unvisited = g.lens === "town" ? src.listAccounts().filter((a) => !played(a.id)).map((a) => ({ id: a.id, name: a.name })) : [];
  return { lens: LENS_LABEL[g.lens], actions, gaps: g.gapsMet.map((x) => ({ ...x })), insights, unvisited };
}

export function toMarkdown(d: Digest): string {
  const out = [`# Sweep digest: ${d.lens}`, "", "## Actions (ranked by risk × leverage)"];
  d.actions.forEach((a, i) => out.push(`${i + 1}. ${a.text} (${a.people.length} ${a.people.length === 1 ? "person" : "people"} · ${a.riskMix} risk · from "${a.from.label}")`));
  out.push("", "## Gaps you met");
  for (const g of d.gaps) out.push(`- ${g.question}`);
  out.push("", "## Team insights");
  let chapter = "";
  for (const i of d.insights) {
    if (i.chapter !== chapter) out.push("", `### ${(chapter = i.chapter)}`);
    out.push(`- [${i.source === "you-noticed" ? "you noticed" : "game-suggested"}] ${i.text}`);
  }
  if (d.unvisited.length) {
    out.push("", "## Schools not visited");
    for (const u of d.unvisited) out.push(`- ${u.name}`);
  }
  return out.join("\n") + "\n";
}
