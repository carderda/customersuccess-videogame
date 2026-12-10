// spec: P2-M1-07
import type { Source } from "../domain/source";
import type { Risk } from "../domain/types";
import type { Game } from "./game";
import { keptProposals, type Proposal } from "./noticing";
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
}

const ACTION_TEXT: Record<string, (names: string, p: Proposal) => string> = {
  marks_after_9pm: (n) => `Offer an AI-marking walkthrough to ${n}`,
  asks_ai_before_teacher: (n) => `Show ${n} what their students ask the AI`,
  patchy_internet_at_home: (n, p) => (p.scope === "class" ? `Send ${n} the offline-upload guide for their classes` : `Send ${n} the offline-upload guide`),
  works_offline_first: (n) => `Check offline sync works for ${n}'s classes`,
  renewal_owner_unclear: (n) => `Confirm who signs the renewal with ${n}`,
};

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Builds the three end-of-sweep outputs. Reads only: nothing is written back to any profile. */
export function buildDigest(src: Source, g: Game): Digest {
  const people = src.listPeople();
  const person = (id: string) => people.find((p) => p.id === id)!;
  const first = (id: string) => (person(id).name.startsWith("Mr ") ? person(id).name : person(id).name.split(" ")[0]!);
  const riskOf = (id: string) => RISK_WEIGHT[src.listAccounts().find((a) => a.id === person(id).accountId)!.attributes.risk];

  const insights: Insight[] = [];
  const actions: Action[] = [];
  for (const ch of g.sweep.chapters) {
    const n = g.noticings[ch.id];
    if (!n?.note) continue;
    insights.push({ id: `${ch.id}:note`, chapter: chapterLabel(ch), text: n.note, source: "you-noticed" });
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
      actions.push({ id: `act:${p.id}`, text, people: p.holders, risk, score: risk * p.holders.length, from: { kind: "insight", label: p.label } });
    }
  }
  for (const gap of g.gapsMet) {
    const risk = riskOf(gap.personId);
    actions.push({ id: `act:${gap.id}`, text: `Find out: ${gap.question}`, people: [gap.personId], risk, score: risk, from: { kind: "gap", label: gap.question } });
  }
  actions.sort((a, b) => b.score - a.score || b.risk - a.risk || a.text.localeCompare(b.text));
  return { lens: LENS_LABEL[g.lens], actions, gaps: g.gapsMet.map((x) => ({ ...x })), insights };
}

const RISK_WORD = ["", "low", "medium", "high"];

export function toMarkdown(d: Digest): string {
  const out = [`# Sweep digest: ${d.lens}`, "", "## Actions (ranked by risk × leverage)"];
  d.actions.forEach((a, i) => out.push(`${i + 1}. ${a.text} (${a.people.length} ${a.people.length === 1 ? "person" : "people"} · ${RISK_WORD[a.risk]} risk · from "${a.from.label}")`));
  out.push("", "## Gaps you met");
  for (const g of d.gaps) out.push(`- ${g.question}`);
  out.push("", "## Team insights");
  let chapter = "";
  for (const i of d.insights) {
    if (i.chapter !== chapter) out.push("", `### ${(chapter = i.chapter)}`);
    out.push(`- [${i.source === "you-noticed" ? "you noticed" : "game-suggested"}] ${i.text}`);
  }
  return out.join("\n") + "\n";
}
