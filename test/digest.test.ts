import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { bubbles } from "../src/engine/bubbles";
import { currentMoment } from "../src/engine/day";
import { buildDigest, toMarkdown } from "../src/engine/digest";
import { chooseOption, decideProposal, enterPerson, isFinished, newGame, pendingNoticing, submitChapterNote, tapBubble, type Game } from "../src/engine/game";
import { proposalsOf } from "../src/engine/noticing";
import type { Lens } from "../src/engine/sweep";

const src = seedSource();
const snapshot = () => JSON.stringify(src.listPeople().map((p) => src.getProfile(p.id)));

/** Plays a whole sweep: every person, first choice each time, taps every bubble, keeps or drops every proposal. */
function playSweep(lens: Lens, keep: (i: number) => boolean = () => true) {
  let g: Game = newGame(src, lens);
  const met = new Map<string, string>();
  for (const ch of g.sweep.chapters) {
    for (const personId of ch.personIds) {
      g = enterPerson(g, personId);
      while (g.active) {
        const m = currentMoment(g.active)!;
        for (const b of bubbles(src, personId, m.id)) {
          if (b.gap) met.set(b.gap.id, b.gap.question);
          g = tapBubble(g, src, b);
        }
        g = chooseOption(g, m.choices[0]!.id);
      }
    }
    g = submitChapterNote(g, src, ch.id, `test-note ${ch.group}`);
    proposalsOf(g.noticings[ch.id]!).forEach((p, i) => (g = decideProposal(g, ch.id, p.id, keep(i) ? "keep" : "drop")));
  }
  return { g, met };
}

describe("end-of-sweep outputs", () => {
  it("[P2-M1-07] a scripted full sweep ends with an action list, gaps and team insights, none empty", () => {
    const { g } = playSweep("risk");
    expect(isFinished(g)).toBe(true);
    const d = buildDigest(src, g);
    expect(d.actions.length).toBeGreaterThan(0);
    expect(d.gaps.length).toBeGreaterThan(0);
    expect(d.insights.length).toBeGreaterThan(0);
    expect(d.insights.some((i) => i.source === "you-noticed")).toBe(true);
    expect(d.insights.some((i) => i.source === "game-suggested")).toBe(true);
  });

  it("[P2-M1-07] the gaps list equals the gap bubbles the player actually met", () => {
    const { g, met } = playSweep("location");
    expect(buildDigest(src, g).gaps.map((x) => x.id).sort()).toEqual([...met.keys()].sort());
  });

  it("[P2-M1-07] a gap bubble that was never tapped is not in the list", () => {
    let g = newGame(src, "risk");
    g = enterPerson(g, "dana");
    g = chooseOption(g, "look");
    g = chooseOption(g, "hand"); // the night moment shows "Why does Dana mark at night?" but we don't tap it
    g = chooseOption(g, "end");
    expect(g.gapsMet).toEqual([]);
  });

  it("[P2-M1-07] actions are ranked by risk × leverage, highest first", () => {
    const d = buildDigest(src, playSweep("risk").g);
    for (const a of d.actions) expect(a.score).toBe(a.risk * a.people.length);
    for (let i = 1; i < d.actions.length; i++) expect(d.actions[i - 1]!.score).toBeGreaterThanOrEqual(d.actions[i]!.score);
    expect(d.actions[0]!.text).toMatch(/AI-marking walkthrough/);
  });

  it("[P2-M1-07] gaps of the same kind become one action for everyone who has them", () => {
    const d = buildDigest(src, playSweep("risk").g);
    const why = d.actions.filter((a) => a.from.kind === "gap" && /mark at night/.test(a.text));
    expect(why).toHaveLength(1);
    expect([...why[0]!.people].sort()).toEqual(["callum", "dana", "ines", "marco", "priya"]);
    expect(why[0]!.text).toBe("Ask Dana, Priya, Callum, Ines and Marco why they mark at night");
    expect(new Set(d.actions.map((a) => a.text)).size).toBe(d.actions.length);
  });

  it("[P2-M1-07] a group spanning risk levels says so instead of claiming the highest", () => {
    const d = buildDigest(src, playSweep("location").g);
    const mixed = d.actions.find((a) => a.people.includes("noor") && a.people.includes("marco"))!;
    expect(mixed.riskMix).toBe("high + low");
  });

  it("[P2-M1-07] dropped proposals stay out of the insights and actions", () => {
    const d = buildDigest(src, playSweep("risk", () => false).g);
    expect(d.insights.every((i) => i.source === "you-noticed")).toBe(true);
    expect(d.actions.every((a) => a.from.kind === "gap")).toBe(true);
  });

  it("[P2-M1-07] each game-suggested insight carries its proof grid: one row per person, lit where the trait shows", () => {
    const d = buildDigest(src, playSweep("risk").g);
    const late = d.insights.find((i) => i.text === "Teachers mark after 9pm")!;
    expect(late.proof!.rows).toHaveLength(5);
    expect(late.proof!.rows.every((r) => r.lit.join() === "false,false,true")).toBe(true);
  });

  it("[P2-M1-07] exports as markdown with all three sections", () => {
    const md = toMarkdown(buildDigest(src, playSweep("risk").g));
    expect(md).toMatch(/^# Sweep digest: Risk/);
    expect(md).toMatch(/## Actions \(ranked by risk × leverage\)\n1\. /);
    expect(md).toMatch(/## Gaps you met\n- /);
    expect(md).toMatch(/## Team insights/);
    expect(md).toMatch(/\[you noticed\] test-note high/);
  });

  it("[P2-M1-07] nothing is written back to any profile", () => {
    const before = snapshot();
    buildDigest(src, playSweep("institutionType").g);
    expect(snapshot()).toBe(before);
  });

  it("[P2-M1-07] the next chapter waits for the chapter-end note", () => {
    let g = newGame(src, "risk");
    for (const id of g.sweep.chapters[0]!.personIds) {
      g = enterPerson(g, id);
      while (g.active) g = chooseOption(g, currentMoment(g.active)!.choices[0]!.id);
    }
    expect(pendingNoticing(g)?.id).toBe(g.sweep.chapters[0]!.id);
    expect(() => enterPerson(g, g.sweep.chapters[1]!.personIds[0]!)).toThrow(/notice/);
    expect(isFinished(g)).toBe(false);
  });
});
