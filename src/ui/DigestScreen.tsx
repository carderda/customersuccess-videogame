import { useMemo, useState } from "react";
import type { Notes } from "../engine/notes";
import { buildDigest, toMarkdown, type Insight } from "../engine/digest";
import type { Game } from "../engine/game";
import { iconSvg, lineIcon } from "./art";
import { Svg } from "./Svg";
import { src } from "./world";


function MiniGrid({ i }: { i: Insight }) {
  const rows = i.proof!.rows;
  const c = 9, gap = 2;
  let s = "";
  rows.forEach((r, y) => r.lit.forEach((on, x) => (s += `<rect x="${x * (c + gap) + 1}" y="${y * (6 + gap) + 1}" width="${c}" height="6" fill="${on ? "#14161a" : "#fff"}" stroke="#14161a" stroke-width="1"/>`)));
  return <Svg html={`<svg width="${3 * (c + gap) + 1}" height="${rows.length * 8 + 1}" shape-rendering="crispEdges">${s}</svg>`} />;
}

export function DigestScreen({ g, notes = {}, onRestart, restartLabel = "New sweep" }: { g: Game; notes?: Notes; onRestart: () => void; restartLabel?: string }) {
  const d = useMemo(() => buildDigest(src, g, notes), [g, notes]);
  const md = useMemo(() => toMarkdown(d), [d]);
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = `sweep-digest-${d.lens.toLowerCase().replace(/\s+/g, "-")}.md`;
    a.click();
    // revoking straight after click can cancel the download in some browsers
    const href = a.href;
    setTimeout(() => URL.revokeObjectURL(href), 30_000);
  };

  return (
    <section className="dir">
      <div className="legend lbl">[Digest · {d.lens} sweep]</div>
      <p className="sub">What to do next, what the data couldn't tell you, and the patterns worth sharing with the team. Nothing here is written back to anyone's profile.</p>
      <div className="boxes">
        <div className="box">
          <span className="legend2 lbl">[Actions · ranked by risk × leverage]</span>
          {d.actions.map((a, n) => (
            <div key={a.id} className="act">
              <span className="n">{n + 1}</span>
              <div>
                {a.text}
                <div className="meta">{a.people.length} {a.people.length === 1 ? "person" : "people"} · {a.riskMix} risk · from “{a.from.label}”</div>
              </div>
            </div>
          ))}
          {d.actions.length === 0 && <div className="note">No actions: nothing was kept and no gaps were met.</div>}
        </div>
        <div className="box">
          <span className="legend2 lbl">[Gaps you met · {d.gaps.length}]</span>
          {d.gaps.map((x) => (
            <div key={x.id} className="gapc"><Svg inline html={iconSvg("gap", 2, "#8a8778")} />{x.question}</div>
          ))}
          {d.gaps.length === 0 && <div className="note">You didn't tap any “?” bubbles.</div>}
          {d.unvisited.length > 0 && (
            <div className="unv">
              <span className="cap">Schools not visited · {d.unvisited.length}</span>
              {d.unvisited.map((u) => <div key={u.id} className="note">{u.name}</div>)}
            </div>
          )}
        </div>
        <div className="box">
          <span className="legend2 lbl">[Team insights · {d.insights.length}]</span>
          {d.insights.map((i) => (
            <div key={i.id} className="ins">
              <div>
                <b>{i.text}</b>
                <span className={`tag${i.source === "game-suggested" ? " game" : ""}`}>{i.source === "you-noticed" ? "you noticed" : "game-suggested"}</span>
                <div className="note">{i.chapter}</div>
              </div>
              {i.proof && (
                <button className="proof" aria-expanded={open === i.id} title="Show the proof" onClick={() => setOpen(open === i.id ? null : i.id)}>
                  <MiniGrid i={i} />
                </button>
              )}
              {i.proof && open === i.id && (
                <div className="proofbig">
                  <table>
                    <thead><tr><th /><th>1</th><th>2</th><th>3</th></tr></thead>
                    <tbody>
                      {i.proof.rows.map((r) => (
                        <tr key={r.personId}><td>{r.name}</td>{r.lit.map((on, k) => <td key={k}><div className={`cellx${on ? " on" : ""}`} /></td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="foot" style={{ gap: 12 }}>
        <button className="btn" onClick={onRestart}>{restartLabel}</button>
        <button className="btn" onClick={() => { const c = navigator.clipboard; if (!c) return setCopied("failed"); c.writeText(md).then(() => setCopied("yes"), () => setCopied("failed")); }}><Svg inline html={lineIcon("copy", 18)} />{copied === "yes" ? "Copied" : copied === "failed" ? "Copy failed: use Download" : "Copy markdown"}</button>
        <button className="btn primary" onClick={download}><Svg inline html={lineIcon("down", 18)} />Download markdown</button>
      </div>
    </section>
  );
}
