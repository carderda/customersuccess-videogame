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

/** The highway's centre line: a straight run through the city, then three gentle curves, sampled into points. */
function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 16): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}
const HWY_PTS: Pt[] = [
  [40, 380], [470, 380],
  ...cubic([470, 380], [540, 380], [560, 360], [640, 360]),
  ...cubic([640, 360], [720, 360], [760, 380], [840, 370]),
  ...cubic([840, 370], [920, 360], [960, 330], [1180, 340]),
];
/** The drawn highway is exactly these points, so "does a road cross it" is checked against what you see. */
export const HIGHWAY = "M" + HWY_PTS.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
export function highwayY(x: number): number {
  if (x <= HWY_PTS[0]![0]) return HWY_PTS[0]![1];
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
  "banksia-heights": [[335, 285], [440, 285], [400, 45]],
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

/** What each thing covers on the map, centred on its point: a house with its name label, and a school's picture with its sign. */
export const HOUSE_BOX = { w: 50, h: 52 } as const;
export const SCHOOL_BOX = { w: 112, h: 150 } as const;
type Box = { x: number; y: number; w: number; h: number };
const homeBox = ([x, y]: Pt): Box => ({ x: x - 25, y: y - 21, w: HOUSE_BOX.w, h: HOUSE_BOX.h });
const schoolBox = ([x, y]: Pt): Box => ({ x: x - 56, y: y - 58, w: SCHOOL_BOX.w, h: SCHOOL_BOX.h });
export const overlaps = (a: Box, b: Box, pad = 0) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
export { homeBox, schoolBox };

/** Does a straight road piece pass over the highway? Checked along its length. */
export function crossesHighway(a: Pt, b: Pt): boolean {
  const s0 = side(a[0], a[1]);
  for (let k = 0; k <= 40; k++) {
    const x = a[0] + ((b[0] - a[0]) * k) / 40, y = a[1] + ((b[1] - a[1]) * k) / 40;
    if (side(x, y) !== s0) return true;
  }
  return false;
}

/** Teachers first, then admins, in source order: the order HOME_AT lists them in. */
export const staffIn = (src: Source, accountId: string) =>
  src.listPeople().filter((p) => p.accountId === accountId && p.role !== "student").sort((a, b) => (a.role === b.role ? 0 : a.role === "teacher" ? -1 : 1));

export function placeTown(src: Source): Town {
  const schools: PlacedSchool[] = [];
  const homes: PlacedHome[] = [];
  const boxes: Box[] = [];
  const inArea = (p: Pt, loc: Location) => p[0] >= ZONES[loc].x0 + 25 && p[0] <= ZONES[loc].x1 - 25 && p[1] >= 30 && p[1] <= MAP_H - 70;
  const clearOfHighway = (box: Box) => box.y > highwayY(box.x) + 14 || box.y + box.h < highwayY(box.x + box.w) - 14;
  const routeOf = (home: Pt, gate: Pt): Pt[] => [home, [home[0], gate[1]], gate];
  const roadOk = (route: Pt[], loc: Location) => loc === "metro" || route.every((q, i) => i === 0 || !crossesHighway(route[i - 1]!, q));

  for (const a of src.listAccounts()) {
    const loc = a.attributes.location;
    const staff = staffIn(src, a.id);
    let at: Pt | undefined = SCHOOL_AT[a.id];
    let spots: Pt[] | undefined = HOME_AT[a.id];
    // a hand-placed spot is used only if it is in the school's own area and has room for everyone
    if (!at || !spots || spots.length < staff.length || !inArea(at, loc)) {
      at = undefined;
      spots = undefined;
      const z = ZONES[loc];
      const offsets: Pt[] = [];
      for (const dy of [130, -115, 185, -170, 60, -60, 240]) for (const dx of [-55, 55, -115, 115, 0, -170, 170]) offsets.push([dx, dy]);
      // level 2: nothing overlaps; level 1: homes stay clear of everything, the school picture may overlap; level 0: anything goes
      const tryAt = (p: Pt, level: number): Pt[] | undefined => {
        if (!inArea(p, loc) || !clearOfHighway(schoolBox(p))) return undefined;
        if (level >= 2 && boxes.some((q) => overlaps(schoolBox(p), q, 8))) return undefined;
        const fit: Pt[] = [];
        for (const [dx, dy] of offsets) {
          const h: Pt = [p[0] + dx, p[1] + dy];
          if (fit.length >= staff.length) break;
          if (!inArea(h, loc) || !clearOfHighway(homeBox(h)) || overlaps(homeBox(h), schoolBox(p))) continue;
          if (level >= 1 && boxes.some((q) => overlaps(homeBox(h), q, 4))) continue;
          if (fit.some((q) => overlaps(homeBox(h), homeBox(q), 4))) continue;
          if (!roadOk(routeOf(h, gateOf(p)), loc)) continue;
          fit.push(h);
        }
        return fit.length >= staff.length ? fit : undefined;
      };
      // First choice: a free spot in its area. If the area is full, it still goes in its own area, overlapping as little as it must.
      for (const level of [2, 1, 0]) {
        for (let y = 100; y <= 640 && !at; y += 20) for (let x = z.x0 + 40; x <= z.x1 - 40 && !at; x += 20) {
          const fit = tryAt([x, y], level);
          if (fit) { at = [x, y]; spots = fit; }
        }
        if (at) break;
      }
      if (!at || !spots) {
        // a school with more staff than any spot can hold: stack the rest on its doorstep rather than leave anyone off the map
        at = [Math.round((z.x0 + z.x1) / 2), 160];
        spots = staff.map((_, i) => [at![0] - 60 + (i % 3) * 60, at![1] + 130 + Math.floor(i / 3) * 50] as Pt);
      }
    }
    const gate = gateOf(at);
    schools.push({ id: a.id, name: a.name, loc, x: at[0], y: at[1], gate });
    boxes.push(schoolBox(at));
    staff.forEach((p, i) => {
      const h = spots![i]!;
      boxes.push(homeBox(h));
      // square-cornered road: along the home's street to the gate's height, then across to the gate
      homes.push({ personId: p.id, accountId: a.id, x: h[0], y: h[1], route: routeOf(h, gate) });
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
