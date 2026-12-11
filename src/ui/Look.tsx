// spec: P2-M1-04 rev 1, P2-M1-03 rev 1 (CHANGE 2026-12-11): pictures instead of sentences, day map, renewal track.
import type { Bubble } from "../engine/bubbles";
import type { DayMap } from "../engine/day";
import type { Account } from "../domain/types";
import { bodyOf, faceSvg, heads, iconSvg, lineIcon, nightsCal, type IconKind } from "./art";
import { Svg } from "./Svg";
import { confDots, crestFor, person } from "./world";

function evidenceLine(b: Bubble): string {
  const sources = [...new Set(b.evidence.map((f) => f.source))].join(", ");
  return `${b.evidence.length > 1 ? `${b.evidence.length} records · ` : ""}${sources} · conf ${confDots(b.confidence!)}`;
}

/** The exact words behind a picture: what a screen reader reads, and what hover or focus shows. */
export function wordsOf(b: Bubble): { said: string; meta: string } {
  return b.gap ? { said: b.gap.question, meta: "gap · nothing in the data says · logged" } : { said: `“${b.thought}”`, meta: `↳ ${evidenceLine(b)}` };
}

function pictureMarkup(b: Bubble, personId: string): string {
  const p = b.picture!;
  const role = person(personId).role;
  switch (p.kind) {
    case "count": return `<span class="pp"><span class="spk">${iconSvg(b.kind as IconKind, 2)}</span>${heads(p.of, p.n, b.kind === "ai" ? "ai" : null, p.of > 12 ? 10 : 6)}</span>`;
    case "nights": return `<span class="pp"><span class="spk">${iconSvg("time", 2)}</span>${nightsCal(p.of, p.n)}</span>`;
    case "parents": return `<span class="pp">${faceSvg("admin", 6)}${faceSvg("admin", 3)}<span class="spk">${iconSvg("ai", 2)}</span></span>`;
    case "unknown": return `<span class="pp">${iconSvg("gap", 3, "#8a8778")}${iconSvg(p.about as IconKind, 2, "#8a8778")}</span>`;
    default: return `<span class="pp">${faceSvg(role === "student" ? "teacher" : role, bodyOf(personId))}<span class="spk">${iconSvg(b.kind as IconKind, 2)}</span></span>`;
  }
}

/** A picture card. The words sit one hover or keyboard focus away. */
export function PictureCard({ b, personId }: { b: Bubble; personId: string }) {
  const w = wordsOf(b);
  return (
    <button type="button" className={`pic${b.gap ? " dash" : ""}`} aria-label={`${w.said} ${w.meta}`} data-kind={b.kind}>
      <Svg inline html={pictureMarkup(b, personId)} />
      <span className="tip" aria-hidden="true"><b>{w.said}</b><span className="ev2">{w.meta}</span></span>
    </button>
  );
}

/** The person's day as a small map: ink = seen, accent = now, dashed = not seen. */
export function DayMapSvg({ map }: { map: DayMap }) {
  const X = [8, 58, 108], pos = (id: string) => {
    const n = map.nodes.find((x) => x.id === id)!;
    const rows = map.nodes.filter((x) => x.slot === n.slot).length;
    return { x: X[n.slot]!, y: rows === 1 ? 26 : n.row === 0 ? 10 : 42 };
  };
  const seen = map.nodes.filter((n) => n.state !== "unseen").length;
  let s = "";
  for (const e of map.edges) {
    const a = pos(e.from), b = pos(e.to);
    s += `<path d="M${a.x + 7} ${a.y}C${a.x + 30} ${a.y},${b.x - 23} ${b.y},${b.x - 7} ${b.y}" fill="none" stroke="${e.taken ? "#14161a" : "#c2beb0"}" stroke-width="${e.taken ? 3 : 1.5}"${e.taken ? "" : ' stroke-dasharray="3 3"'}/>`;
  }
  for (const n of map.nodes) {
    const { x, y } = pos(n.id);
    const fill = n.state === "seen" ? "#14161a" : n.state === "now" ? "#e8590c" : "#fff";
    s += `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" fill="${fill}" stroke="${n.state === "unseen" ? "#b9b5a6" : "#14161a"}" stroke-width="2"${n.state === "unseen" ? ' stroke-dasharray="3 2"' : ""}/>`;
  }
  return (
    <span className="daymap" role="img" aria-label={`Day map: ${seen} of 3 moments seen`}>
      <Svg inline html={`<svg viewBox="0 0 116 52" width="116" height="52">${s}</svg>`} />
    </span>
  );
}

/** Weeks to renewal, with what the player has found at this school so far. Information, not a score. */
export function RenewalTrack({ a, signals }: { a: Account; signals: { worries: number; gaps: number } }) {
  const w = a.renewalInWeeks;
  return (
    <div className="trk" data-account={a.id}>
      <span className="cr"><Svg inline html={crestFor(a)} /></span>
      <div>
        <div className="nm2">{a.name}</div>
        {w === undefined ? (
          <div className="wk">renewal date not on file</div>
        ) : (
          <div className="sq2" role="img" aria-label={`${w} weeks to renewal`}>
            {Array.from({ length: w }, (_, i) => <span key={i} className={i === w - 1 ? "end" : ""} />)}
            <em>{w} wks to renewal</em>
          </div>
        )}
        <div className="sig">
          <span title="worries found"><Svg inline html={iconSvg("worry", 2)} />×{signals.worries}<span className="sr"> worries found</span></span>
          <span title="gaps met"><Svg inline html={iconSvg("gap", 2, "#8a8778")} />×{signals.gaps}<span className="sr"> gaps met</span></span>
        </div>
      </div>
    </div>
  );
}

export const choiceIcon = (k: string) => lineIcon(k, 24);
