// spec: P2-M4-06 — the warmth thermometer: tube fill cool blue, amber or warm orange; a grey "?" bulb means no evidence.
// Hover or focus shows the evidence behind it, so it is never a bare verdict.
import type { Warmth } from "../domain/types";
import type { WarmthRead } from "../engine/warmth";
import { placeTip } from "./tip";

const FILL: Record<Warmth, string> = { cool: "#4a7fb5", mixed: "#d99a2b", warm: "#e8590c" };
const LEVEL: Record<Warmth, number> = { cool: 0.3, mixed: 0.6, warm: 0.92 };

export function thermoSvg(w: Warmth | undefined, bet?: Warmth, scale = 1): string {
  const s = scale, tx = 9 * s, tw = 8 * s, top = 3 * s, bot = 36 * s, W = 26 * s, H = 50 * s;
  let out = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect x="${tx}" y="${top}" width="${tw}" height="${bot - top}" rx="${4 * s}" fill="#fff" stroke="#14161a" stroke-width="1.6"/>`;
  if (w) {
    const y = bot - (bot - top) * LEVEL[w];
    out += `<rect class="fill" data-warmth="${w}" x="${tx + 2 * s}" y="${y}" width="${tw - 4 * s}" height="${bot - y + 3 * s}" fill="${FILL[w]}"/><circle cx="${tx + tw / 2}" cy="${bot + 6 * s}" r="${6.5 * s}" fill="${FILL[w]}" stroke="#14161a" stroke-width="1.6"/>`;
  } else {
    out += `<circle cx="${tx + tw / 2}" cy="${bot + 6 * s}" r="${6.5 * s}" fill="#e4e2da" stroke="#9a978a" stroke-width="1.6"/><text x="${tx + tw / 2}" y="${bot + 9.5 * s}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${9 * s}" font-weight="700" fill="#6b685d">?</text>`;
  }
  if (bet) {
    const y = bot - (bot - top) * LEVEL[bet];
    out += `<path class="bet" d="M${tx - 5 * s} ${y} H${tx + tw + 5 * s}" stroke="#14161a" stroke-width="2" stroke-dasharray="3 2"/>`;
  }
  return out + "</svg>";
}

export const warmthWord = (w: Warmth | undefined) => w ?? "no evidence";

/** A focusable thermometer; its evidence opens on hover or focus. */
export function Thermo({ read, who, week }: { read: WarmthRead; who: string; week: number }) {
  const label = `${who}, week ${week}: ${warmthWord(read.warmth)}`;
  return (
    <span className="thermo" tabIndex={0} role="img" aria-label={`${label}. ${read.evidence.map((e) => e.text).join(". ")}`} data-warmth={read.warmth ?? "none"} onMouseEnter={placeTip} onFocus={placeTip}>
      <span dangerouslySetInnerHTML={{ __html: thermoSvg(read.warmth) }} />
      <span className="ev" role="tooltip">
        <b>{label}</b>
        {read.evidence.length ? read.evidence.map((e, i) => <small key={i}>{e.text}</small>) : <small>No logins and nothing said this week.</small>}
      </span>
    </span>
  );
}
