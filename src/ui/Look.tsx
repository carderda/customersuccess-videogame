// spec: P2-M1-04 rev 1, P2-M1-03 rev 1 (CHANGE 2026-12-11): pictures instead of sentences, day map, renewal track.
import type { Bubble } from "../engine/bubbles";
import type { TrailStep } from "../engine/day";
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

/** Under each name: the choices this person actually faced, the one taken (inked) and the one not taken (greyed, still named). */
export function ChoiceTrail({ trail, name }: { trail: readonly TrailStep[]; name: string }) {
  if (!trail.length) return null;
  return (
    <ol className="trail" aria-label={`${name}'s choices`}>
      {trail.map((s) => {
        const took = s.options.find((o) => o.id === s.chosen);
        const not = s.options.filter((o) => o.id !== s.chosen);
        return (
          <li key={s.momentId} className={s.state}>
            <span className="tm">{s.time.replace(" pm", "").replace(" am", "")}</span>
            {s.state === "now" ? (
              <span className="nw">● now</span>
            ) : (
              <span className="opts">
                {took && <span className="took" title={took.label}><Svg inline html={lineIcon(took.icon, 13)} />{took.short}</span>}
                {s.options.length > 1 && not.map((o) => <span key={o.id} className="not" title={o.label}>┄ {o.short}</span>)}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Weeks to renewal, with what the player has found at this school so far. Information, not a score. */
export function RenewalTrack({ a, weeks, signals }: { a: Account; weeks: number | undefined; signals: { worries: number; gaps: number } }) {
  const w = weeks;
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
