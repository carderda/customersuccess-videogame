// spec: P2-M2-04 rev 1 — the run survives a reload: the game and the screen are saved to localStorage.
import type { Game } from "./engine/game";
import type { WeekLog } from "./engine/weeks";
import type { Notes } from "./engine/notes";

export type View = { kind: "map" } | { kind: "school"; accountId: string } | { kind: "closing" } | { kind: "digest" };

const KEY = "sweep-save";
/** Bump when Game's shape changes: older saves are then ignored and cleared. */
const VERSION = 3;

export function saveGame(game: Game, view: View, log: WeekLog, notes: Notes = {}): void {
  try {
    // sweep.visited is a Set: stored as an array
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, view, log, notes, game: { ...game, sweep: { ...game.sweep, visited: [...game.sweep.visited] } } }));
  } catch {
    // storage full or blocked: play on without saving
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** The saved game and screen, or undefined (and the save cleared) if it is missing, unreadable or from an older shape. */
export function loadGame(): { game: Game; view: View; log: WeekLog; notes: Notes } | undefined {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return undefined;
  }
  if (raw === null) return undefined;
  try {
    const s: unknown = JSON.parse(raw);
    if (!isObj(s) || s.v !== VERSION || !isObj(s.game) || !isObj(s.view) || !isObj(s.log) || !isObj(s.log.done)) throw new Error("older shape");
    const lg = s.log as Record<string, unknown>;
    const notesOk = isObj(s.notes) && Object.values(s.notes).every((ns) => Array.isArray(ns) && ns.every((n) => isObj(n) && typeof n.text === "string" && typeof n.at === "string"));
    if (!notesOk) throw new Error("older shape");
    if (!(lg.playing === undefined || typeof lg.playing === "number") || !Object.values(lg.done as object).every((v) => v === "played" || v === "skipped")) throw new Error("older shape");
    const g = s.game, sw = g.sweep, view = s.view;
    const ok =
      typeof g.lens === "string" && isObj(sw) && Array.isArray(sw.chapters) && Array.isArray(sw.visited) && isObj(g.roles) && isObj(g.days) &&
      Array.isArray(g.popped) && Array.isArray(g.gapsMet) && isObj(g.noticings) && Array.isArray(g.pins) &&
      ["map", "school", "closing", "digest"].includes(view.kind as string) && (view.kind !== "school" || typeof view.accountId === "string");
    if (!ok) throw new Error("older shape");
    const game = { ...g, sweep: { ...sw, visited: new Set(sw.visited as string[]) } } as unknown as Game;
    return { game, view: view as View, log: s.log as unknown as WeekLog, notes: s.notes as unknown as Notes };
  } catch {
    clearSave();
    return undefined;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}
