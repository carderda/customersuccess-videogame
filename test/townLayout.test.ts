import { describe, expect, it } from "vitest";
import type { Source } from "../src/domain/source";
import type { Account, Person } from "../src/domain/types";
import { seedSource } from "../src/seed/seedSource";
import { along, highwayY, placeTown, ZONES, type Pt } from "../src/ui/townLayout";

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
