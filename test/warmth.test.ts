import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { arcs } from "../src/seed/term";
import { surveyWarmth, warmthOf, warmthSeries } from "../src/engine/warmth";

const src = seedSource();
const END = new Date("2027-02-01T00:00:00");

describe("[P2-M4-06] warmth is read from evidence", () => {
  it("[P2-M4-06] every person's weekly warmth follows their arc's evidence (all 18 people, 10 weeks)", () => {
    for (const [id, arc] of Object.entries(arcs)) {
      const got = warmthSeries(src, id, 10, END).map((r) => r.warmth ?? null);
      expect(got, id).toEqual(arc.warmth);
    }
  });

  it("[P2-M4-06] a week with no logins and nothing said shows no warmth ('?')", () => {
    // Wren (Red Gum admin) logs in only in weeks 3 and 7
    const r = warmthOf(src, "wren", 2, END);
    expect(r.warmth).toBeUndefined();
    expect(r.evidence).toEqual([]);
  });

  it("[P2-M4-06] every warmth comes with 1 to 3 pieces of evidence, never a bare verdict", () => {
    for (const id of Object.keys(arcs))
      for (const r of warmthSeries(src, id, 10, END))
        if (r.warmth) {
          expect(r.evidence.length, id).toBeGreaterThan(0);
          expect(r.evidence.length, id).toBeLessThanOrEqual(3);
        }
  });

  it("[P2-M4-06] words not yet said don't count: mid-week 7, Ines's Wednesday line isn't evidence on Monday", () => {
    const monday = warmthOf(src, "ines", 7, new Date("2026-12-07T09:00:00"));
    const thursday = warmthOf(src, "ines", 7, new Date("2026-12-10T09:00:00"));
    expect(monday.evidence.some((e) => e.kind === "words")).toBe(false);
    expect(thursday.evidence.some((e) => e.text.includes("Offline upload worked"))).toBe(true);
  });

  it("[P2-M4-06] survey answers: 0–4 cool, 5–6 mixed, 7–10 warm", () => {
    expect([0, 4, 5, 6, 7, 10].map(surveyWarmth)).toEqual(["cool", "cool", "mixed", "mixed", "warm", "warm"]);
  });

  it("[P2-M4-06] one task moving onto AI moves warmth one step at most, never past how they use it overall", () => {
    // Noor: quizzes go by hand → AI in week 5, but essays stay by hand: still mixed
    expect(warmthOf(src, "noor", 5, END).warmth).toBe("mixed");
  });
});

describe("[P2-M4-04] [P2-M4-06] warmth joins the risk rules", () => {
  it("[P2-M4-04] Harlow in week 4: staff gone cool after the outages push it to high", async () => {
    const { riskOf } = await import("../src/engine/school");
    const r = riskOf(src, "harlow-grove", 4, END);
    expect(r.level).toBe("high");
    expect(r.score).toBeGreaterThanOrEqual(4);
    expect(riskOf(src, "harlow-grove", 3, END).level).toBe("low");
  });
  it("[P2-M4-04] Wattle Creek, everyone warm in week 8, scores lower than a school with no readings", async () => {
    const { riskOf, RISK_RULES } = await import("../src/engine/school");
    expect(RISK_RULES.allWarm).toBeLessThan(0);
    expect(riskOf(src, "wattle-creek", 8, END).score).toBeLessThan(0);
  });
});

describe("[P2-M4-06] review fixes", () => {
  it("[P2-M4-06] Monday morning of a live week: nothing yet is not '?', last week's warmth stands", () => {
    const mon = warmthOf(src, "dana", 7, new Date("2026-12-07T09:00:00"));
    expect(mon.warmth).toBe("warm");
    expect(mon.evidence[0]!.text).toMatch(/^nothing yet this week/);
  });
  it("[P2-M4-06] after week 1, a reading carries at least 2 pieces of evidence where any exist", () => {
    let thin = 0, total = 0;
    for (const id of Object.keys(arcs))
      warmthSeries(src, id, 10, END).forEach((r, i) => { if (i > 0 && r.warmth) { total++; if (r.evidence.length < 2) thin++; } });
    expect(thin / total).toBeLessThan(0.1);
  });
});
