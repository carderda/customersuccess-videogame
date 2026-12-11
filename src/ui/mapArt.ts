// spec: P2-M2-01
// The town map's static picture as SVG markup: land, coast, paddocks, scrub, every road, and the highway drawn last (on top).
import { HIGHWAY, MAP_H, MAP_W, type Pt, type Town } from "./townLayout";

const pts = (r: readonly Pt[]) => r.map(([x, y]) => `${x},${y}`).join(" ");

/** Sealed road: grey with a dashed white line. Dirt track: ochre with darker ruts. */
export const sealed = (r: readonly Pt[]) =>
  `<polyline points="${pts(r)}" stroke="#6c6d70" stroke-width="9" fill="none" stroke-linejoin="round"/><polyline points="${pts(r)}" stroke="#f4f3ee" stroke-width="1" fill="none" stroke-dasharray="5 6"/>`;
export const dirt = (r: readonly Pt[]) =>
  `<polyline points="${pts(r)}" stroke="#c98b4f" stroke-width="7" fill="none" stroke-linejoin="round"/><polyline points="${pts(r)}" stroke="#dba46c" stroke-width="2" fill="none" stroke-dasharray="3 7"/>`;

export function landSvg(): string {
  let o = `<rect width="${MAP_W}" height="${MAP_H}" fill="#dedbd2"/>`;
  o += `<path d="M0 0H470C455 200 490 420 460 760H0Z" fill="#d7d6d0"/>`;
  o += `<path d="M470 0H840C860 260 820 500 850 760H460C490 420 455 200 470 0Z" fill="#d5e2b9"/>`;
  o += `<path d="M840 0H1180V760H850C820 500 860 260 840 0Z" fill="#e8bd8a"/>`;
  // the coast on the city's west side
  o += `<path d="M0 0H38C52 70 30 120 60 170C80 210 40 250 44 300C48 380 30 520 40 760H0Z" fill="#9cc3d6"/><path d="M8 40Q20 44 32 40M10 220Q22 224 34 220M6 520Q18 524 30 520" stroke="#cfe3ec" stroke-width="2" fill="none"/>`;
  // city blocks
  for (let bx = 70; bx < 450; bx += 62) for (let by = 20; by < 740; by += 58) if ((bx * 7 + by * 3) % 5 !== 0) o += `<rect x="${bx}" y="${by}" width="44" height="40" fill="#c9c8c1"/>`;
  // paddocks and trees
  for (const [x, y, w, h, c] of [[490, 230, 120, 80, "#c6d9a2"], [660, 240, 140, 90, "#cfdfae"], [500, 400, 150, 100, "#c2d69b"], [700, 380, 110, 90, "#cbdca7"], [520, 600, 60, 50, "#c6d9a2"]] as const) {
    o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    for (let k = y + 10; k < y + h; k += 12) o += `<line x1="${x + 4}" y1="${k}" x2="${x + w - 4}" y2="${k}" stroke="#b5ca8e" stroke-width="2"/>`;
  }
  for (const [x, y] of [[620, 110], [740, 130], [560, 520], [810, 600], [520, 360], [790, 230]]) o += `<circle cx="${x}" cy="${y}" r="9" fill="#8fae6a"/><circle cx="${x! + 6}" cy="${y! - 4}" r="7" fill="#9dbb76"/>`;
  // scrub and a dry creek
  for (let k = 0; k < 46; k++) o += `<circle cx="${860 + ((k * 97) % 310)}" cy="${20 + ((k * 173) % 720)}" r="${3 + (k % 3)}" fill="#a98d52"/>`;
  o += `<path d="M985 420C1060 470 1040 560 1060 620S1100 700 1120 760" stroke="#d9a873" stroke-width="7" fill="none" stroke-dasharray="2 6" stroke-linecap="round"/>`;
  return o;
}

/** City grid, each home's road to its school, and the roads to the highway. */
export function roadsSvg(town: Town): string {
  let o = "";
  for (let x = 60; x < 460; x += 62) o += `<line x1="${x}" y1="0" x2="${x}" y2="${MAP_H}" stroke="#f4f3ee" stroke-width="8"/>`;
  for (let y = 10; y < MAP_H; y += 58) o += `<line x1="44" y1="${y}" x2="462" y2="${y}" stroke="#f4f3ee" stroke-width="8"/>`;
  const locOf = (aid: string) => town.schools.find((s) => s.id === aid)!.loc;
  for (const h of town.homes) o += locOf(h.accountId) === "remote" ? dirt(h.route) : sealed(h.route);
  for (const a of town.access) o += a.dirt ? dirt(a.path) : sealed(a.path);
  return o;
}

/** Drawn after every other road so it always sits on top. */
export function highwaySvg(): string {
  return `<path d="${HIGHWAY}" stroke="#46474a" stroke-width="20" fill="none"/><path d="${HIGHWAY}" stroke="#f2d04a" stroke-width="2" fill="none" stroke-dasharray="10 8"/>` +
    `<g font-family="JetBrains Mono" font-size="10" font-weight="700"><rect x="560" y="388" width="92" height="16" fill="#2d6a3e"/><text x="606" y="400" text-anchor="middle" fill="#fff">INLAND HWY</text></g>`;
}

export function areaLabelsSvg(): string {
  return ([[255, "METRO"], [655, "REGIONAL"], [1010, "REMOTE"]] as const)
    .map(([x, t]) => `<rect x="${x - 52}" y="733" width="104" height="20" fill="#fff" stroke="#14161a" stroke-width="1.5"/><text x="${x}" y="748" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="13" letter-spacing="3" fill="#55534a">${t}</text>`)
    .join("");
}

// spec: P2-M2-03
/** A small pixel fire, for a high-risk school's roof. */
export const fireSvg = (u = 4) => {
  // 7 × 9 pixel flame: red edge, orange body, yellow core
  const rows = ["...X...", "..XX...", "..XXX.X", ".XXXXXX", "XXXXXXX", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX.."];
  const on = (x: number, y: number) => rows[y]?.[x] === "X";
  let o = "";
  rows.forEach((r, y) => r.split("").forEach((c, x) => {
    if (c !== "X") return;
    const edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
    const core = !edge && y >= 4 && x >= 2 && x <= 4;
    o += `<rect x="${x * u}" y="${y * u}" width="${u}" height="${u}" fill="${edge ? (y >= 7 ? "#a8320a" : "#e8590c") : core ? "#ffd34d" : "#ff9f1c"}"/>`;
  }));
  return o;
};

/** Medium-risk smoke: a fading trail of three lumpy puffs, no outline, each bigger, paler and thinner than the last,
 *  like chimney smoke thinning out. Dark enough at the roof to stand out on grey streets and red dirt. */
const PUFFS: { opacity: number; shade: string; lit: string; lumps: [number, number, number][] }[] = [
  { opacity: 1, shade: "#3e4044", lit: "#5f6165", lumps: [[3, 19, 1.7], [4.3, 18.1, 1.4]] },
  { opacity: 0.92, shade: "#55575b", lit: "#7e8084", lumps: [[6, 14.4, 2.4], [7.7, 13.3, 2], [5, 13.4, 1.6]] },
  { opacity: 0.8, shade: "#6f7175", lit: "#a2a4a7", lumps: [[11, 8.4, 3.2], [13.5, 7.1, 2.7], [9.2, 7.1, 2.3], [12.1, 5.4, 2.3]] },
];
export const smokeSvg = (u = 2.6) => {
  let o = "";
  for (const p of PUFFS) {
    o += `<g opacity="${p.opacity}">`;
    for (let y = 0; y < 22; y++) for (let x = 0; x < 18; x++) {
      const hit = p.lumps.find(([cx, cy, r]) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r);
      if (!hit) continue;
      const lit = (x + 0.5 - hit[0] + (y + 0.5 - hit[1])) / hit[2] < -0.3;
      o += `<rect x="${(x * u).toFixed(1)}" y="${(y * u).toFixed(1)}" width="${u}" height="${u}" fill="${lit ? p.lit : p.shade}"/>`;
    }
    o += "</g>";
  }
  return o;
};

/** A small ute: everyone outside the city drives. */
export const uteSvg = (c: string) =>
  `<rect x="0" y="4" width="22" height="8" fill="${c}" stroke="#14161a" stroke-width="1.2"/><rect x="3" y="0" width="9" height="6" fill="#bfd4dc" stroke="#14161a" stroke-width="1.2"/><circle cx="5" cy="13" r="2.6" fill="#14161a"/><circle cx="17" cy="13" r="2.6" fill="#14161a"/>`;

/** School names wrapped to the sign's width. */
export const wrapName = (t: string, max = 19) =>
  t.toUpperCase().split(" ").reduce<string[]>((ls, w) => {
    const l = ls[ls.length - 1];
    if (l && `${l} ${w}`.length <= max) ls[ls.length - 1] = `${l} ${w}`;
    else ls.push(w);
    return ls;
  }, []);
