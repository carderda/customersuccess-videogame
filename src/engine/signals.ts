// Map signals: what the map can show about a school or a person.
// Only facts already on file (renewal dates, events) show up front; what the player found shows only after they found it.
import { bubbles, type BubbleKind } from "./bubbles";
import type { Game } from "./game";
import type { Source } from "../domain/source";
import type { Account, Event } from "../domain/types";
import { weeksToRenewal } from "./school";

/** Renewal within this many weeks is flagged on the sign. */
export const RENEWAL_SOON_WEEKS = 10;

// spec: P2-M3-01
// spec: P2-M4-03 — counted from the week being played
export function renewalOf(src: Source, a: Account, week: number): { weeks?: number; soon: boolean; label: string } {
  const weeks = weeksToRenewal(src, a, week);
  if (weeks === undefined) return { soon: false, label: "RENEWAL DATE ?" };
  return { weeks, soon: weeks <= RENEWAL_SOON_WEEKS, label: weeks <= 0 ? "RENEWAL DUE" : `RENEWS IN ${weeks} WK` };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-11-20T22:05:00" → "Nov 20" (US style), read straight from the date on file (no time zone shift). */
const dayOf = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

// spec: P2-M3-02
/** Contact on file for a person: their latest support ticket and latest renewal call or email, with one hover line each. */
export function contactOf(src: Source, personId: string): { ticket?: Event; talk?: Event; lines: string[] } {
  const latest = (kinds: string[]) => src.listEvents(personId).filter((e) => kinds.includes(e.kind)).sort((a, b) => b.at.localeCompare(a.at))[0];
  const ticket = latest(["support_ticket"]);
  const talk = latest(["renewal_call", "email"]);
  const lines: string[] = [];
  if (ticket) lines.push(`support ticket · ${dayOf(ticket.at)}: ${ticket.detail}`);
  if (talk) lines.push(`${talk.kind === "email" ? "email" : "renewal call"} · ${dayOf(talk.at)}: ${talk.detail}`);
  return { ...(ticket && { ticket }), ...(talk && { talk }), lines };
}

// spec: P2-M3-03
export const FOUND_ORDER: readonly BubbleKind[] = ["worry", "time", "gap", "ai", "trust", "pride"];

/** The kinds of bubble the player popped at a person whose day is played: at most three, in FOUND_ORDER. Empty before they are played. */
export function foundAt(src: Source, g: Game, personId: string): BubbleKind[] {
  // M4 strips: what the player read there, by the tone of each line they tapped
  if (g.week) {
    if (!g.sweep.visited.has(personId)) return [];
    const TONE_KIND = { cool: "worry", mixed: "trust", warm: "pride" } as const;
    const kinds = new Set<BubbleKind>();
    for (const i of src.listWeekItems(personId)) {
      if (!g.popped.includes(`${personId}|${i.id}`)) continue;
      if (i.kind === "words") kinds.add(TONE_KIND[i.words!.tone]);
      if (i.kind === "survey") kinds.add(i.survey!.score <= 4 ? "worry" : i.survey!.score <= 6 ? "trust" : "pride");
    }
    return FOUND_ORDER.filter((k) => kinds.has(k)).slice(0, 3);
  }
  const day = g.days[personId];
  if (!day) return [];
  const kinds = new Set<BubbleKind>();
  for (const mid of day.path) for (const b of bubbles(src, personId, mid)) if (g.popped.includes(`${personId}|${b.id}`)) kinds.add(b.kind);
  return FOUND_ORDER.filter((k) => kinds.has(k)).slice(0, 3);
}
