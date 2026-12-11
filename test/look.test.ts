import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { bubbles, moodOf, type Bubble } from "../src/engine/bubbles";
import { choose, currentMoment, dayMap, startDay } from "../src/engine/day";
import { chooseOption, enterPerson, newGame, schoolSignals, tapBubble } from "../src/engine/game";
import { MOMENTS } from "../src/engine/moments";

const src = seedSource();
const playable = src.listPeople().filter((p) => p.role !== "student");
const all = playable.flatMap((p) => MOMENTS.filter((m) => m.role === p.role).flatMap((m) => bubbles(src, p.id, m.id)));

describe("pictures instead of sentences", () => {
  it("[P2-M1-04] every bubble carries a picture", () => {
    for (const b of all) expect(b.picture, b.id).toBeDefined();
  });
  it("[P2-M1-04] a count picture shows the same n of N the words say", () => {
    const counts = all.filter((b) => b.picture!.kind === "count");
    expect(counts.length).toBeGreaterThan(10);
    for (const b of counts) {
      const p = b.picture as Extract<Bubble["picture"], { kind: "count" }>;
      expect(b.thought!.startsWith(`${p.n} of ${p.of} `), b.thought).toBe(true);
      expect(p.n).toBeLessThanOrEqual(p.of);
    }
  });
  it("[P2-M1-04] late-night marking shows as a calendar of nights matching the record", () => {
    const nights = all.filter((b) => b.picture!.kind === "nights");
    expect(nights.length).toBeGreaterThan(0);
    for (const b of nights) {
      const p = b.picture as Extract<Bubble["picture"], { kind: "nights" }>;
      expect(b.thought).toContain(`${p.n} of the last ${p.of} nights`);
    }
  });
  it("[P2-M1-04] a gap shows what is unknown, never a thought", () => {
    const gaps = all.filter((b) => b.kind === "gap");
    expect(gaps.length).toBeGreaterThan(0);
    for (const b of gaps) {
      expect(b.picture!.kind).toBe("unknown");
      expect((b.picture as { about: string }).about).not.toBe("gap");
    }
  });
  it("[P2-M1-04] the face shows the strongest feeling present: worried, then tired, then proud", () => {
    const k = (kind: Bubble["kind"]) => ({ kind }) as Bubble;
    expect(moodOf([])).toBeNull();
    expect(moodOf([k("pride")])).toBe("proud");
    expect(moodOf([k("pride"), k("time")])).toBe("tired");
    expect(moodOf([k("time"), k("worry"), k("pride")])).toBe("worried");
    expect(moodOf([k("ai"), k("gap")])).toBeNull();
  });
  it("[P2-M1-04] every choice has a short label (max 16 characters) and keeps its full wording", () => {
    for (const m of MOMENTS) for (const c of m.choices) {
      expect(c.short.length, c.id).toBeGreaterThan(0);
      expect(c.short.length, c.short).toBeLessThanOrEqual(16);
      expect(c.label.length).toBeGreaterThanOrEqual(c.short.length);
    }
  });
});

describe("map of the day", () => {
  const state = (map: ReturnType<typeof dayMap>, id: string) => map.nodes.find((n) => n.id === id)!.state;
  it("[P2-M1-03] an unvisited person's map has every moment unseen and no path", () => {
    const map = dayMap("teacher", undefined);
    expect(map.nodes).toHaveLength(5);
    expect(map.nodes.every((n) => n.state === "unseen")).toBe(true);
    expect(map.edges.some((e) => e.taken)).toBe(false);
  });
  it("[P2-M1-03] the map marks seen, now and unseen, and inks only the path taken", () => {
    let d = startDay("dana", "teacher");
    expect(state(dayMap("teacher", d), "t-330")).toBe("now");
    d = choose(choose(d, "look"), "hand");
    const map = dayMap("teacher", d);
    expect(state(map, "t-330")).toBe("seen");
    expect(state(map, "t-600-class")).toBe("seen");
    expect(state(map, "t-600-staff")).toBe("unseen");
    expect(state(map, "t-940-hand")).toBe("now");
    expect(map.edges.filter((e) => e.taken).map((e) => `${e.from}>${e.to}`)).toEqual(["t-330>t-600-class", "t-600-class>t-940-hand"]);
    const done = dayMap("teacher", choose(d, "end"));
    expect(done.nodes.filter((n) => n.state === "seen").map((n) => n.id)).toEqual(["t-330", "t-600-class", "t-940-hand"]);
  });
  it("[P2-M1-03] the map has one column per moment slot, for admins too", () => {
    const map = dayMap("admin", undefined);
    expect(map.nodes.map((n) => n.slot)).toEqual([0, 1, 1, 2, 2]);
  });
});

describe("renewal track signals", () => {
  it("[P2-M1-03] worries (each record once) and gaps the player found are counted against their school only", () => {
    let g = newGame(src, "risk");
    const ids = g.sweep.chapters[0]!.personIds.filter((id) => src.getProfile(id)!.person.accountId === "kestrel-bay");
    expect(schoolSignals(src, g, "kestrel-bay")).toEqual({ worries: 0, gaps: 0 });
    const worries = new Set<string>();
    const gaps = new Set<string>();
    for (const id of ids) {
      g = enterPerson(g, id);
      while (g.active) {
        const m = currentMoment(g.active)!;
        for (const b of bubbles(src, id, m.id)) {
          g = tapBubble(tapBubble(g, src, b), src, b); // a second tap must not count twice
          if (b.kind === "worry") b.evidence.forEach((f) => worries.add(f.id));
          if (b.gap) gaps.add(b.gap.id);
        }
        g = chooseOption(g, m.choices[0]!.id);
      }
    }
    expect(worries.size + gaps.size).toBeGreaterThan(0);
    expect(schoolSignals(src, g, "kestrel-bay")).toEqual({ worries: worries.size, gaps: gaps.size });
    expect(schoolSignals(src, g, "harlow-grove")).toEqual({ worries: 0, gaps: 0 });
  });
});
