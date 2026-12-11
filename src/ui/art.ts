/**
 * Pixel art, ported from the locked mock-ups in docs/design (16×27 sprites, Staffroom palette,
 * 9×9 pixel icons in bubbles, line icons on choice buttons, pixel rooms, school facades and crests).
 * Every function returns SVG markup. Only our own data goes in; text is escaped.
 */
import type { InstitutionType, Location } from "../domain/types";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------------- cast ----------------
export type Role = "teacher" | "student" | "admin";
const head = ["....HHHHHHHH....", "...HHHHHHHHHH...", "...HHSSSSSSHH...", "...HSSSSSSSSH...", "...SSSSSSSSSS...", "...SSESSSSESS...", "...SSSSSSSSSS...", "...SSSSMMSSSS...", "....SSSSSSSS....", "......SSSS......"];
const legs = ["...PPPPPPPPPP...", "...PPPPPPPPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...BBBB..BBBB..."];
const SPR: Record<Role, string[]> = {
  teacher: [...head, "..TTTTTWWTTTTT..", ".TTTTTTWWTTTTTT.", ".TTTTTTWWTTTTTT.", ".TtTTTTWWTTTTtT.", ".TtTTTTWWTTTTtT.", ".TtTTTTWWTTTTtT.", ".TtTTTTWWTTTTtT.", ".SSTTTTWWTTTTSS.", ...legs],
  student: ["", "", "", "....HHHHHHHH....", "...HHHHHHHHHH...", "...HHHHHHHHHH...", "...HSHHSSHHSH...", "...SSSSSSSSSS...", "...SSESSSSESS...", "...SSSSSSSSSS...", "...SSSSMMSSSS...", "....SSSSSSSS....", "......SSSS......",
    "..UUYUUUUUUYUU..", ".UUUYUUUUUUYUUU.", ".UuUYUUUUUUYUuU.", ".UuUYUUUUUUYUuU.", ".UuUYUuuuuUYUuU.", ".UuUUUuuuuUUUuU.", ".SSUUUUUUUUUUSS.",
    "...PPPP..PPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...PPPP..PPPP...", "...BBBB..BBBB..."],
  admin: ["....HHHHHHHH....", "...HHHHHHHHHH...", "...HHHHSSSSSH...", "...HSSSSSSSSH...", ...head.slice(4),
    "..AAAAWRRWAAAA..", ".AAAAAWRRWAAAAA.", ".AaAAAWRRWAAAaA.", ".AaAAAARRAAAAaA.", ".AaAAAARRAAAAaA.", ".AaAAAARRAAAAaA.", ".AaAAAAAAAAAAaA.", ".SSAAAAAAAAAASS.", ...legs.map((r) => r.replace(/P/g, "a"))],
};
const MUG: [number, number, string][] = [[15, 16, "K"], [16, 16, "K"], [17, 16, "K"], [15, 17, "K"], [16, 17, "G"], [17, 17, "K"], [18, 17, "K"], [15, 18, "K"], [16, 18, "G"], [17, 18, "K"], [18, 18, "K"], [15, 19, "K"], [16, 19, "K"], [17, 19, "K"], [16, 14, "L"], [17, 13, "L"], [15, 12, "L"], [16, 11, "L"]];
const CLOTHES: Record<Role, Record<string, string>> = {
  teacher: { T: "#c9a24a", t: "#a8842f", P: "#4b5163", G: "#f6f1e3" },
  student: { U: "#4f8a86", u: "#3d6f6c", Y: "#c0643c", y: "#93492a", P: "#3e4f72" },
  admin: { A: "#2f3a52", a: "#232c40", R: "#8e2b36" },
};
const BASE: Record<string, string> = { E: "#1d1816", K: "#1d1816", L: "#e8e2d4", B: "#2a2420", W: "#f6f1e3" };
const BODY_SET: Record<string, string>[] = [
  { S: "#c68e64", M: "#8f5a3c", H: "#2e211a" },
  { S: "#a8724f", M: "#744430", H: "#171210" },
  { S: "#f0c9a6", M: "#b8806a", H: "#9a8a78" },
  { S: "#8d5a3b", M: "#5e3622", H: "#1d1512" },
  { S: "#e2b48e", M: "#a8705a", H: "#7a4a28" },
  { S: "#6e4630", M: "#4a2a1c", H: "#151010" },
  { S: "#f2d0b0", M: "#c08a72", H: "#c99a4a" },
  { S: "#d9a77f", M: "#9c6247", H: "#4a2f20" },
  { S: "#b98463", M: "#7d4e37", H: "#2a1d16" },
];
const NAMED: Record<string, number> = { dana: 0, priya: 1, hale: 2, ines: 4, kofi: 5 };
export function bodyOf(id: string): number {
  if (id in NAMED) return NAMED[id]!;
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % BODY_SET.length;
}

export function sprite(role: Role, body: number, x0: number, y0: number, u: number, fade = false, mug = true): string {
  const P: Record<string, string> = { ...BASE, ...BODY_SET[body], ...CLOTHES[role] };
  const g = [...SPR[role]];
  while (g.length < 27) g.unshift("");
  let s = `<g${fade ? ' opacity=".35"' : ""}>`;
  g.forEach((row, y) => row.split("").forEach((c, x) => { if (P[c]) s += `<rect x="${x0 + x * u}" y="${y0 + y * u}" width="${u}" height="${u}" fill="${P[c]}"/>`; }));
  if (role === "teacher" && mug) for (const [x, y, c] of MUG) s += `<rect x="${x0 + x * u}" y="${y0 + y * u}" width="${u}" height="${u}" fill="${P[c]}"/>`;
  return s + "</g>";
}

// ---------------- icons ----------------
export type IconKind = "time" | "ai" | "pride" | "trust" | "worry" | "gap";
export const ICON: Record<IconKind, string[]> = {
  time: ["..XXXXX..", ".X.....X.", "X...X...X", "X...X...X", "X...XXX.X", "X.......X", "X.......X", ".X.....X.", "..XXXXX.."],
  ai: ["....X....", "....X....", "...XXX...", "..XXXXX..", "XXXXXXXXX", "..XXXXX..", "...XXX...", "....X....", "....X...."],
  pride: ["....X....", "...XXX...", "...XXX...", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "..XXXXX..", ".XXX.XXX.", ".XX...XX."],
  trust: ["XXXXXXXXX", "X.......X", "X......XX", "X.....X.X", "XX...X..X", ".XX.X..X.", "..XX..X..", "...X.X...", "....X...."],
  worry: ["...XXX...", ".XX...XX.", "X.......X", "X.......X", ".XXXXXXX.", ".........", ".X..X..X.", "X..X..X..", "........."],
  gap: ["..XXXXX..", ".XX...XX.", ".......XX", "......XX.", "....XX...", "....X....", ".........", "....X....", "........."],
};
export function icon(k: IconKind, x: number, y: number, p: number, col: string): string {
  let s = "";
  ICON[k].forEach((r, j) => r.split("").forEach((c, i) => { if (c === "X") s += `<rect x="${x + i * p}" y="${y + j * p}" width="${p}" height="${p}" fill="${col}"/>`; }));
  return s;
}
export const iconSvg = (k: IconKind, px = 2, col = "#14161a") => `<svg width="${9 * px}" height="${9 * px}" shape-rendering="crispEdges">${icon(k, 0, 0, px, col)}</svg>`;

/** Line icons: decisions and buttons only. */
const LINE: Record<string, string> = {
  look: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
  talk: '<path d="M4 5h16v10H9l-5 4z"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  ai: '<path d="M12 3c.8 4.5 2.5 6.2 7 7-4.5.8-6.2 2.5-7 7-.8-4.5-2.5-6.2-7-7 4.5-.8 6.2-2.5 7-7z"/>',
  report: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V7M17 16v-8"/>',
  people: '<circle cx="9" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19c0-3.5 2.7-6 6-6s6 2.5 6 6"/><path d="M15.5 13.5c3 0 5 2 5 5"/>',
  meeting: '<rect x="4" y="9" width="16" height="6"/><path d="M7 15v4M17 15v4M8 6h8"/>',
  rest: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  copy: '<rect x="8" y="8" width="12" height="12"/><path d="M4 16V4h12"/>',
};
export const lineIcon = (k: string, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LINE[k] ?? ""}</svg>`;

// ---------------- bubbles ----------------
export type BubbleState = "idle" | "popped" | "faded" | "lit";
export function bubble(k: IconKind, cx: number, cy: number, size: number, state: BubbleState, id?: string): string {
  const p = Math.round(size / 13), w = p * 13, x = cx - w / 2, y = cy - w / 2, gap = k === "gap";
  const dark = state === "popped" || state === "lit";
  const fill = dark ? (gap ? "#e9e6da" : "#14161a") : "#fff";
  const ic = dark && !gap ? "#fff" : gap ? "#8a8778" : "#14161a";
  let s = `<g${state === "faded" ? ' opacity=".3"' : ""}${id ? ` data-bubble="${esc(id)}" class="bub" role="button" tabindex="0" aria-label="${gap ? "Unknown: tap to log the gap" : `${k} thought: tap to read`}"` : ""}>`;
  if (!gap && state !== "faded") s += `<rect x="${x + 3}" y="${y + 3}" width="${w}" height="${w}" fill="#14161a"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="${fill}" stroke="${gap ? "#8a8778" : "#14161a"}" stroke-width="2"${gap ? ' stroke-dasharray="5 4"' : ""}/>`;
  s += icon(k, x + p * 2, y + p * 2, p, ic);
  if (state === "lit") s += `<rect x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${w + 10}" fill="none" stroke="#14161a" stroke-width="2"/>`;
  // spec: P2-M1-05 — an invisible 44 × 44 hit area (at least 44 CSS px once the panel is drawn at its usual size or larger)
  if (id) { const hit = Math.max(44, w); s += `<rect data-hit="" x="${cx - hit / 2}" y="${cy - hit / 2}" width="${hit}" height="${hit}" fill="transparent"/>`; }
  return s + "</g>";
}

// ---------------- rooms ----------------
export type RoomKind = "class" | "staff" | "home" | "desk" | "office";
function room(kind: RoomKind, u: number, W: number, H: number): string {
  const R = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x * u}" y="${y * u}" width="${w * u}" height="${h * u}" fill="${c}"/>`;
  const fl = H - 8;
  let s = "";
  if (kind === "desk") {
    s += R(0, 0, W, fl, "#d8c7a4") + R(0, fl, W, 8, "#7a5a3e") + R(0, fl, W, 1, "#5e4430");
    s += R(W - 30, 8, 18, 15, "#5a4030") + R(W - 29, 9, 16, 13, "#26304a") + R(W - 21, 9, 1, 13, "#5a4030") + R(W - 29, 15, 16, 1, "#5a4030") + R(W - 26, 11, 3, 3, "#efe3a8") + R(W - 17, 17, 1, 1, "#efe3a8") + R(W - 15, 11, 1, 1, "#efe3a8");
    s += `<circle cx="${(W - 24) * u}" cy="${(fl - 20) * u}" r="${9 * u}" fill="#f6e7a8" opacity=".55"/>`;
    s += R(W - 58, fl - 12, 40, 2, "#8a5a3a") + R(W - 57, fl - 10, 2, 10, "#6e4630") + R(W - 21, fl - 10, 2, 10, "#6e4630");
    s += R(W - 52, fl - 20, 12, 8, "#3a3c40") + R(W - 51, fl - 19, 10, 6, "#a8c6d8") + R(W - 54, fl - 13, 16, 1, "#55534a");
    s += R(W - 35, fl - 15, 8, 3, "#fbf8f0") + R(W - 35, fl - 14, 8, 1, "#d8d2c4");
    s += R(W - 25, fl - 13, 4, 1, "#1d1816") + R(W - 24, fl - 21, 1, 8, "#1d1816") + R(W - 27, fl - 23, 6, 2, "#c9a24a");
  }
  if (kind === "staff") {
    s += R(0, 0, W, fl, "#c8cfba") + R(0, fl, W, 8, "#9a9a8a") + R(0, fl, W, 1, "#7a7a6c");
    s += R(4, 6, 22, 14, "#b08a5a") + R(6, 8, 6, 5, "#fbf8f0") + R(14, 9, 5, 6, "#f2df9c") + R(20, 8, 4, 4, "#e9b2a0") + R(8, 14, 8, 4, "#cfe0ea");
    s += R(W - 20, fl - 10, 18, 2, "#8a8a7a") + R(W - 16, fl - 15, 5, 5, "#55534a") + R(W - 15, fl - 16, 3, 1, "#55534a");
  }
  if (kind === "home") {
    s += R(0, 0, W, fl, "#e6d3b0") + R(0, fl, W, 8, "#8a6a4a") + R(0, fl, W, 1, "#6e5238");
    s += R(W - 26, 6, 16, 14, "#5a4030") + R(W - 25, 7, 14, 12, "#f0a868") + R(W - 25, 13, 14, 6, "#e08a5a") + R(W - 18, 7, 1, 12, "#5a4030");
    s += R(4, fl - 9, 24, 9, "#6f8a9a") + R(4, fl - 12, 24, 4, "#5c7585") + R(3, fl - 9, 2, 9, "#5c7585") + R(27, fl - 9, 2, 9, "#5c7585");
  }
  if (kind === "class") {
    s += R(0, 0, W, fl, "#e4e0cc") + R(0, fl, W, 8, "#a8946e") + R(0, fl, W, 1, "#8a7656");
    s += R(W - 40, 5, 34, 16, "#5a4030") + R(W - 39, 6, 32, 14, "#2f5a48") + R(W - 36, 9, 12, 1, "#e8e2d4") + R(W - 36, 12, 18, 1, "#e8e2d4") + R(W - 36, 15, 9, 1, "#e8e2d4");
    s += R(4, 6, 10, 10, "#8a8778") + R(5, 7, 8, 8, "#cfe0ea") + R(9, 7, 1, 8, "#8a8778");
  }
  if (kind === "office") {
    s += R(0, 0, W, fl, "#dfe3e2") + R(0, fl, W, 8, "#8a8f8c") + R(0, fl, W, 1, "#6e7370");
    s += R(5, 6, 18, 13, "#8a8778") + R(6, 7, 16, 11, "#cfe0ea") + R(14, 7, 1, 11, "#8a8778");
    s += R(W - 16, fl - 18, 11, 18, "#9aa0a4") + R(W - 15, fl - 17, 9, 8, "#b3b8ae") + R(W - 15, fl - 8, 9, 7, "#b3b8ae") + R(W - 12, fl - 14, 3, 1, "#55534a") + R(W - 12, fl - 5, 3, 1, "#55534a");
    s += R(W - 36, 7, 12, 9, "#fbf8f0") + R(W - 35, 9, 8, 1, "#8a8778") + R(W - 35, 11, 6, 1, "#8a8778") + R(W - 35, 13, 9, 1, "#c0643c");
  }
  return s;
}

export interface SceneBubble { k: IconKind; s: BubbleState; id?: string }
import type { Mood } from "../engine/bubbles";
export type { Mood };
/** Situation props that tell the story without words. */
export type Prop = "marking" | "lateClock" | "phone";

/** Feelings drawn on the face (sprite head starts at fy; eyes on row 5 at columns 5 and 10). */
function moodMarks(mood: Mood, fx: number, fy: number, u: number): string {
  const R = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${(fx + x) * u}" y="${(fy + y) * u}" width="${w * u}" height="${h * u}" fill="${c}"/>`;
  if (mood === "tired") return R(4, 4, 3, 1, "#6e4630") + R(9, 4, 3, 1, "#6e4630") + R(4, 6, 3, 1, "#8f6a52") + R(9, 6, 3, 1, "#8f6a52") + R(13, 1, 1, 2, "#7fb4d8") + R(13, 3, 1, 1, "#5a94c0");
  if (mood === "worried") return R(4, 3, 2, 1, "#2e211a") + R(10, 3, 2, 1, "#2e211a") + R(14, 2, 1, 2, "#7fb4d8") + R(14, 4, 1, 1, "#5a94c0");
  return R(6, 6, 1, 1, "#8f5a3c") + R(9, 6, 1, 1, "#8f5a3c") + R(-3, -2, 1, 3, "#e8b03a") + R(-4, -1, 3, 1, "#e8b03a");
}
function propMarks(p: Prop, o: { u: number; W: number; H: number; fx: number; fy: number }): string {
  const { u, W, H, fx, fy } = o;
  const R = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x * u}" y="${y * u}" width="${w * u}" height="${h * u}" fill="${c}"/>`;
  if (p === "marking") { let s = ""; for (let i = 0; i < 9; i++) s += R(W - 37, H - 20 - (i + 1) * 2, 9, 2, i % 2 ? "#fbf8f0" : "#e9e3d4"); return s; }
  if (p === "lateClock") return `<g transform="translate(${(W - 50) * u},${6 * u})"><circle r="${5 * u}" cx="${5 * u}" cy="${5 * u}" fill="#fbf8f0" stroke="#14161a" stroke-width="2"/><path d="M${5 * u} ${5 * u}V${2 * u}M${5 * u} ${5 * u}L${3 * u} ${4 * u}" stroke="#14161a" stroke-width="2"/></g>`;
  return R(fx + 13, fy + 14, 3, 5, "#14161a") + R(fx + 14, fy + 15, 1, 3, "#9fd0e8");
}
/** One comic panel: room, the person, their bubbles in an arc over the head (kept inside the panel), optional class crowd. */
export function scene(o: { u: number; W: number; H: number; room: RoomKind; role: "teacher" | "admin"; body: number; fx: number; bsize: number; bubbles: SceneBubble[]; crowd?: number[]; fade?: boolean; mood?: Mood | null; props?: readonly Prop[] }): string {
  const { u, W, H } = o, fl = H - 8;
  let s = room(o.room, u, W, H);
  if (o.crowd) {
    const cu = u * 0.62;
    o.crowd.forEach((b, i) => { s += sprite("student", b, (6 + i * 11) * u, fl * u - 27 * cu, cu, false); });
  }
  const fy = fl - 27;
  s += sprite(o.role, o.body, o.fx * u, fy * u, u, o.fade, o.room === "class" || o.room === "staff"); // the mug stays at school
  if (o.mood && !o.fade) s += moodMarks(o.mood, o.fx, fy, u);
  for (const p of o.props ?? []) s += propMarks(p, { u, W, H, fx: o.fx, fy });
  const n = o.bubbles.length, sz = o.bsize, gap = sz * 0.55, span = (n - 1) * (sz + gap);
  const minC = sz / 2 + 6 + span / 2, maxC = W * u - sz / 2 - 8 - span / 2;
  const hx = Math.min(Math.max((o.fx + 8) * u, minC), maxC), top = fy * u;
  o.bubbles.forEach((b, i) => {
    const off = (i - (n - 1) / 2) * (sz + gap);
    const arc = 1 - Math.pow(Math.abs(off) / ((n - 1) / 2 * (sz + gap) || 1), 2);
    s += bubble(b.k, hx + off, Math.max(top - sz * 0.85 - arc * sz * 0.35, sz / 2 + 6), sz, b.s, b.id);
  });
  return `<svg viewBox="0 0 ${W * u} ${H * u}" width="100%" shape-rendering="crispEdges">${s}</svg>`;
}

// ---------------- schools ----------------
type Short = "trad" | "dist" | "tut";
const SHORT: Record<InstitutionType, Short> = { traditional: "trad", "distance-ed": "dist", tutoring: "tut" };

/** Pixel building: shape = institution type, ground and backdrop = location, staff stand out front. */
export function facade(s: { type: InstitutionType; loc: Location; variant: number; staff: { role: "teacher" | "admin"; body: number }[] }, u: number): string {
  const t = SHORT[s.type], l = s.loc, W = 64, H = 44, G = 36;
  let o = "";
  const R = (x: number, y: number, w: number, h: number, c: string) => { o += `<rect x="${x * u}" y="${y * u}" width="${w * u}" height="${h * u}" fill="${c}"/>`; };
  R(0, 0, W, G, l === "remote" ? "#f4e6cc" : "#e7eef0");
  if (l === "metro") {
    for (const [x, y, w] of [[2, 14, 8], [11, 8, 7], [19, 18, 6], [46, 10, 8], [55, 16, 7], [40, 20, 5]] as const) R(x, y, w, G - y, "#c3c8cc");
    for (const [x, y] of [[4, 17], [4, 21], [13, 11], [13, 15], [48, 13], [48, 17], [57, 19]] as const) R(x, y, 2, 2, "#e7eef0");
    R(0, G, W, H - G, "#b9b6ad"); R(0, G, W, 1, "#8a8778");
  }
  if (l === "regional") {
    o += `<ellipse cx="${14 * u}" cy="${G * u}" rx="${22 * u}" ry="${10 * u}" fill="#b7c99a"/><ellipse cx="${50 * u}" cy="${G * u}" rx="${24 * u}" ry="${13 * u}" fill="#a9c08a"/>`;
    R(57, 20, 2, 16, "#ece6d8"); R(52, 14, 12, 4, "#7e9a6a"); R(54, 11, 8, 4, "#7e9a6a"); R(51, 17, 6, 3, "#6f8a5c"); R(0, G, W, H - G, "#8fb06e"); R(0, G, W, 1, "#6f8a5c");
  }
  if (l === "remote") {
    R(0, G, W, H - G, "#c86a3c"); R(0, G, W, 1, "#a9552e"); R(56, 14, 1, 22, "#55534a"); R(53, 13, 7, 1, "#55534a"); R(55, 11, 3, 5, "#8a8778");
    for (const [x, y] of [[3, 35], [8, 36], [60, 35]] as const) { R(x, y, 3, 1, "#a7a05a"); R(x + 1, y - 1, 1, 1, "#a7a05a"); }
  }
  if (t === "trad") {
    const v = s.variant % 3;
    const wall = ["#a8553f", "#ece2c8", "#c9cdc4"][v]!, line = ["#94493a", "#d6cba9", "#b3b8ae"][v]!, roof = ["#4a4f5c", "#7e9a6a", "#2f3a52"][v]!;
    R(14, 18, 36, 18, wall); if (v !== 2) for (let y = 20; y < 36; y += 3) R(14, y, 36, 0.5, line); R(12, 15, 40, 3, roof);
    if (v === 0) { R(28, 8, 8, 10, wall); R(27, 6, 10, 2, roof); R(30, 10, 4, 4, "#f6f1e3"); R(31.5, 11, 1, 2, "#1d1816"); }
    if (v === 1) { R(14, 35, 36, 1, "#8a6a4a"); for (let x = 15; x < 50; x += 6) R(x, 32, 1, 4, "#8a6a4a"); R(27, 12, 10, 3, roof); }
    if (v === 2) { R(14, 18, 36, 2, "#4f8a86"); R(14, 26, 36, 1, "#4f8a86"); }
    R(48, 3, 1, 12, "#55534a"); R(49, 3, 5, 3, "#c9a24a");
    for (const x of [16, 21, 39, 44]) { R(x, 21, 3, 4, "#cfe0ea"); R(x, 28, 3, 4, "#cfe0ea"); }
    R(29, 27, 6, 9, v === 2 ? "#2f3a52" : "#5a3b26"); R(27, 35, 10, 1, "#d8d2c4"); R(25, 19 + (v === 2 ? 1 : 0), 14, 3, "#f6f1e3");
  }
  if (t === "dist") {
    R(12, 24, 40, 12, "#d9cbb0"); R(11, 23, 42, 1, "#8a8778"); R(15, 27, 10, 4, "#cfe0ea"); R(39, 27, 10, 4, "#cfe0ea"); R(29, 28, 6, 8, "#4f8a86"); R(20, 18, 1, 5, "#55534a"); R(16, 14, 7, 2, "#f6f1e3"); R(15, 16, 9, 2, "#f6f1e3"); R(17, 18, 5, 1, "#d8d2c4"); R(44, 6, 1, 17, "#55534a"); R(42, 9, 5, 1, "#55534a"); R(43, 13, 3, 1, "#55534a"); R(27, 25, 10, 2, "#2f3a52"); R(54, 30, 3, 6, "#c0643c"); R(53, 29, 5, 1, "#93492a");
  }
  if (t === "tut") {
    R(0, 18, 14, 18, "#cbbd9f"); R(50, 16, 14, 20, "#b9c4c0"); R(16, 14, 32, 22, "#e6d3b0"); R(15, 12, 34, 3, "#c0643c"); R(18, 16, 28, 4, "#2f3a52"); R(20, 17.5, 24, 1, "#f6f1e3");
    for (let i = 0; i < 16; i++) R(16 + 2 * i, 21, 2, 3, i % 2 ? (s.variant % 2 ? "#c0643c" : "#4f8a86") : "#f6f1e3");
    R(19, 25, 16, 9, "#cfe0ea"); R(21, 31, 5, 1, "#8a5a3a"); R(28, 31, 5, 1, "#8a5a3a"); R(22, 29, 2, 2, "#5a3b26"); R(29, 29, 2, 2, "#2e211a"); R(38, 25, 7, 11, "#4f8a86"); R(43, 30, 1, 1, "#c9a24a");
  }
  const pu = 1.35 * u / 4 * 1.5, shown = s.staff.slice(0, 5);
  shown.forEach((p, i) => { o += sprite(p.role, p.body, (2 + i * 7) * u, (H - 1) * u - 27 * pu, pu); });
  if (s.staff.length > shown.length) {
    const x = (2 + shown.length * 7) * u + 4, y = (H - 6) * u;
    o += `<rect x="${x}" y="${y}" width="${5.5 * u}" height="${4 * u}" fill="#fff" stroke="#1d1816" stroke-width="2"/><text x="${x + 2.75 * u}" y="${y + 2.9 * u}" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="${2.6 * u}">+${s.staff.length - shown.length}</text>`;
  }
  return `<svg viewBox="0 0 ${W * u} ${H * u}" width="100%" shape-rendering="crispEdges">${o}</svg>`;
}

/** Crest: shield shape = type, band colour = location, initials, gold banner name. */
export function crest(s: { id: string; name: string; type: InstitutionType; loc: Location }): string {
  const band = { metro: "#4b5163", regional: "#7e9a6a", remote: "#c0643c" }[s.loc];
  const shape = { trad: "M60 14h120v70c0 40-30 62-60 74-30-12-60-34-60-74z", dist: "M120 12l64 36v58l-64 52-64-52V48z", tut: "M58 20h124v110H58z" }[SHORT[s.type]];
  const ini = s.name.split(" ").filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join("");
  const short = s.name.replace(/ School of Distance Education$/, " Distance Ed").replace(/ State School$/, " State");
  const clip = `crest-${s.id}`;
  return `<svg viewBox="0 0 240 190" width="100%" role="img" aria-label="${esc(s.name)}"><path d="${shape}" fill="#f6f1e3" stroke="#1d1816" stroke-width="4"/><clipPath id="${clip}"><path d="${shape}"/></clipPath><rect x="0" y="92" width="240" height="22" fill="${band}" clip-path="url(#${clip})"/><text x="120" y="78" text-anchor="middle" font-family="STIX Two Text" font-size="44" font-weight="600" fill="#1d1816">${esc(ini)}</text><path d="M24 160h192l-12 12 12 12H24l12-12z" fill="#c9a24a" stroke="#1d1816" stroke-width="3"/><text x="120" y="177" text-anchor="middle" font-family="JetBrains Mono" font-size="${short.length > 20 ? 8.5 : 10}" font-weight="700" letter-spacing="1">${esc(short.toUpperCase())}</text></svg>`;
}

// ---------------- pictures (Isotype-style counts; spec CHANGE 2026-12-11) ----------------
/** n of N small figures, the first n filled, with a mark over each lit one. */
export function heads(of: number, n: number, mark: IconKind | null, cols = 10): string {
  const sz = 12, g = 4, rows = Math.ceil(of / cols), rowH = sz + 14;
  let s = "";
  for (let i = 0; i < of; i++) {
    const x = (i % cols) * (sz + g), y = Math.floor(i / cols) * rowH + 8, on = i < n;
    s += `<circle cx="${x + 6}" cy="${y + 4}" r="4" fill="${on ? "#14161a" : "#fff"}" stroke="#14161a" stroke-width="1.5"/><rect x="${x + 1}" y="${y + 9}" width="10" height="8" fill="${on ? "#14161a" : "#fff"}" stroke="#14161a" stroke-width="1.5"/>`;
    if (on && mark) s += `<rect x="${x + 4}" y="${y - 7}" width="4" height="4" fill="#e8590c"/>`;
  }
  return `<svg viewBox="0 0 ${cols * (sz + g)} ${rows * rowH + 8}" width="${cols * (sz + g)}" class="heads" aria-hidden="true">${s}</svg>`;
}
/** A calendar of nights, n of N shaded with a moon. */
export function nightsCal(of: number, n: number): string {
  let s = "";
  for (let i = 0; i < of; i++) {
    const x = (i % 10) * 15, y = Math.floor(i / 10) * 15, on = i < n;
    s += `<rect x="${x + 1}" y="${y + 1}" width="12" height="12" fill="${on ? "#26304a" : "#fff"}" stroke="#14161a" stroke-width="1.5"/>`;
    if (on) s += `<circle cx="${x + 8}" cy="${y + 6}" r="3" fill="#efe3a8"/><circle cx="${x + 9.5}" cy="${y + 5}" r="2.4" fill="#26304a"/>`;
  }
  return `<svg viewBox="0 0 150 ${Math.ceil(of / 10) * 15 + 2}" width="150" aria-hidden="true">${s}</svg>`;
}
/** Head and shoulders of a person, for small cards. */
export const faceSvg = (role: Role, body: number, u = 2) => `<svg width="${16 * u}" height="${12 * u}" shape-rendering="crispEdges" aria-hidden="true">${sprite(role, body, 0, 0, u)}</svg>`;
