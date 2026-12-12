import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { arcs, termPatterns } from "../src/seed/term";
import { currentWeek, releasedItems, weekOf } from "../src/engine/term";

const src = seedSource();
const playable = src.listPeople().filter((p) => p.role !== "student");
const at = (d: string) => new Date(`${d}T12:00:00`);

describe("[P2-M4-01] simulated term", () => {
  it("[P2-M4-01] is Q2 of semester 1 on the US calendar: 10 school weeks from Mon 26 Oct", () => {
    const t = src.getTerm();
    expect(t.schoolYearStart).toBe("2026-08-31");
    expect(t.weeks.map((w) => w.start)).toEqual([
      "2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23",
      "2026-11-30", "2026-12-07", "2026-12-14", "2027-01-04", "2027-01-11",
    ]);
    expect(t.weeks[4]!.schoolDays).toBe(2); // Thanksgiving week
  });

  it("[P2-M4-01] the same date always gives the same week", () => {
    expect(weekOf(src, at("2026-12-12"))).toBe(7);
    expect(weekOf(src, at("2026-12-12"))).toBe(7);
    expect(weekOf(src, at("2026-10-25"))).toBe(0);
    expect(weekOf(src, at("2026-10-26"))).toBe(1);
    expect(weekOf(src, at("2026-12-28"))).toBe(8); // winter break releases nothing new
    expect(weekOf(src, at("2027-01-04"))).toBe(9);
    expect(weekOf(src, at("2027-03-01"))).toBe(10);
    expect(currentWeek(src, at("2026-12-12"))).toBe(7);
  });

  it("[P2-M4-01] the same date always gives the same data", () => {
    const a = JSON.stringify(releasedItems(seedSource(), "dana", at("2026-12-12")));
    const b = JSON.stringify(releasedItems(seedSource(), "dana", at("2026-12-12")));
    expect(a).toBe(b);
  });

  it("[P2-M4-01] every playable person has a record for every released week", () => {
    const now = at("2026-12-12");
    for (const p of playable) {
      const items = releasedItems(src, p.id, now);
      for (let w = 1; w <= 7; w++) expect(items.some((i) => i.week === w), `${p.id} week ${w}`).toBe(true);
    }
  });

  it("[P2-M4-01] data dated after now is never released", () => {
    const now = new Date("2026-12-09T20:00:00"); // Wednesday evening of week 7
    for (const p of playable) {
      const items = releasedItems(src, p.id, now);
      for (const i of items) expect(new Date(i.at).getTime()).toBeLessThanOrEqual(now.getTime());
      expect(items.some((i) => i.week === 8)).toBe(false);
    }
    // within the week, items release day by day
    const wed = releasedItems(src, "dana", now).filter((i) => i.week === 7).length;
    const sun = releasedItems(src, "dana", at("2026-12-13")).filter((i) => i.week === 7).length;
    expect(sun).toBeGreaterThan(wed);
  });

  it("[P2-M4-01] a quiet week is data too, and never contradicts the tasks", () => {
    const all = playable.flatMap((p) => src.listWeekItems(p.id));
    expect(all.some((i) => i.kind === "quiet" && i.quiet === "no-logins")).toBe(true);
    expect(all.some((i) => i.kind === "quiet" && i.quiet === "same-as-last")).toBe(true);
    for (const q of all.filter((i) => i.kind === "quiet" && i.quiet === "no-logins")) {
      const onPlatform = all.filter((i) => i.personId === q.personId && i.week === q.week && i.kind === "task" && i.task!.mode !== "off");
      expect(onPlatform, `${q.personId} week ${q.week}`).toEqual([]);
    }
  });

  it("[P2-M4-01] each task is on the platform with AI, by hand, or off the platform", () => {
    const tasks = playable.flatMap((p) => src.listWeekItems(p.id)).filter((i) => i.kind === "task");
    expect(new Set(tasks.map((t) => t.task!.mode))).toEqual(new Set(["ai", "by-hand", "off"]));
    // teaching work for teachers, admin work for admins
    for (const t of tasks) {
      const role = playable.find((p) => p.id === t.personId)!.role;
      const adminTask = ["usage-review", "pd-planning"].includes(t.task!.type);
      expect(adminTask, `${t.personId} ${t.task!.type}`).toBe(role === "admin");
    }
  });

  it("[P2-M4-01] report cards appear only in report-card season (weeks 9–10)", () => {
    const reports = playable.flatMap((p) => src.listWeekItems(p.id)).filter((i) => i.kind === "task" && i.task!.type === "reports");
    expect(reports.length).toBeGreaterThan(0);
    for (const r of reports) expect([9, 10]).toContain(r.week);
  });

  it("[P2-M4-01] every person follows an arc with a named cause and their own words", () => {
    for (const p of playable) {
      const arc = arcs[p.id]!;
      expect(arc.warmth).toHaveLength(10);
      expect(arc.cause.length).toBeGreaterThan(10);
      expect(src.listWeekItems(p.id).some((i) => i.kind === "words" || i.kind === "survey"), p.id).toBe(true);
    }
  });

  it("[P2-M4-01] planted patterns are noisy: most of the group, a counter-example, and a lower base rate outside", () => {
    expect(termPatterns.length).toBeGreaterThanOrEqual(3);
    for (const pat of termPatterns) {
      const inGroup = playable.filter((p) => pat.inGroup(src, p.id));
      const outside = playable.filter((p) => p.role === inGroup[0]!.role && !pat.inGroup(src, p.id));
      const holds = (id: string) => pat.holds(src.listWeekItems(id));
      const share = inGroup.filter((p) => holds(p.id)).length / inGroup.length;
      const base = outside.filter((p) => holds(p.id)).length / outside.length;
      expect(inGroup.length, pat.id).toBeGreaterThanOrEqual(3);
      expect(share, pat.id).toBeGreaterThanOrEqual(0.6);
      expect(share, pat.id).toBeLessThan(1); // at least one counter-example
      expect(outside.length, pat.id).toBeGreaterThan(0);
      expect(base, pat.id).toBeLessThan(share);
    }
  });
});
