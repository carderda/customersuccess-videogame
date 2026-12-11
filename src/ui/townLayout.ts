// spec: P2-M2-01
// Where every school and staff home sits on the town map, and the roads between them. Pure geometry from the source.
import type { Source } from "../domain/source";
import type { Location } from "../domain/types";

export const MAP_W = 1180;
export const MAP_H = 760;
export type Pt = readonly [number, number];

/** Each location's area, left to right: metro (coast and city), regional (paddocks), remote (red dirt). */
export const ZONES: Record<Location, { readonly x0: number; readonly x1: number }> = {
  metro: { x0: 44, x1: 455 },
  regional: { x0: 485, x1: 830 },
  remote: { x0: 865, x1: 1165 },
};

/** The highway's centre line, and its height at any x (the path is drawn from the same points). */
export const HIGHWAY = "M40 380H470C540 380 560 360 640 360S760 380 840 370 960 330 1180 340";
const HWY_PTS: Pt[] = [[0, 380], [470, 380], [560, 365], [640, 360], [760, 372], [840, 370], [960, 345], [1180, 340]];
export function highwayY(x: number): number {
  for (let i = 1; i < HWY_PTS.length; i++) {
    const [x0, y0] = HWY_PTS[i - 1]!, [x1, y1] = HWY_PTS[i]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return HWY_PTS[HWY_PTS.length - 1]![1];
}

/** Hand-placed spots for the seed's schools; homes listed in staff order (teachers first, then the admin). */
const SCHOOL_AT: Record<string, Pt> = {
  "kestrel-bay": [150, 150], "banksia-heights": [385, 150], "north-point": [300, 500],
  "harlow-grove": [600, 175], "red-gum": [700, 545], "wattle-creek": [1010, 530],
};
const HOME_AT: Record<string, Pt[]> = {
  "kestrel-bay": [[95, 285], [205, 285], [275, 55], [100, 620]],
  "banksia-heights": [[335, 285], [440, 285], [450, 45]],
  "north-point": [[220, 640], [395, 640]],
  "harlow-grove": [[530, 55], [680, 55], [640, 300]],
  "red-gum": [[590, 670], [790, 670], [790, 420]],
  "wattle-creek": [[900, 690], [1125, 440], [1125, 690]],
};

export interface PlacedSchool { readonly id: string; readonly name: string; readonly loc: Location; readonly x: number; readonly y: number; readonly gate: Pt }
export interface PlacedHome { readonly personId: string; readonly accountId: string; readonly x: number; readonly y: number; readonly route: readonly Pt[] }
export interface Town {
  readonly schools: readonly PlacedSchool[];
  readonly homes: readonly PlacedHome[];
  /** roads joining regional and remote schools to the highway (metro schools sit on the city grid) */
  readonly access: readonly { readonly accountId: string; readonly path: readonly Pt[]; readonly dirt: boolean }[];
}

/** The gate is under the school's sign: every road to the school ends there. */
const gateOf = ([x, y]: Pt): Pt => [x, y + 52];
const side = (x: number, y: number) => Math.sign(y - highwayY(x));
const near = (a: Pt, b: Pt, d: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;

/** Teachers first, then admins, in source order: the order HOME_AT lists them in. */
export const staffIn = (src: Source, accountId: string) =>
  src.listPeople().filter((p) => p.accountId === accountId && p.role !== "student").sort((a, b) => (a.role === b.role ? 0 : a.role === "teacher" ? -1 : 1));

export function placeTown(src: Source): Town {
  const schools: PlacedSchool[] = [];
  const homes: PlacedHome[] = [];
  const taken: Pt[] = [];
  const free = (p: Pt, loc: Location) =>
    p[0] >= ZONES[loc].x0 + 20 && p[0] <= ZONES[loc].x1 - 20 && p[1] >= 40 && p[1] <= MAP_H - 70 && Math.abs(p[1] - highwayY(p[0])) > 70 && !taken.some((q) => near(p, q, 60));

  for (const a of src.listAccounts()) {
    const loc = a.attributes.location;
    const staff = staffIn(src, a.id);
    let at = SCHOOL_AT[a.id];
    let spots = HOME_AT[a.id];
    if (!at || !spots || spots.length < staff.length) {
      // No hand-placed spot (e.g. a new school from a real source): the first free lattice point in its area with room for its staff.
      at = undefined;
      spots = undefined;
      const z = ZONES[loc];
      const offsets: Pt[] = [[-55, 130], [55, 130], [-55, -115], [55, -115], [-110, 60], [110, 60], [0, 185], [0, -160]];
      for (let y = 140; y <= 600 && !at; y += 115) for (let x = z.x0 + 60; x <= z.x1 - 60 && !at; x += 70) {
        const p: Pt = [x, y];
        if (!free(p, loc) || schools.some((s) => near(p, [s.x, s.y], 150))) continue;
        const fit: Pt[] = [];
        for (const [dx, dy] of offsets) {
          const h: Pt = [x + dx, y + dy];
          if (fit.length < staff.length && free(h, loc) && side(h[0], h[1]) === side(x, y) && !fit.some((q) => near(h, q, 60))) fit.push(h);
        }
        if (fit.length >= staff.length) { at = p; spots = fit; }
      }
      if (!at || !spots) throw new Error(`no room left on the map for ${a.name}`);
    }
    const gate = gateOf(at);
    schools.push({ id: a.id, name: a.name, loc, x: at[0], y: at[1], gate });
    taken.push(at);
    staff.forEach((p, i) => {
      const [x, y] = spots![i]!;
      taken.push([x, y]);
      // square-cornered road: along the home's street to the gate's height, then across to the gate
      homes.push({ personId: p.id, accountId: a.id, x, y, route: [[x, y], [x, gate[1]], gate] });
    });
  }
  const access = schools
    .filter((s) => s.loc !== "metro")
    .map((s) => {
      const hy = highwayY(s.x);
      const path: Pt[] = s.y < hy ? [s.gate, [s.x, hy]] : [[s.x, s.y - 40], [s.x, hy]];
      return { accountId: s.id, path, dirt: s.loc === "remote" };
    });
  return { schools, homes, access };
}

/** The point a fraction k (0..1) of the way along a route. */
export function along(route: readonly Pt[], k: number): Pt {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const d = Math.hypot(route[i]![0] - route[i - 1]![0], route[i]![1] - route[i - 1]![1]);
    seg.push(d);
    total += d;
  }
  let want = Math.max(0, Math.min(1, k)) * total;
  for (let i = 1; i < route.length; i++) {
    const d = seg[i - 1]!;
    if (want <= d) {
      const f = d ? want / d : 0;
      return [route[i - 1]![0] + (route[i]![0] - route[i - 1]![0]) * f, route[i - 1]![1] + (route[i]![1] - route[i - 1]![1]) * f];
    }
    want -= d;
  }
  return route[route.length - 1]!;
}
