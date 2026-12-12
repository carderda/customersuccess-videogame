// spec: P2-M4-11 — the weekly digest as a routing memo (Carson picked B): one column that reads like the markdown
// you send, each section stamped with its readers, and a filter that previews one reader's copy.
import { useMemo, useState } from "react";
import type { Plans } from "../engine/moves";
import type { Notes } from "../engine/notes";
import { READER_LABEL, ROUTE, SECTION_TITLE, TASK_WORD, weeklyDigest, weeklyMarkdown, type Reader, type SectionId } from "../engine/weeklyDigest";
import { thermoSvg } from "./Thermo";
import { src } from "./world";
import { shortName } from "./names";

const READERS: readonly Reader[] = ["me", "cs", "product"];
const STAMP: Record<Reader, string> = { me: "ME", cs: "CS", product: "PRODUCT" };

export function DigestScreen({ week, plans, notes, read, onRead, onRestart, restartLabel, now: nowIn }: {
  week: number;
  plans: Plans;
  notes: Notes;
  /** the player's read of the week, once submitted */
  read?: string;
  onRead: (text: string) => void;
  onRestart: () => void;
  restartLabel: string;
  now?: Date;
}) {
  const [now] = useState(() => nowIn ?? new Date());
  const d = useMemo(() => weeklyDigest(src, week, plans, notes, read, now), [week, plans, notes, read, now]);
  const [reader, setReader] = useState<Reader | "all">("all");
  const md = useMemo(() => weeklyMarkdown(d, reader, now), [d, reader, now]);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = `weekly-digest-week-${week}${reader === "all" ? "" : `-${reader}`}.md`;
    a.click();
    const href = a.href;
    setTimeout(() => URL.revokeObjectURL(href), 30_000);
  };
  const shown = (id: SectionId) => reader === "all" || ROUTE[id].includes(reader);
  // a plain function, not a component: a component made inside render would remount (and drop the textarea's focus) on every keystroke
  const row = (id: SectionId, children: React.ReactNode) =>
    shown(id) ? (
      <div className="mrow" data-section={id}>
        <div className="route" aria-label={`For: ${ROUTE[id].map((r) => READER_LABEL[r]).join(", ")}`}>
          {READERS.map((r) => <i key={r} className={ROUTE[id].includes(r) ? "" : "off"}>{STAMP[r]}</i>)}
        </div>
        <div className="mbody"><h3 className="lbl">{SECTION_TITLE[id]}</h3>{children}</div>
      </div>
    ) : null;

  return (
    <section className="dir digest">
      <div className="legend lbl">[Weekly digest · week {week}]</div>
      <div className="filter" role="group" aria-label="Preview one reader's copy">
        <button className={`pick${reader === "all" ? " on" : ""}`} aria-pressed={reader === "all"} onClick={() => setReader("all")}>Everyone</button>
        {READERS.map((r) => <button key={r} className={`pick${reader === r ? " on" : ""}`} aria-pressed={reader === r} onClick={() => setReader(r)}>{READER_LABEL[r]}</button>)}
      </div>
      <div className="memo">
        <div className="mh">
          <span>WEEK</span><b>{week} · {d.dates}</b>
          <span>FROM</span><b>you, CSM for {src.listAccounts().length} schools</b>
        </div>
        {row("read", <>
          {read ? (
            <p className="read">{read}</p>
          ) : (
            <div className="readbox">
              <label htmlFor="read-text" className="note">Your words first: what stood out this week? The game's patterns unlock once you submit.</label>
              <textarea id="read-text" value={draft} maxLength={1200} onChange={(e) => setDraft(e.target.value)} placeholder="Across the schools you read, what stands out to you?" />
              <button className="btn primary sm" disabled={!draft.trim()} onClick={() => onRead(draft.trim())}>Submit</button>
            </div>
          )}
        </>)}
        {row("since", <>
          {d.since.length ? (
            <table className="since"><tbody>
              {d.since.map((s) => (
                <tr key={s.personId} data-person={s.personId}>
                  <th scope="row">{s.name}<small>{s.school}</small></th>
                  <td aria-label={`you expected ${s.bet}, it was ${s.actual ?? "no evidence"}`}>
                    <span dangerouslySetInnerHTML={{ __html: thermoSvg(undefined, s.bet, 0.7, true) }} /> → <span dangerouslySetInnerHTML={{ __html: thermoSvg(s.actual, undefined, 0.7) }} />
                  </td>
                  <td>{s.actual === s.bet ? "as you expected" : `you expected ${s.bet}, it was ${s.actual ?? "no evidence"}`}: {s.reason}</td>
                </tr>
              ))}
            </tbody></table>
          ) : <p className="note">No bets from last week.</p>}
        </>)}
        {row("off", <>
          {d.off.length ? (
            <ul>{d.off.map((s) => <li key={s.accountId}><b>{s.school}</b>: {s.tasks.map((t) => `${TASK_WORD[t.type]} (${t.people.map(shortName).join(", ")}): ${t.blocker ?? "blocker ?"}`).join(" · ")}</li>)}</ul>
          ) : <p className="note">Everything this week was done on the platform.</p>}
        </>)}
        {row("patterns", <>
          {read ? (
            d.patterns.length === 0 ? <p className="note">No pattern holds for most of its group yet.</p> : <ul>{d.patterns.map((p) => <li key={p.id} data-pattern={p.id}>{p.claim}: <b>{p.holds} of {p.of}</b> in the group, {p.of - p.holds} counter-example{p.of - p.holds === 1 ? "" : "s"}{p.counter.length ? ` (${p.counter.join(", ")})` : ""}; base rate <b>{p.baseHolds} of {p.baseOf}</b> elsewhere</li>)}</ul>
          ) : <p className="lock">Locked until you submit your read.</p>}
        </>)}
        {row("next", <>
          <ul>
            {d.moves.map((m) => <li key={m.accountId}><b>{m.school}</b>: {m.text ?? <span className="note">no move logged</span>}</li>)}
            {d.gaps.map((g) => <li key={g.question} className="gap">{g.question} <span className="note">{g.who.join(", ")}</span></li>)}
          </ul>
        </>)}
        {d.notes.length > 0 && row("notes", <><ul>{d.notes.map((n, i) => <li key={i}><b>{n.name}</b>: {n.text}</li>)}</ul></>)}
      </div>
      <div className="row dfoot">
        <button className="btn" onClick={() => navigator.clipboard?.writeText(md).then(() => setCopied("yes"), () => setCopied("failed"))}>{copied === "yes" ? "Copied" : copied === "failed" ? "Copy failed: use Download" : "Copy markdown"}</button>
        <button className="btn" onClick={download}>Download markdown (week {week}{reader === "all" ? "" : `, ${READER_LABEL[reader]}`})</button>
        <button className="btn primary" onClick={onRestart}>{restartLabel}</button>
      </div>
    </section>
  );
}
