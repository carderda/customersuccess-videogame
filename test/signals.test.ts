import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { bubbles } from "../src/engine/bubbles";
import { currentMoment } from "../src/engine/day";
import { chooseOption, enterPerson, newTownGame, tapBubble, type Game } from "../src/engine/game";
import { contactOf, FOUND_ORDER, foundAt, renewalOf } from "../src/engine/signals";

const src = seedSource();

/** Plays one person's day, tapping only the bubbles `tap` picks, first choice each time. */
function play(g: Game, personId: string, tap: (kind: string) => boolean): { g: Game; tapped: Set<string> } {
  const tapped = new Set<string>();
  g = enterPerson(g, personId);
  while (g.active) {
    const m = currentMoment(g.active)!;
    for (const b of bubbles(src, personId, m.id)) if (tap(b.kind)) { g = tapBubble(g, src, b); tapped.add(b.kind); }
    g = chooseOption(g, m.choices[0]!.id);
  }
  return { g, tapped };
}

describe("map signals", () => {
  it("[P2-M3-01] each school's renewal comes from the source; 10 weeks or fewer is soon; a missing date is a gap", () => {
    // read by hand from the seed's accounts
    const want: Record<string, string> = {
      "kestrel-bay": "6 soon", "harlow-grove": "10 soon", "banksia-heights": "20", "wattle-creek": "16", "north-point": "30", "red-gum": "unknown",
    };
    for (const a of src.listAccounts()) {
      const r = renewalOf(src, a, 7);
      expect(r.weeks === undefined ? "unknown" : `${r.weeks}${r.soon ? " soon" : ""}`, a.id).toBe(want[a.id]);
    }
    expect(renewalOf(src, src.listAccounts().find((a) => a.id === "red-gum")!, 7).label).toBe("RENEWAL DATE ?");
    expect(renewalOf(src, src.listAccounts().find((a) => a.id === "kestrel-bay")!, 7).label).toBe("RENEWS IN 6 WK");
  });

  it("[P2-M3-02] mailboxes and speech tabs come only from events on file", () => {
    const people = src.listPeople().filter((p) => p.role !== "student");
    const tickets = people.filter((p) => contactOf(src, p.id).ticket).map((p) => p.id).sort();
    const talks = people.filter((p) => contactOf(src, p.id).talk).map((p) => p.id).sort();
    // read by hand from the seed's events
    expect(tickets).toEqual(["ines", "priya"]);
    expect(talks).toEqual(["hale", "hamish", "ruth"]);
    expect(contactOf(src, "ines").lines).toEqual(["support ticket · Nov 20: upload failed on home internet"]);
    expect(contactOf(src, "ruth").lines).toEqual(["email · Nov 15: parents asking about AI use"]);
    expect(contactOf(src, "hale").lines).toEqual(["renewal call · Nov 12: asked about next year's budget"]);
    expect(contactOf(src, "dana")).toEqual({ lines: [] }); // a login is not a contact mark
  });

  it("[P2-M3-03] nothing is found before a person is played", () => {
    const g = newTownGame(src);
    for (const p of src.listPeople().filter((x) => x.role !== "student")) expect(foundAt(src, g, p.id), p.id).toEqual([]);
  });

  it("[P2-M3-03] after playing, exactly the kinds popped show, at most three, in order", () => {
    const only = play(newTownGame(src), "dana", (k) => k === "time");
    expect(only.tapped.has("time")).toBe(true);
    expect(foundAt(src, only.g, "dana")).toEqual(["time"]);

    const all = play(newTownGame(src), "dana", () => true);
    const f = foundAt(src, all.g, "dana");
    expect(f.length).toBeGreaterThan(0);
    expect(f.length).toBeLessThanOrEqual(3);
    for (const k of f) expect(all.tapped.has(k), k).toBe(true);
    expect([...f].sort((a, b) => FOUND_ORDER.indexOf(a) - FOUND_ORDER.indexOf(b))).toEqual(f);
    // the first three popped kinds in the fixed order, nothing skipped
    expect(f).toEqual(FOUND_ORDER.filter((k) => all.tapped.has(k)).slice(0, 3));
  });

  it("[P2-M3-03] a person played without popping anything shows nothing", () => {
    const { g } = play(newTownGame(src), "hale", () => false);
    expect(foundAt(src, g, "hale")).toEqual([]);
  });

  it("[P2-M3-03] the fixed order is worry, time, gap, AI, trust, pride", () => {
    expect(FOUND_ORDER).toEqual(["worry", "time", "gap", "ai", "trust", "pride"]);
  });
});
