import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { logPlan } from "../src/engine/moves";
import { isUnderstood, leadLine, townNumbers } from "../src/engine/weekly";
import { escapeMd, weeklyDigest, weeklyMarkdown } from "../src/engine/weeklyDigest";
import { newTownGame, openSchool, tapItem } from "../src/engine/game";
import { releasedItems } from "../src/engine/term";
import { warmthOf } from "../src/engine/warmth";

const src = seedSource();
const END = new Date("2027-02-01T00:00:00");
const staff = src.listPeople().filter((p) => p.role !== "student");

describe("P2-M4-09 the week in numbers", () => {
  it("[P2-M4-09] the numbers match the week's data", () => {
    const items = staff.flatMap((p) => releasedItems(src, p.id, END).filter((i) => i.week === 4));
    const tasks = items.filter((i) => i.kind === "task");
    const n = townNumbers(src, 4, END);
    expect(n.people).toBe(staff.length);
    expect(n.onPlatform).toBe(Math.round((100 * tasks.filter((i) => i.task!.mode !== "off").length) / tasks.length));
    expect(n.tickets).toBe(items.filter((i) => i.kind === "words" && i.words!.channel === "ticket").length);
    expect(n.surveys).toBe(items.filter((i) => i.kind === "survey").length);
    expect(n.onPlatformBefore).toBe(townNumbers(src, 3, END).onPlatform);
    expect(townNumbers(src, 1, END).onPlatformBefore).toBeUndefined();
    expect(leadLine(n)).toMatch(/%/);
  });
});

describe("P2-M4-10 understood", () => {
  it("[P2-M4-10] the stamp needs all three: strips opened, off-platform bubbles tapped, a move logged; and resets for a new week", () => {
    const now = END;
    let g = newTownGame(src, 4);
    const plans = logPlan({}, "kestrel-bay", 4, { move: "wait" });
    expect(isUnderstood(src, g, plans, "kestrel-bay", now)).toBe(false);
    g = openSchool(g, src, "kestrel-bay");
    const kestrel = staff.filter((p) => p.accountId === "kestrel-bay");
    const offPeople = kestrel.filter((p) => releasedItems(src, p.id, now).some((i) => i.week === 4 && i.kind === "task" && i.task!.mode === "off"));
    const bubbles = offPeople.flatMap((p) => releasedItems(src, p.id, now).filter((i) => i.week === 4 && (i.kind === "words" || i.kind === "survey")).map((i) => [p.id, i.id] as const));
    expect(bubbles.length).toBeGreaterThan(0);
    expect(isUnderstood(src, g, plans, "kestrel-bay", now)).toBe(false);
    for (const [pid, iid] of bubbles) g = tapItem(g, src, pid, iid, now);
    expect(isUnderstood(src, g, {}, "kestrel-bay", now)).toBe(false);
    expect(isUnderstood(src, g, plans, "kestrel-bay", now)).toBe(true);
    expect(isUnderstood(src, newTownGame(src, 5), plans, "kestrel-bay", now)).toBe(false);
  });
});

describe("P2-M4-11 weekly digest", () => {
  const plans = logPlan(logPlan({}, "kestrel-bay", 3, { move: "check-in", targetId: "dana", bets: { dana: "warm", priya: "cool" } }), "kestrel-bay", 4, { move: "training", text: "rubric session" });
  it("[P2-M4-11] a scripted week produces all four sections", () => {
    const d = weeklyDigest(src, 4, plans, {}, "Essays are the story.", END);
    expect(d.since.map((s) => s.name)).toEqual(["Dana Whitlow", "Priya Anand"]);
    expect(d.since[0]!.actual).toBe(warmthOf(src, "dana", 4, END).warmth);
    expect(d.off.length).toBeGreaterThan(0);
    expect(d.off.find((s) => s.accountId === "kestrel-bay")!.tasks.find((t) => t.type === "essays")!.blocker).toBeTruthy();
    expect(d.patterns.length).toBeGreaterThanOrEqual(1);
    for (const p of d.patterns) expect(p.holds / p.of).toBeGreaterThanOrEqual(0.6);
    expect(d.moves.find((m) => m.accountId === "kestrel-bay")!.text).toMatch(/Offer a training/);
    const md = weeklyMarkdown(d, "all", new Date("2026-12-12T10:00:00"));
    for (const h of ["## 1 · Since last week", "## 2 · Still off the platform", "## 3 · Patterns", "## 4 · Next moves"]) expect(md).toContain(h);
  });
  it("[P2-M4-11] patterns unlock only after your read is written", () => {
    expect(weeklyDigest(src, 4, plans, {}, undefined, END).patterns).toEqual([]);
    expect(weeklyDigest(src, 4, plans, {}, "   ", END).patterns).toEqual([]);
  });
  it("[P2-M4-11] every pattern line shows a counter-example count and a base rate", () => {
    const md = weeklyMarkdown(weeklyDigest(src, 10, {}, {}, "read", END));
    const lines = md.split("## 3 · Patterns")[1]!.split("\n## ")[0]!.split("\n").filter((l) => l.startsWith("- "));
    expect(lines.length).toBeGreaterThanOrEqual(3);
    for (const l of lines) expect(l).toMatch(/\d+ counter-examples?.*base rate \d+ of \d+ elsewhere/);
  });
  it("[P2-M4-11] gaps are grouped by question, one line each listing the people", () => {
    const d = weeklyDigest(src, 4, {}, {}, "r", END);
    const qs = d.gaps.map((g) => g.question);
    expect(new Set(qs).size).toBe(qs.length);
    expect(d.gaps.find((g) => g.question.startsWith("Who signs"))!.who).toEqual(expect.arrayContaining(["North Point Tutoring", "Red Gum Learning Center"]));
    expect(d.gaps.flatMap((g) => g.who).some((w) => /^Student/.test(w))).toBe(false);
  });
  it("[P2-M4-11] the export carries the week and date", () => {
    const md = weeklyMarkdown(weeklyDigest(src, 4, {}, {}, "r", END), "all", new Date("2026-12-12T10:00:00"));
    expect(md.split("\n")[0]).toBe("# Weekly digest · Week 4 · Nov 16–20, 2026");
    expect(md).toContain("Exported Sat, Dec 12, 2026");
  });
  it("[P2-M4-11] a read containing '## heading' stays inside its section", () => {
    const md = weeklyMarkdown(weeklyDigest(src, 4, {}, {}, "first line\n## heading\n# also\n- list", END));
    const heads = md.split("\n").filter((l) => /^#{1,6} /.test(l));
    expect(heads.some((h) => h.includes("heading") || h.includes("also"))).toBe(false);
    expect(escapeMd("## x")).toBe("\\## x");
  });
  it("[P2-M4-11] code fences, raw HTML and inline links in player text can't break the export", () => {
    const md = weeklyMarkdown(weeklyDigest(src, 4, logPlan({}, "kestrel-bay", 4, { text: "[x](y) *bold* <details>" }), {}, "```\n~~~\nread", END));
    expect(md.split("\n").some((l) => /^(```|~~~)/.test(l))).toBe(false);
    expect(md).not.toMatch(/(^|[^\\])\[x\]\(y\)/);
    expect(md).not.toMatch(/(^|[^\\])<details>/);
  });
  it("[P2-M4-11] one reader's copy holds only the sections stamped for them", () => {
    const md = weeklyMarkdown(weeklyDigest(src, 4, plans, {}, "r", END), "product");
    expect(md).toContain("## 2 · Still off the platform");
    expect(md).not.toContain("## 1 · Since last week");
    expect(md).not.toContain("## 4 · Next moves");
  });
});
