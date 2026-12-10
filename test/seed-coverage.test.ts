import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { plantedPatterns } from "../src/seed/patterns";
import type { Account } from "../src/domain/types";

const LENSES = ["risk", "location", "institutionType"] as const;
const src = seedSource();
const groupOf = (a: Account, lens: (typeof LENSES)[number]) => a.attributes[lens];

describe("seed coverage", () => {
  it("[P2-M1-02] has about 6 schools and about 20 people across all three roles", () => {
    expect(src.listAccounts().length).toBeGreaterThanOrEqual(5);
    expect(src.listAccounts().length).toBeLessThanOrEqual(8);
    expect(src.listPeople().length).toBeGreaterThanOrEqual(18);
    expect(src.listPeople().length).toBeLessThanOrEqual(24);
    expect(new Set(src.listPeople().map((p) => p.role))).toEqual(new Set(["teacher", "student", "admin"]));
  });

  for (const lens of LENSES) {
    it(`[P2-M1-02] lens "${lens}" yields at least 2 chapters`, () => {
      expect(new Set(src.listAccounts().map((a) => groupOf(a, lens))).size).toBeGreaterThanOrEqual(2);
    });

    it(`[P2-M1-02] lens "${lens}" has at least one planted pattern that is really in the data`, () => {
      const mine = plantedPatterns.filter((p) => p.lens === lens);
      expect(mine.length).toBeGreaterThanOrEqual(1);
      for (const p of mine) {
        const ids = new Set(src.listAccounts().filter((a) => groupOf(a, lens) === p.group).map((a) => a.id));
        const sameRole = src.listPeople().filter((x) => ids.has(x.accountId) && x.role === p.role);
        const holders = sameRole.filter((x) => src.getProfile(x.id)!.facts.some((f) => f.key === p.key && f.value === p.value));
        expect(holders.length).toBeGreaterThanOrEqual(2);
        expect(holders.length / sameRole.length).toBeGreaterThanOrEqual(0.6);
      }
    });
  }

  it("[P2-M1-02] some facts are deliberately missing (gaps exist)", () => {
    const missing = src.listPeople().filter((p) => {
      const keys = new Set(src.getProfile(p.id)!.facts.map((f) => f.key));
      return p.role === "teacher" ? !keys.has("why_marks_late") || !keys.has("class_size") : p.role === "admin" ? !keys.has("sees_usage_reports") : !keys.has("homework_time");
    });
    expect(missing.length).toBeGreaterThanOrEqual(3);
  });
});
