import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { bubbles } from "../src/engine/bubbles";
import { currentMoment } from "../src/engine/day";
import { buildDigest, toMarkdown } from "../src/engine/digest";
import { addPin, canFinish, chooseOption, decideClosing, enterPerson, isFinished, newTownGame, submitClosingNote, tapBubble, type Game } from "../src/engine/game";
import { keptProposals, proposalsOf } from "../src/engine/noticing";
import { progress } from "../src/engine/sweep";

const src = seedSource();

/** Plays one person's whole day: taps every bubble, takes the first choice each time. */
function play(g: Game, personId: string): Game {
  g = enterPerson(g, personId);
  while (g.active) {
    const m = currentMoment(g.active)!;
    for (const b of bubbles(src, personId, m.id)) g = tapBubble(g, src, b);
    g = chooseOption(g, m.choices[0]!.id);
  }
  return g;
}
const playAll = (g: Game, ids: string[]) => ids.reduce(play, g);

// Seed facts, read by hand: the high-risk schools are Kestrel Bay (dana, priya, callum, hale) and Harlow Grove (ines, marco, june),
// and every one of those five teachers marks after 9 pm.
const HIGH = ["dana", "priya", "callum", "hale", "ines", "marco", "june"];

describe("roam", () => {
  it("[P2-M2-04] any school can be opened first, its people in any order", () => {
    let g = newTownGame(src);
    expect(progress(g.sweep)).toBe(0);
    g = play(g, "wren"); // Red Gum's admin, before its teachers
    g = play(g, "gus");
    expect([...g.sweep.visited]).toEqual(["wren", "gus"]);
    expect(progress(g.sweep)).toBe(11); // 2 of the seed's 18 teachers and admins (12 teachers, 6 admins, counted by hand)
  });

  it("[P2-M2-04] one day at a time, and nobody twice", () => {
    let g = enterPerson(newTownGame(src), "dana");
    expect(() => enterPerson(g, "mae")).toThrow(/finish/);
    g = play(newTownGame(src), "dana");
    expect(() => enterPerson(g, "dana")).toThrow(/already/);
    expect(() => enterPerson(g, "nobody")).toThrow();
  });

  it("[P2-M2-05] Finish opens only after one finished day, and not mid-day", () => {
    const g0 = newTownGame(src);
    expect(canFinish(g0)).toBe(false);
    expect(() => submitClosingNote(g0, src, "x")).toThrow();
    expect(canFinish(enterPerson(g0, "dana"))).toBe(false);
    expect(canFinish(play(g0, "dana"))).toBe(true);
  });

  it("[P2-M2-05] no proposal exists before the closing note; after it, only people played are holders", () => {
    let g = playAll(newTownGame(src), HIGH);
    expect(g.closing).toBeUndefined();
    expect(() => decideClosing(g, "risk:high", "anything", "keep")).toThrow(/closing note first/);
    expect(() => submitClosingNote(g, src, "   ")).toThrow(/write/);
    g = submitClosingNote(g, src, "test-note high risk teachers work late");
    expect(isFinished(g)).toBe(true);
    const all = g.closing!.groups.flatMap((n) => proposalsOf(n));
    for (const p of all) for (const h of p.holders) expect(HIGH).toContain(h);
    // the planted high-risk pattern, over exactly the five teachers played
    const late = all.find((p) => p.key === "marks_after_9pm")!;
    expect([...late.holders].sort()).toEqual(["callum", "dana", "ines", "marco", "priya"]);
    expect(late.of).toBe(5);
  });

  it("[P2-M2-05] a trait with the same holders under two lenses is proposed once", () => {
    let g = playAll(newTownGame(src), HIGH);
    g = submitClosingNote(g, src, "test-note");
    const keys = g.closing!.groups.flatMap((n) => proposalsOf(n)).map((p) => `${p.role}|${p.scope}|${p.key}|${[...p.holders].sort()}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("[P2-M2-05] the digest has the closing note, pins with their time, kept proposals only, and the schools not visited", () => {
    let g = playAll(newTownGame(src), HIGH);
    g = addPin(g, "test-pin every high-risk light is on", 21 + 40 / 60);
    expect(() => addPin(g, "  ", 12)).toThrow();
    g = submitClosingNote(g, src, "test-note closing");
    const props = g.closing!.groups.flatMap((n) => proposalsOf(n).map((p) => ({ ch: n.chapter.id, p })));
    expect(props.length).toBeGreaterThanOrEqual(2);
    const [keep, drop] = props;
    g = decideClosing(g, keep!.ch, keep!.p.id, "keep");
    g = decideClosing(g, drop!.ch, drop!.p.id, "drop");
    expect(g.closing!.groups.flatMap(keptProposals).map((p) => p.id)).toEqual([keep!.p.id]);
    const d = buildDigest(src, g);
    expect(d.insights.find((i) => i.text === "test-note closing")!.source).toBe("you-noticed");
    const pin = d.insights.find((i) => i.text === "test-pin every high-risk light is on")!;
    expect(pin.chapter).toBe("Pinned at 9:40 pm");
    expect(d.insights.some((i) => i.id === keep!.p.id && i.source === "game-suggested" && i.proof)).toBe(true);
    expect(d.insights.some((i) => i.id === drop!.p.id)).toBe(false);
    expect(d.unvisited.map((u) => u.name).sort()).toEqual(["Banksia Heights High", "North Point Tutoring", "Red Gum Learning Centre", "Wattle Creek School of Distance Education"]);
    const md = toMarkdown(d);
    expect(md).toContain("## Schools not visited");
    expect(md).toContain("test-pin every high-risk light is on");
    expect(d.lens).toBe("Town");
  });

  it("[P2-M2-05] after closing, nobody else can be played and nothing else pinned", () => {
    let g = play(newTownGame(src), "dana");
    g = submitClosingNote(g, src, "test-note");
    expect(() => enterPerson(g, "priya")).toThrow(/closed/);
    expect(() => addPin(g, "late", 12)).toThrow(/closed/);
  });
});
