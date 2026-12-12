import { describe, expect, it } from "vitest";
import type { Source } from "../src/domain/source";
import type { Account, Person } from "../src/domain/types";
import { seedSource } from "../src/seed/seedSource";
import { along, highwayY, placeTown, ZONES, type Pt } from "../src/ui/townLayout";
import { roadsSvg } from "../src/ui/mapArt";

const src = seedSource();

/** The seed plus two schools nobody hand-placed, to prove any school finds a spot in its own area. */
function withNewSchools(base: Source): Source {
  const extra: Account[] = [
    { id: "new-remote", name: "Saltbush Outpost School", attributes: { risk: "low", location: "remote", institutionType: "distance-ed" } },
    { id: "new-regional", name: "Riverbend Grammar", attributes: { risk: "medium", location: "regional", institutionType: "traditional" } },
  ];
  const people: Person[] = [
    { id: "nr-1", name: "Ada Teach", role: "teacher", accountId: "new-remote" },
    { id: "nr-2", name: "Bo Admin", role: "admin", accountId: "new-remote" },
    { id: "ng-1", name: "Cy Teach", role: "teacher", accountId: "new-regional" },
    { id: "ng-2", name: "Di Teach", role: "teacher", accountId: "new-regional" },
    { id: "ng-3", name: "Ed Admin", role: "admin", accountId: "new-regional" },
  ];
  return {
    listAccounts: () => [...base.listAccounts(), ...extra],
    listPeople: () => [...base.listPeople(), ...people],
    listClasses: () => base.listClasses(),
    getProfile: (id) => base.getProfile(id) ?? (people.find((p) => p.id === id) ? { person: people.find((p) => p.id === id)!, facts: [] } : undefined),
    listEvents: (id) => base.listEvents(id),
    getTerm: () => base.getTerm(),
    listWeekItems: (id) => base.listWeekItems(id),
  };
}

function checkTown(s: Source) {
  const town = placeTown(s);
  const locOf = (accountId: string) => s.listAccounts().find((a) => a.id === accountId)!.attributes.location;
  const staff = s.listPeople().filter((p) => p.role !== "student");
  // every school and every teacher and admin is placed inside its own location's area
  expect(town.schools.map((x) => x.id).sort()).toEqual(s.listAccounts().map((a) => a.id).sort());
  for (const x of town.schools) expect(x.x >= ZONES[x.loc].x0 && x.x <= ZONES[x.loc].x1, `${x.id} in ${x.loc}`).toBe(true);
  expect(town.homes.map((h) => h.personId).sort()).toEqual(staff.map((p) => p.id).sort());
  for (const h of town.homes) {
    const z = ZONES[locOf(h.accountId)];
    expect(h.x >= z.x0 && h.x <= z.x1, `${h.personId}'s home in its area`).toBe(true);
  }
  // no two homes overlap (a house with its name label is about 48 × 45)
  for (const a of town.homes) for (const b of town.homes) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.personId} vs ${b.personId}`).toBeGreaterThanOrEqual(50);
  // every home has a road that starts at the home and ends at its school's gate, square-cornered
  for (const h of town.homes) {
    const school = town.schools.find((x) => x.id === h.accountId)!;
    expect(h.route[0]).toEqual([h.x, h.y]);
    expect(h.route[h.route.length - 1]).toEqual(school.gate);
    for (let i = 1; i < h.route.length; i++) {
      const [a, b] = [h.route[i - 1]!, h.route[i]!];
      expect(a[0] === b[0] || a[1] === b[1], `${h.personId}'s road turns square`).toBe(true);
    }
  }
  return town;
}

/** Does a straight road piece pass over the highway? Checked along its length. */
const crossesHighway = (a: Pt, b: Pt) => {
  const s0 = Math.sign(a[1] - highwayY(a[0]));
  for (let k = 0; k <= 20; k++) {
    const x = a[0] + ((b[0] - a[0]) * k) / 20, y = a[1] + ((b[1] - a[1]) * k) / 20;
    if (Math.sign(y - highwayY(x)) !== s0) return true;
  }
  return false;
};

describe("town map", () => {
  it("[P2-M2-01] every seed school and staff home sits in its own area, apart, with a road to its school", () => {
    checkTown(src);
  });

  it("[P2-M2-01] outside the city, no road to a school crosses the highway", () => {
    const town = placeTown(src);
    for (const h of town.homes.filter((x) => town.schools.find((s) => s.id === x.accountId)!.loc !== "metro")) {
      for (let i = 1; i < h.route.length; i++) expect(crossesHighway(h.route[i - 1]!, h.route[i]!), h.personId).toBe(false);
    }
  });

  it("[P2-M2-01] every regional and remote school has a road to the highway; remote ones are dirt", () => {
    const town = placeTown(src);
    const out = town.schools.filter((s) => s.loc !== "metro").map((s) => s.id).sort();
    expect(town.access.map((a) => a.accountId).sort()).toEqual(out);
    for (const a of town.access) {
      const end = a.path[a.path.length - 1]!;
      expect(Math.abs(end[1] - highwayY(end[0]))).toBeLessThan(1);
      expect(a.dirt).toBe(town.schools.find((s) => s.id === a.accountId)!.loc === "remote");
    }
  });

  it("[P2-M2-01] a school nobody hand-placed still gets a spot, with its homes, in its own area", () => {
    const town = checkTown(withNewSchools(src));
    expect(town.schools.find((s) => s.id === "new-remote")!.loc).toBe("remote");
    expect(town.homes.filter((h) => h.accountId === "new-regional")).toHaveLength(3);
  });

  it("[P2-M2-01] a traveller's position runs along the road from home to the gate", () => {
    const r: Pt[] = [[0, 0], [0, 100], [50, 100]];
    expect(along(r, 0)).toEqual([0, 0]);
    expect(along(r, 1)).toEqual([50, 100]);
    expect(along(r, 100 / 150)).toEqual([0, 100]);
    expect(along(r, 0.5)[1]).toBeCloseTo(75, 5);
  });
});

// Review round 1: stricter checks, with boxes measured off what MapScreen draws
// (a house spans 24 px either side, from its roof 21 px above to its name label 30 px below;
//  a school spans 54 px either side, from its fire or tag 57 px above to its sign 82 px below).
const houseBox = (h: { x: number; y: number }) => ({ x0: h.x - 24, x1: h.x + 24, y0: h.y - 21, y1: h.y + 30 });
const schoolBoxOf = (s: { x: number; y: number }) => ({ x0: s.x - 54, x1: s.x + 54, y0: s.y - 57, y1: s.y + 82 });
const hit = (a: ReturnType<typeof houseBox>, b: ReturnType<typeof houseBox>) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

function noOverlaps(s: Source) {
  const town = placeTown(s);
  for (const a of town.homes) {
    for (const b of town.homes) if (a !== b) expect(hit(houseBox(a), houseBox(b)), `${a.personId} vs ${b.personId}`).toBe(false);
    for (const x of town.schools) expect(hit(houseBox(a), schoolBoxOf(x)), `${a.personId}'s home vs ${x.id}`).toBe(false);
  }
  for (const a of town.schools) for (const b of town.schools) if (a !== b) expect(hit(schoolBoxOf(a), schoolBoxOf(b)), `${a.id} vs ${b.id}`).toBe(false);
  return town;
}

/** The seed plus n remote schools of 4 staff each: more than the red-dirt area has room for. */
function crowdedRemote(base: Source, n: number): Source {
  const extra: Account[] = Array.from({ length: n }, (_, i) => ({ id: `crowd-${i}`, name: `Crowd School ${i}`, attributes: { risk: "low", location: "remote", institutionType: "distance-ed" } }));
  const people: Person[] = extra.flatMap((a, i) => [0, 1, 2, 3].map((k) => ({ id: `crowd-${i}-${k}`, name: `P${k} Crowd${i}`, role: k === 3 ? "admin" : "teacher", accountId: a.id }) as Person));
  return {
    listAccounts: () => [...base.listAccounts(), ...extra],
    listPeople: () => [...base.listPeople(), ...people],
    listClasses: () => base.listClasses(),
    getProfile: (id) => base.getProfile(id) ?? (people.find((p) => p.id === id) ? { person: people.find((p) => p.id === id)!, facts: [] } : undefined),
    listEvents: (id) => base.listEvents(id),
    getTerm: () => base.getTerm(),
    listWeekItems: (id) => base.listWeekItems(id),
  };
}

describe("town map: review round 1", () => {
  it("[P2-M2-01] no house, label or school sign overlaps another, in the seed and with auto-placed schools", () => {
    noOverlaps(src);
    noOverlaps(withNewSchools(src));
  });

  it("[P2-M2-01] auto-placed schools outside the city get roads that don't cross the highway", () => {
    const s = withNewSchools(src);
    const town = placeTown(s);
    for (const h of town.homes.filter((x) => x.accountId.startsWith("new-"))) {
      for (let i = 1; i < h.route.length; i++) expect(crossesHighway(h.route[i - 1]!, h.route[i]!), h.personId).toBe(false);
    }
  });

  it("[P2-M2-01] a crowded area never crashes the map: every school and person is still placed in their own area", () => {
    const s = crowdedRemote(src, 8);
    const town = placeTown(s);
    expect(town.schools.filter((x) => x.id.startsWith("crowd-"))).toHaveLength(8);
    expect(town.homes.filter((h) => h.accountId.startsWith("crowd-"))).toHaveLength(32);
    for (const x of town.schools.filter((q) => q.id.startsWith("crowd-"))) expect(x.x >= 865 && x.x <= 1165, x.id).toBe(true);
  });

  it("[P2-M2-01] remote homes' roads are dirt; every other home road is sealed", () => {
    const town = placeTown(src);
    const svg = roadsSvg(town);
    const line = (r: readonly Pt[]) => `points="${r.map(([x, y]) => `${x},${y}`).join(" ")}" stroke="`;
    for (const h of town.homes) {
      const remote = ["wattle-creek"].includes(h.accountId);
      const at = svg.indexOf(line(h.route));
      expect(at, h.personId).toBeGreaterThan(-1);
      expect(svg.slice(at + line(h.route).length, at + line(h.route).length + 7), h.personId).toBe(remote ? "#c98b4f" : "#6c6d70");
    }
  });
});
