import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { LENSES, chapters, currentChapter, isChapterComplete, isSweepComplete, progress, startSweep, visit } from "../src/engine/sweep";

const src = seedSource();
const playable = src.listPeople().filter((p) => p.role !== "student");

describe("lens and chapters", () => {
  for (const lens of LENSES) {
    it(`[P2-M1-03] lens "${lens}" groups every school into exactly one chapter`, () => {
      const ch = chapters(src, lens);
      expect(ch.length).toBeGreaterThanOrEqual(2);
      const ids = ch.flatMap((c) => c.accountIds);
      expect(ids.sort()).toEqual(src.listAccounts().map((a) => a.id).sort());
      for (const c of ch) for (const id of c.accountIds) expect(src.listAccounts().find((a) => a.id === id)!.attributes[lens]).toBe(c.group);
    });

    it(`[P2-M1-03] lens "${lens}" chapters hold only teachers and admins, every one of them once`, () => {
      const ids = chapters(src, lens).flatMap((c) => c.personIds);
      expect(ids.sort()).toEqual(playable.map((p) => p.id).sort());
    });
  }

  it("[P2-M1-03] risk chapters come high, medium, low", () => {
    expect(chapters(src, "risk").map((c) => c.group)).toEqual(["high", "medium", "low"]);
  });

  it("[P2-M1-03] a new sweep is at 0% on the first chapter", () => {
    const s = startSweep(src, "risk");
    expect(progress(s)).toBe(0);
    expect(currentChapter(s)?.group).toBe("high");
  });

  it("[P2-M1-03] visiting a person moves progress; visiting twice does not", () => {
    const s0 = startSweep(src, "risk");
    const first = currentChapter(s0)!.personIds[0]!;
    const s1 = visit(s0, first);
    expect(progress(s1)).toBe(Math.round((100 * 1) / playable.length));
    expect(progress(visit(s1, first))).toBe(progress(s1));
    expect(progress(s0)).toBe(0); // immutable
  });

  it("[P2-M1-03] guided order: a person outside the current chapter cannot be visited", () => {
    const s = startSweep(src, "risk");
    const later = chapters(src, "risk")[2]!.personIds[0]!;
    expect(() => visit(s, later)).toThrow(/current chapter/);
    expect(() => visit(s, "nobody")).toThrow();
  });

  it("[P2-M1-03] the sweep is complete only when every chapter is complete", () => {
    let s = startSweep(src, "location");
    const all = s.chapters;
    for (const [i, c] of all.entries()) {
      expect(isSweepComplete(s)).toBe(false);
      for (const id of c.personIds) s = visit(s, id);
      expect(isChapterComplete(s, c.id)).toBe(true);
      if (i < all.length - 1) expect(currentChapter(s)?.id).toBe(all[i + 1]!.id);
    }
    expect(isSweepComplete(s)).toBe(true);
    expect(progress(s)).toBe(100);
    expect(currentChapter(s)).toBeUndefined();
  });
});
