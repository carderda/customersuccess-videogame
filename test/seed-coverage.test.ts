import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { plantedPatterns } from "../src/seed/patterns";
import { holdingTraits, patternKey } from "./helpers/sharedTraits";

const LENSES = ["risk", "location", "institutionType"] as const;
const src = seedSource();
const people = src.listPeople();
const playable = people.filter((p) => p.role !== "student");
const has = (id: string, key: string) => src.getProfile(id)!.facts.some((f) => f.key === key);

describe("seed coverage", () => {
  it("[P2-M1-02] has about 6 schools and about 17 playable teachers and admins", () => {
    expect(src.listAccounts().length).toBeGreaterThanOrEqual(5);
    expect(src.listAccounts().length).toBeLessThanOrEqual(8);
    expect(playable.length).toBeGreaterThanOrEqual(15);
    expect(playable.length).toBeLessThanOrEqual(20);
  });

  it("[P2-M1-02] every school has an admin and at least one teacher", () => {
    for (const a of src.listAccounts()) {
      expect(people.some((p) => p.accountId === a.id && p.role === "admin")).toBe(true);
      expect(people.some((p) => p.accountId === a.id && p.role === "teacher")).toBe(true);
    }
  });

  it("[P2-M1-02] every teacher has exactly one class of 15 to 20 students", () => {
    for (const t of people.filter((p) => p.role === "teacher")) {
      const mine = src.listClasses().filter((c) => c.teacherId === t.id);
      expect(mine.length).toBe(1);
      const size = people.filter((p) => p.classId === mine[0]!.id).length;
      expect(size).toBeGreaterThanOrEqual(15);
      expect(size).toBeLessThanOrEqual(20);
    }
  });

  it("[P2-M1-02] students are anonymous", () => {
    for (const s of people.filter((p) => p.role === "student")) expect(s.name).toMatch(/^Student \d+$/);
  });

  for (const lens of LENSES) {
    it(`[P2-M1-02] lens "${lens}" yields at least 2 chapters and at least one planted pattern`, () => {
      expect(new Set(src.listAccounts().map((a) => a.attributes[lens])).size).toBeGreaterThanOrEqual(2);
      expect(plantedPatterns.filter((p) => p.lens === lens).length).toBeGreaterThanOrEqual(1);
    });
  }

  it("[P2-M1-02] every lens grouping (chapter) has at least one planted shared trait", () => {
    for (const lens of LENSES) for (const group of new Set(src.listAccounts().map((a) => a.attributes[lens])))
      expect(plantedPatterns.some((p) => p.lens === lens && p.group === group), `${lens}:${group}`).toBe(true);
  });

  it("[P2-M1-02] the shared traits in the data are exactly the planted patterns (no accidental ones)", () => {
    expect(holdingTraits(src).map(patternKey).sort()).toEqual(plantedPatterns.map(patternKey).sort());
  });

  it("[P2-M1-02] some facts are deliberately missing (gaps exist)", () => {
    const teachers = people.filter((p) => p.role === "teacher");
    const admins = people.filter((p) => p.role === "admin");
    const students = people.filter((p) => p.role === "student");
    expect(teachers.filter((t) => !has(t.id, "why_marks_late")).length).toBeGreaterThanOrEqual(3);
    expect(admins.filter((a) => !has(a.id, "sees_usage_reports")).length).toBeGreaterThanOrEqual(2);
    expect(students.filter((s) => !has(s.id, "homework_time")).length).toBeGreaterThanOrEqual(10);
  });
});
