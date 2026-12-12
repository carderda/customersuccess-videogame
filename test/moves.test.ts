import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { reactions } from "../src/seed/reactions";
import { betOn, betPhrase, defaultTarget, logPlan, MOVES, planOf, reactionTo, WARMTHS } from "../src/engine/moves";
import { warmthOf } from "../src/engine/warmth";

const src = seedSource();
const END = new Date("2027-02-01T00:00:00");

describe("P2-M4-08 moves, bets and reactions", () => {
  it("[P2-M4-08] every school has a scripted reaction for every move and every warmth", () => {
    for (const a of src.listAccounts()) for (const m of MOVES) for (const w of WARMTHS) expect(reactions[a.id]?.[m][w], `${a.id} ${m} ${w}`).toBeTruthy();
  });
  it("[P2-M4-08] a bet made in week 3 is the bet shown in week 4", () => {
    const plans = logPlan({}, "kestrel-bay", 3, { move: "check-in", targetId: "dana", bets: { dana: "warm", priya: "cool" } });
    expect(betOn(plans, "kestrel-bay", "dana", 4)).toBe("warm");
    expect(betOn(plans, "kestrel-bay", "priya", 4)).toBe("cool");
    expect(betOn(plans, "kestrel-bay", "dana", 3)).toBeUndefined();
    expect(betOn(plans, "kestrel-bay", "dana", 5)).toBeUndefined();
  });
  it("[P2-M4-08] the reaction matches the move picked and the target's warmth next week", () => {
    for (const move of MOVES) {
      const plans = logPlan({}, "kestrel-bay", 3, { move, targetId: "dana", bets: {} });
      const r = reactionTo(src, plans, "kestrel-bay", 4, END)!;
      const who = move === "escalate" ? "hale" : "dana"; // an escalation always reaches the signer
      const w = warmthOf(src, who, 4, END).warmth!;
      expect(r.personId).toBe(who);
      expect(r.text).toBe(reactions["kestrel-bay"]![move][w]);
    }
  });
  it("[P2-M4-08] a move can't be changed once logged, and needs a move or your own words", () => {
    const plans = logPlan({}, "harlow-grove", 2, { text: "  ask June what the outages cost them  " });
    expect(planOf(plans, "harlow-grove", 2)!.text).toBe("ask June what the outages cost them");
    expect(() => logPlan(plans, "harlow-grove", 2, { move: "wait" })).toThrow(/final/);
    expect(() => logPlan({}, "harlow-grove", 2, { text: "   " })).toThrow(/move/);
  });
  it("[P2-M4-08] a move in your own words alone gets no scripted reaction", () => {
    const plans = logPlan({}, "harlow-grove", 2, { text: "my own move" });
    expect(reactionTo(src, plans, "harlow-grove", 3, END)).toBeUndefined();
  });
  it("[P2-M4-08] an escalation goes to the signer unless you pick someone; other moves go to the champion", () => {
    expect(defaultTarget(src, "harlow-grove", "escalate")).toBe("june");
    expect(defaultTarget(src, "harlow-grove", "guide")).toBe("marco");
    expect(defaultTarget(src, "kestrel-bay", "check-in")).toBeTruthy();
  });
  it("[P2-M4-08] bets read against the warmth they were made from", () => {
    expect(betPhrase("mixed", "warm")).toBe("to warm up");
    expect(betPhrase("cool", "cool")).toBe("to stay cool");
    expect(betPhrase("warm", "cool")).toBe("to cool off");
  });
  it("[P2-M4-08] nothing in a plan scores or ranks the bets", () => {
    const plans = logPlan({}, "kestrel-bay", 3, { move: "wait", bets: { dana: "warm" } });
    expect(Object.keys(planOf(plans, "kestrel-bay", 3)!).sort()).toEqual(["at", "bets", "move", "targetId", "text"]);
  });
});

describe("P2-M4-08 escalations", () => {
  it("[P2-M4-08] an escalation is answered by the signer in their own voice, whoever was picked", () => {
    const plans = logPlan({}, "harlow-grove", 3, { move: "escalate", targetId: "ines", bets: {} });
    const r = reactionTo(src, plans, "harlow-grove", 4, END)!;
    expect(r.personId).toBe("june");
    expect(r.text).not.toMatch(/\bJune\b/);
  });
});
