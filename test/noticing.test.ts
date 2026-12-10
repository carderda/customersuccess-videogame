import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { plantedPatterns } from "../src/seed/patterns";
import { LENSES, chapters } from "../src/engine/sweep";
import { decide, keptProposals, proposalsOf, startNoticing, submitNote } from "../src/engine/noticing";

const src = seedSource();
const key = (p: { lens: string; group: string; role: string; scope: string; key: string; value: string }) =>
  `${p.lens}:${p.group}:${p.role}:${p.scope}:${p.key}=${p.value}`;

describe("chapter-end noticing", () => {
  it("[P2-M1-06] proposals are not visible before the player's note is submitted", () => {
    const ch = chapters(src, "risk")[0]!;
    const n = startNoticing(ch);
    expect(() => proposalsOf(n)).toThrow(/note first/);
    expect(n).not.toHaveProperty("proposals");
    expect(JSON.stringify(n)).not.toMatch(/marks_after_9pm/);
  });

  it("[P2-M1-06] an empty note is refused", () => {
    const n = startNoticing(chapters(src, "risk")[0]!);
    expect(() => submitNote(src, n, "   ")).toThrow();
  });

  it("[P2-M1-06] after the note, proposals match the planted patterns for every chapter of every lens", () => {
    for (const lens of LENSES) {
      for (const ch of chapters(src, lens)) {
        const n = submitNote(src, startNoticing(ch), "test-note");
        expect(n.note).toBe("test-note");
        const got = proposalsOf(n).map((p) => key({ lens, group: ch.group, ...p })).sort();
        const want = plantedPatterns.filter((p) => p.lens === lens && p.group === ch.group).map(key).sort();
        expect(got).toEqual(want);
      }
    }
  });

  it("[P2-M1-06] each proposal reads plainly and names who holds it", () => {
    const n = submitNote(src, startNoticing(chapters(src, "risk")[0]!), "test-note");
    const late = proposalsOf(n).find((p) => p.key === "marks_after_9pm")!;
    expect(late.label).toBe("Teachers mark after 9pm");
    expect([...late.holders].sort()).toEqual(["callum", "dana", "ines", "marco", "priya"]);
    expect(late.of).toBe(5);
  });

  it("[P2-M1-06] kept proposals are flagged game-suggested; dropped ones are left out", () => {
    let n = submitNote(src, startNoticing(chapters(src, "location")[1]!), "test-note");
    const [a, b] = proposalsOf(n);
    n = decide(n, a!.id, "keep");
    n = decide(n, b!.id, "drop");
    const kept = keptProposals(n);
    expect(kept.map((p) => p.id)).toEqual([a!.id]);
    expect(kept[0]!.source).toBe("game-suggested");
    expect(() => decide(n, "nope", "keep")).toThrow();
  });
});
