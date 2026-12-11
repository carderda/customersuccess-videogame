import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { bubbles } from "../src/engine/bubbles";
import { MOMENTS } from "../src/engine/moments";

const src = seedSource();
const people = src.listPeople();
const playable = people.filter((p) => p.role !== "student");
const at = (personId: string, momentId: string) => bubbles(src, personId, momentId);

/** A fact may be cited for a person when it is theirs, a student in their class, or anyone in their school. */
function citable(personId: string, factId: string): boolean {
  const me = people.find((p) => p.id === personId)!;
  const owner = people.find((p) => src.getProfile(p.id)!.facts.some((f) => f.id === factId));
  return !!owner && owner.accountId === me.accountId;
}

describe("bubble engine", () => {
  for (const p of playable) {
    for (const m of MOMENTS.filter((x) => x.role === p.role)) {
      it(`[P2-M1-04] ${p.id} @ ${m.id}: deterministic, at least one bubble, every thought cites a fact`, () => {
        const a = at(p.id, m.id);
        expect(at(p.id, m.id)).toEqual(a);
        expect(a.length).toBeGreaterThanOrEqual(1);
        expect(new Set(a.map((b) => b.id)).size).toBe(a.length);
        for (const b of a) {
          if (b.gap) {
            expect(b.kind).toBe("gap");
            expect(b.gap.question.length).toBeGreaterThan(0);
            expect(b.thought).toBeUndefined();
          } else {
            expect(b.thought!.length).toBeGreaterThan(0);
            expect(b.evidence.length).toBeGreaterThanOrEqual(1);
            for (const f of b.evidence) expect(citable(p.id, f.id)).toBe(true);
            expect(b.confidence).toBe(Math.min(...b.evidence.map((f) => f.confidence)));
          }
        }
      });
    }
  }

  it("[P2-M1-04] missing evidence gives a gap bubble: nobody knows why Dana marks at night", () => {
    const night = at("dana", "t-940-hand");
    expect(night.find((b) => b.kind === "time")!.evidence.map((f) => f.key)).toContain("marks_after_9pm");
    const gap = night.find((b) => b.gap);
    expect(gap!.gap!.question).toMatch(/Why does Dana mark at night/);
  });

  it("[P2-M1-04] no gap where the question does not apply: Kofi doesn't mark late", () => {
    expect(at("kofi", "t-940-hand").some((b) => b.gap)).toBe(false);
  });

  it("[P2-M1-04] admins: Mr Hale's usage-report view is a gap, Ruth's is a thought", () => {
    expect(at("hale", "a-1200-report").find((b) => b.ruleId === "usage-report")!.gap).toBeDefined();
    expect(at("ruth", "a-1200-report").find((b) => b.ruleId === "usage-report")!.thought).toMatch(/monthly/);
  });

  it("[P2-M1-04] student data shows up in the teacher's thoughts, citing each student fact", () => {
    const ai = at("kofi", "t-600-class").find((b) => b.ruleId === "class-ai")!;
    expect(ai.thought).toMatch(/^14 of 20/);
    expect(ai.evidence).toHaveLength(14);
    for (const f of ai.evidence) expect(f.personId.startsWith("kofi-class-")).toBe(true);
  });

  it("[P2-M1-04] students have no bubbles, and an unknown or wrong-role moment is refused", () => {
    expect(() => at("kofi-class-s01", "t-330")).toThrow();
    expect(() => at("kofi", "a-900")).toThrow();
    expect(() => at("kofi", "nope")).toThrow();
  });
});
