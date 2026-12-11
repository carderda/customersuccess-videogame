import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { bubbles } from "../src/engine/bubbles";
import { choose, currentMoment, isDayOver, startDay } from "../src/engine/day";
import { momentById } from "../src/engine/moments";

const src = seedSource();
const playable = src.listPeople().filter((p) => p.role !== "student");
const ruleSet = (personId: string, momentId: string) => bubbles(src, personId, momentId).map((b) => `${b.ruleId}|${b.thought ?? b.gap?.question}`).sort();

describe("day moments", () => {
  for (const p of playable) {
    it(`[P2-M1-05] ${p.id}: different choices lead to different bubble sets`, () => {
      let day = startDay(p.id, p.role as "teacher" | "admin");
      while (!isDayOver(day)) {
        const m = currentMoment(day)!;
        if (m.choices.length > 1) {
          const sets = m.choices.map((c) => ruleSet(p.id, c.next!));
          expect(new Set(sets.map((s) => s.join(";"))).size).toBe(m.choices.length);
        }
        day = choose(day, m.choices[0]!.id);
      }
    });
  }

  it("[P2-M1-05] every path through a day is finite and ends, one moment per time slot", () => {
    for (const role of ["teacher", "admin"] as const) {
      const walk = (day: ReturnType<typeof startDay>, depth: number): number => {
        expect(depth).toBeLessThanOrEqual(3);
        if (isDayOver(day)) {
          expect(day.path.map((id) => momentById(id)!.slot)).toEqual([0, 1, 2]);
          return 1;
        }
        return currentMoment(day)!.choices.reduce((n, c) => n + walk(choose(day, c.id), depth + 1), 0);
      };
      expect(walk(startDay("x", role), 0)).toBe(4);
    }
  });

  it("[P2-M1-05] a choice moves the person to the next moment and records it", () => {
    const d0 = startDay("dana", "teacher");
    expect(currentMoment(d0)!.id).toBe("t-330");
    const d1 = choose(d0, "look");
    expect(currentMoment(d1)!.id).toBe("t-600-class");
    expect(d1.choices).toEqual(["look"]);
    expect(currentMoment(d0)!.id).toBe("t-330"); // immutable
  });

  it("[P2-M1-05] unknown choices and choices after the day ends are refused", () => {
    expect(() => choose(startDay("dana", "teacher"), "nope")).toThrow();
    let d = startDay("hale", "admin");
    for (const c of ["report", "budget", "end"]) d = choose(d, c);
    expect(isDayOver(d)).toBe(true);
    expect(() => choose(d, "end")).toThrow();
  });
});
