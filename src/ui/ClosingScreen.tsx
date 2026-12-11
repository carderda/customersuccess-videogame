// spec: P2-M2-05
// The town sweep's ending: your own words first; only then the game's suggestions, among the people you played.
import { useState } from "react";
import { decideClosing, submitClosingNote, type Game } from "../engine/game";
import { proposalsOf } from "../engine/noticing";
import { chapterLabel } from "../engine/sweep";
import { clockLabel } from "../engine/town";
import { lineIcon } from "./art";
import { Svg } from "./Svg";
import { person, src } from "./world";

export function ClosingScreen({ g, update, onBack, onDigest }: { g: Game; update: (fn: (g: Game) => Game) => void; onBack: () => void; onDigest: () => void }) {
  const [draft, setDraft] = useState("");
  const closing = g.closing;
  const groups = closing ? closing.groups.filter((n) => proposalsOf(n).length > 0) : [];
  const first = (id: string) => person(id).name.split(" ")[0];
  return (
    <section className="dir">
      <div className="legend lbl">[Closing note · {g.sweep.visited.size} people played]</div>
      {g.pins.length > 0 && (
        <div className="tpins" style={{ marginBottom: 18 }}>
          <span className="lbl">[Your pins]</span>
          {g.pins.map((p) => <div key={p.id} className="pin"><b>{clockLabel(p.at)}</b>{p.text}</div>)}
        </div>
      )}
      <div className="notice">
        <div>
          <div className="lbl" style={{ marginBottom: 8 }}>[1 · What did you notice?]</div>
          {closing ? (
            <>
              <div className="said">{closing.note}</div>
              <div className="note" style={{ marginTop: 8 }}>Submitted · the game's suggestions are unlocked</div>
            </>
          ) : (
            <>
              <textarea aria-label="What did you notice?" maxLength={600} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Across the people you played, what stands out to you?" />
              <div className="row" style={{ marginTop: 8, justifyContent: "space-between" }}>
                <span className="note">Your words first. No hints until you submit.</span>
                <span className="row">
                  <button className="btn" onClick={onBack}>← Back to the map</button>
                  <button className="btn primary" disabled={!draft.trim()} onClick={() => update((cur) => submitClosingNote(cur, src, draft))}><Svg inline html={lineIcon("check")} /> Submit</button>
                </span>
              </div>
            </>
          )}
        </div>
        <div>
          <div className="lbl" style={{ marginBottom: 8 }}>[2 · The game suggests]</div>
          {!closing && <div className="note">Locked until you submit what you noticed.</div>}
          {closing && groups.length === 0 && <div className="note">Nothing shared stands out among the people you played.</div>}
          {groups.map((n) => (
            <div key={n.chapter.id} className="pgroup">
              <div className="cap" style={{ margin: "6px 0" }}>{chapterLabel(n.chapter)}</div>
              {proposalsOf(n).map((p) => {
                const d = n.decisions?.[p.id];
                return (
                  <div key={p.id} className="prop">
                    <div className="lab">
                      <b>{p.label}</b>
                      <small>{p.holders.length} of {p.of} {p.role}s you played · {p.holders.map(first).join(", ")}</small>
                    </div>
                    <span className="row" style={{ flexWrap: "nowrap", gap: 6 }}>
                      <button className={`btn${d === "keep" ? " on" : ""}`} aria-pressed={d === "keep"} onClick={() => update((cur) => decideClosing(cur, n.chapter.id, p.id, "keep"))}><Svg inline html={lineIcon("check", 16)} />Keep</button>
                      <button className={`btn${d === "drop" ? " on" : ""}`} aria-pressed={d === "drop"} onClick={() => update((cur) => decideClosing(cur, n.chapter.id, p.id, "drop"))}><Svg inline html={lineIcon("x", 16)} />Drop</button>
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {closing && (
        <div className="foot">
          <button className="btn primary" onClick={onDigest}>See the digest <Svg inline html={lineIcon("arrow", 18)} /></button>
        </div>
      )}
    </section>
  );
}
