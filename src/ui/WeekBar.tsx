// spec: P2-M4-02 — the weeks scrubber above the map: played weeks are locked, missed weeks are caught up or skipped, future weeks are shut.
import { useEffect, useRef, useState } from "react";
import { offeredWeeks, type WeekLog } from "../engine/weeks";
import { src } from "./world";
import { canFinish, type Game } from "../engine/game";
import { progress } from "../engine/sweep";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayOf = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

export function WeekBar({ log, current, started, onChoose, g, onFinish }: {
  log: WeekLog;
  /** the newest released week (from today's date) */
  current: number;
  /** something has been played in the open week, so it can't be swapped */
  started: boolean;
  onChoose: (week: number) => void;
  /** the week's game: its progress shows beside Finish */
  g?: Game;
  /** spec: P2-M4-09 — Finish sits on the week bar, on screen without scrolling at 1280x800 */
  onFinish?: () => void;
}) {
  const term = src.getTerm();
  const offered = offeredWeeks(log, current);
  const [confirm, setConfirm] = useState<number | null>(null);
  // the week got under way while the confirm was open (a margin note): the offer no longer stands
  useEffect(() => { if (started) setConfirm(null); }, [started]);
  // on a phone the row scrolls: keep the week being played in view
  const rowRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    rowRef.current?.querySelector<HTMLElement>(".wk.playing")?.scrollIntoView?.({ block: "nearest", inline: "start" });
  }, [log.playing]);
  const firstMissed = offered[0];
  const next = term.weeks.find((w) => w.n === current + 1);
  return (
    <section className="weeks" aria-label="Weeks of the term">
      <div className="legend lbl">[{term.name} · {current < 1 ? `starts ${dayOf(term.weeks[0]!.start)}` : `week ${log.playing ?? current} of ${term.weeks.length}`}]</div>
      {g && onFinish && log.playing !== undefined && (
        <div className="wkfinish">
          <div className="bar" role="progressbar" aria-label="Teachers and admins seen" aria-valuenow={progress(g.sweep)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress(g.sweep)}%` }} /></div>
          <span className="note">{g.sweep.visited.size} of {Object.keys(g.roles).length} seen · {progress(g.sweep)}%</span>
          <button className="btn primary sm" disabled={!canFinish(g)} title={canFinish(g) ? "Write your read and see the weekly digest" : "Open at least one school first"} onClick={onFinish}>Finish the week →</button>
        </div>
      )}
      <ol className="wkrow" ref={rowRef}>
        {term.weeks.map((w) => {
          const done = log.done[w.n];
          const state = done ?? (w.n === log.playing ? "playing" : w.n > current ? "future" : offered.includes(w.n) ? "open" : "future");
          const canPick = state === "open" && !started;
          const why =
            state === "played" ? "played: locked" :
            state === "skipped" ? "skipped: stays skipped" :
            state === "playing" ? (started ? "playing now" : "playing now · nothing played yet") :
            state === "future" ? `opens Mon ${dayOf(w.start)}` :
            started ? `finish week ${log.playing} first` : firstMissed !== undefined && w.n > firstMissed ? `skip ahead to week ${w.n}` : `play week ${w.n}`;
          return (
            <li key={w.n} className={`wk ${state}`} data-week={w.n} data-state={state}>
              {w.n === 9 && <span className="brk" aria-hidden="true">winter break</span>}
              <button type="button" disabled={!canPick} aria-label={`Week ${w.n}, ${dayOf(w.start)}: ${why}`} title={why} onClick={() => setConfirm(w.n)}>
                <b>W{w.n}</b>
                <small>{dayOf(w.start)}</small>
                <i>{state === "played" ? "✓ played" : state === "skipped" ? "skipped" : state === "playing" ? "playing" : state === "open" ? "open" : "—"}</i>
              </button>
            </li>
          );
        })}
      </ol>
      {confirm !== null && (() => {
        // every offered week before the one picked gets skipped, whether or not a week is open now
        const from = offered[0] ?? confirm, to = confirm - 1;
        const skipping = confirm > from;
        return (
          <div className="wkconfirm" role="dialog" aria-label="Change week">
            <p>{skipping ? `Skip ${from === to ? `week ${from}` : `weeks ${from}–${to}`} and play week ${confirm}? Skipped weeks stay skipped.` : `Play week ${confirm}?`}</p>
            <button className="btn primary" onClick={() => { onChoose(confirm); setConfirm(null); }}>{skipping ? "Skip ahead" : "Play it"}</button>
            <button className="btn" onClick={() => setConfirm(null)}>Cancel</button>
          </div>
        );
      })()}
      {current < 1 && <p className="note" role="status">The term starts Mon {dayOf(term.weeks[0]!.start)}. Nothing to play yet.</p>}
      {log.playing === undefined && current >= 1 && (
        <p className="note" role="status">
          {offered.length
            ? `New: week${offered.length > 1 ? "s" : ""} ${offered.join(", ")} ${offered.length > 1 ? "are" : "is"} out. Pick one above to play it.`
            : `You're caught up. ${next ? `Week ${next.n} opens Mon ${dayOf(next.start)}.` : "The term is over."}`}
        </p>
      )}
    </section>
  );
}
