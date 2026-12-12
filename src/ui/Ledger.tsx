// spec: P2-M4-07 — a school's ledger, opened in a panel beside the map (Carson picked layout B):
// people as rows, term weeks as columns, a thermometer per played week, margin notes marked ✎.
import { useEffect, useRef, useState } from "react";
import { notesFor, NOTE_MAX, type Notes } from "../engine/notes";
import { warmthOf } from "../engine/warmth";
import type { Warmth } from "../domain/types";
import { betOn, defaultTarget, MOVE_LABEL, MOVE_TEXT_MAX, MOVES, planOf, reactionTo, WARMTHS, type MoveKind, type Plans } from "../engine/moves";
import { thermoSvg } from "./Thermo";
import type { WeekLog } from "../engine/weeks";
import { Thermo } from "./Thermo";
import { placeTip } from "./tip";
import { shortName } from "./names";
import { account, src, staffOf } from "./world";

type Col = { kind: "played" | "now" | "skipped" | "ahead" | "bet"; weeks: number[] };

/** Played weeks and the week being played get a column each; runs of skipped weeks, and every week still ahead, fold into one. */
export function ledgerColumns(log: WeekLog, playing: number | undefined, total: number): Col[] {
  const kindOf = (n: number): Col["kind"] => (n === playing ? "now" : log.done[n] === "played" ? "played" : log.done[n] === "skipped" ? "skipped" : "ahead");
  const cols: Col[] = [];
  for (let n = 1; n <= total; n++) {
    const k = kindOf(n), prev = cols[cols.length - 1];
    if (prev && prev.kind === k && (k === "skipped" || k === "ahead")) prev.weeks.push(n);
    else cols.push({ kind: k, weeks: [n] });
  }
  return cols;
}

const span = (ws: number[]) => (ws.length === 1 ? `W${ws[0]}` : `W${ws[0]}–${ws[ws.length - 1]}`);
const SUB = { played: "", now: "now", skipped: "skipped", ahead: "ahead", bet: "your bet" } as const;

type LogPlan = (p: { move?: MoveKind; targetId?: string; text?: string; bets: Record<string, Warmth> }) => void;

export function Ledger({ accountId, log, playing, notes, onAddNote, onLight, lit, onOpen, onClose, plans = {}, onLogPlan, opened = false, inline = false, now = new Date() }: {
  accountId: string;
  log: WeekLog;
  /** the week being played, if any */
  playing: number | undefined;
  notes: Notes;
  onAddNote: (personId: string, text: string) => void;
  /** light (or, with null, unlight) a person's home on the map */
  onLight: (personId: string | null) => void;
  /** the home lit right now, if any */
  lit?: string | null;
  onOpen?: () => void;
  onClose: () => void;
  /** spec: P2-M4-08 — moves and bets, by school and week */
  plans?: Plans;
  onLogPlan?: LogPlan;
  /** spec: P2-M4-06 rev 2 — the school has been opened this week: until then this week's thermometers stay empty */
  opened?: boolean;
  /** shown on the school page under the strips, not as a popup over the map */
  inline?: boolean;
  now?: Date;
}) {
  const a = account(accountId);
  const staff = staffOf(accountId).filter((p) => p.role !== "student");
  const total = src.getTerm().weeks.length;
  // spec: P2-M4-08 — once the school is opened this week, the ledger grows next week's column for your bets
  const betWeek = playing !== undefined && opened && playing < total ? playing + 1 : undefined;
  const cols = ledgerColumns(log, playing, total).flatMap((c) => {
    if (betWeek === undefined || c.kind !== "ahead" || !c.weeks.includes(betWeek)) return [c];
    const rest = c.weeks.filter((n) => n !== betWeek);
    return [{ kind: "bet" as const, weeks: [betWeek] }, ...(rest.length ? [{ ...c, weeks: rest }] : [])];
  });
  const plan = playing !== undefined ? planOf(plans, accountId, playing) : undefined;
  const [bets, setBets] = useState<Record<string, Warmth>>({});
  const [move, setMove] = useState<MoveKind | undefined>();
  const [target, setTarget] = useState<string | undefined>();
  const [own, setOwn] = useState("");
  const reaction = playing !== undefined && opened ? reactionTo(src, plans, accountId, playing, now) : undefined;
  const lastPlan = playing !== undefined ? planOf(plans, accountId, playing - 1) : undefined;
  const [writing, setWriting] = useState<string | null>(null);
  // on a narrow screen the ledger scrolls sideways: open it with this week's column in view
  const scroller = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  // move focus into the ledger when it opens, so keyboard and screen-reader users land on it, not 18 homes later
  useEffect(() => { if (!inline) panelRef.current?.querySelector<HTMLElement>(".lhead")?.focus({ preventScroll: true }); }, [inline]);
  const touch = useRef(false);
  const pointer = useRef<string | null>(null);
  useEffect(() => {
    const box = scroller.current, now = box?.querySelector<HTMLElement>("thead th.now");
    if (!box || !now) return;
    const r = now.getBoundingClientRect(), br = box.getBoundingClientRect();
    if (r.right > br.right) box.scrollLeft += r.right - br.right + 4;
  }, []);
  const [draft, setDraft] = useState("");
  const save = () => {
    if (!writing || !draft.trim()) return;
    onAddNote(writing, draft);
    setDraft("");
    setWriting(null);
  };

  return (
    <aside className={`ledger-panel${inline ? " inline" : ""}`} id={inline ? undefined : "ledger-panel"} aria-label={`${a.name} ledger`} ref={panelRef}>
      <div className="lhead" tabIndex={-1}>
        <b className="lbl">[{a.name} · ledger]</b>
        {!inline && <button className="btn sm" aria-label="Close the ledger" onClick={onClose}>×</button>}
      </div>
      <div className="lscroll" ref={scroller}>
        <table className="ledger">
          <colgroup>
            <col className="cwho" />
            {cols.map((c) => <col key={c.weeks[0]} className={`c${c.kind}`} />)}
          </colgroup>
          <thead>
            <tr>
              <th className="who" scope="col"><span className="sr">Person</span></th>
              {cols.map((c) => (
                <th key={c.weeks[0]} scope="col" className={c.kind} data-weeks={c.weeks.join(",")}>
                  {c.kind === "bet" ? <>{span(c.weeks)}<small>your bet</small></> : <>{span(c.weeks)}{SUB[c.kind] && <small>{SUB[c.kind]}</small>}</>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {staff.map((p) => {
              const first = shortName(p.name);
              return (
                <tr key={p.id} data-person={p.id}>
                  <th className="who" scope="row">
                    {/* spec: P2-M4-07 — the house mark lights exactly this person's home on the map */}
                    {!inline && <button className="home-mark" aria-label={`Light ${first}'s home on the map`} aria-pressed={lit === p.id}
                      // a touch fires mouseenter and click together: there the tap toggles instead of hover lighting
                      onPointerDown={(e) => { touch.current = e.pointerType !== "mouse"; pointer.current = e.pointerType; }}
                      onMouseEnter={() => !touch.current && onLight(p.id)} onMouseLeave={() => !touch.current && onLight(null)}
                      // keyboard: focus lights, leaving unlights (a pointer press also focuses: that is handled by hover or the tap)
                      onFocus={() => { if (!pointer.current) onLight(p.id); }} onBlur={() => { if (!pointer.current) onLight(null); pointer.current = null; }}
                      onClick={() => { if (pointer.current === "mouse") return; onLight(lit === p.id ? null : p.id); }}>⌂</button>}
                    <b>{p.name}</b>
                    <small>{p.role}</small>
                  </th>
                  {cols.map((c) => {
                    const n = c.weeks[0]!;
                    if (c.kind === "skipped" || c.kind === "ahead") return <td key={n} className={c.kind} aria-label={`${span(c.weeks)} ${SUB[c.kind]}`} />;
                    if (c.kind === "bet") {
                      const set = plan?.bets[p.id] ?? bets[p.id];
                      return (
                        <td key={n} className="bet" data-week={n}>
                          <span className="betth" aria-hidden="true" dangerouslySetInnerHTML={{ __html: thermoSvg(undefined, set, 0.8, true) }} />
                          {!plan && (
                            <span className="w3" role="group" aria-label={`Your bet on ${first}, week ${n}`}>
                              {WARMTHS.map((w) => (
                                <button key={w} type="button" aria-pressed={bets[p.id] === w} onClick={() => setBets((b) => { const nb = { ...b }; if (nb[p.id] === w) delete nb[p.id]; else nb[p.id] = w; return nb; })}>{w}</button>
                              ))}
                            </span>
                          )}
                          {plan && <small className="betw">{set ?? "no bet"}</small>}
                        </td>
                      );
                    }
                    const ns = notesFor(notes, p.id, n);
                    return (
                      <td key={n} className={c.kind} data-week={n}>
                        <Thermo read={warmthOf(src, p.id, n, now)} who={first} week={n} bet={betOn(plans, accountId, p.id, n)} held={c.kind === "now" && !opened} />
                        {ns.length > 0 && (
                          <span className="nm" tabIndex={0} role="note" onMouseEnter={placeTip} onFocus={placeTip} aria-label={`Margin note, week ${n}: ${ns.map((x) => x.text).join(" / ")}`}>
                            ✎<span className="ev" role="tooltip"><b>Week {n} · your note{ns.length > 1 ? "s" : ""}</b>{ns.map((x, i) => <small key={i}>{x.text}</small>)}</span>
                          </span>
                        )}
                        {c.kind === "now" && (
                          <button className="addnote" aria-label={`Add a margin note for ${first}, week ${n}`} onClick={() => { setWriting(p.id); setDraft(""); }}>+ note</button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {writing && playing && (
        <div className="noteedit">
          <label className="lbl" htmlFor="note-text">Note on {staff.find((p) => p.id === writing)?.name.split(" ")[0]} · week {playing}</label>
          <textarea id="note-text" autoFocus onKeyDown={(e) => { if (e.key === "Escape") { const who = writing; setWriting(null); requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>(`tr[data-person="${who}"] .addnote`)?.focus()); } }} maxLength={NOTE_MAX} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What did you notice?" />
          <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
            <button className="btn sm" onClick={() => setWriting(null)}>Cancel</button>
            <button className="btn sm primary" disabled={!draft.trim()} onClick={save}>Save note</button>
          </div>
        </div>
      )}
      {playing !== undefined && opened && (lastPlan || reaction) && (
        <div className="lreply" role="note">
          <b className="lbl">[Last week's move]</b>
          <p>{lastPlan?.move ? MOVE_LABEL[lastPlan.move] : "Your own move"}{lastPlan?.text ? ` · “${lastPlan.text}”` : ""}</p>
          {reaction ? <p className="reply"><b>{staff.find((x) => x.id === reaction.personId)?.name ?? reaction.personId}:</b> “{reaction.text}”</p> : <p className="note">{lastPlan?.move ? "No reply this week." : "No scripted reply to a move in your own words."}</p>}
        </div>
      )}
      {playing !== undefined && onLogPlan && (
        <div className="lmove">
          <b className="lbl">[Your move · week {playing}]</b>
          {!opened ? (
            <p className="note">Open the school to read this week, then log your move and bets here.</p>
          ) : plan ? (
            <p className="logged">{plan.move ? `${MOVE_LABEL[plan.move]}${plan.move === "wait" ? "" : ` with ${staff.find((x) => x.id === (plan.targetId ?? defaultTarget(src, accountId, plan.move)))?.name ?? "?"}`}` : "Your own move"}{plan.text ? ` · “${plan.text}”` : ""} <small>logged: final</small></p>
          ) : (
            <>
              <div className="moves" role="group" aria-label="Your move">
                {MOVES.map((m) => (
                  <button key={m} type="button" className={`pick${move === m ? " on" : ""}`} aria-pressed={move === m} onClick={() => setMove(move === m ? undefined : m)}>{MOVE_LABEL[m]}</button>
                ))}
                {move && move !== "wait" && move !== "escalate" && (
                  <label className="with">with{" "}
                    <select value={target ?? defaultTarget(src, accountId, move) ?? ""} onChange={(e) => setTarget(e.target.value)} aria-label="Who the move is for">
                      {staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                  </label>
                )}
              </div>
              <div className="ownrow">
                <input className="own" aria-label="Your move in your own words" maxLength={MOVE_TEXT_MAX} value={own} onChange={(e) => setOwn(e.target.value)} placeholder={move ? "add a line in your own words (optional)" : "or write your own move"} />
                <button className="btn primary sm" disabled={!move && !own.trim()} onClick={() => onLogPlan({ move, targetId: move && move !== "wait" ? (move === "escalate" ? defaultTarget(src, accountId, move) : target ?? defaultTarget(src, accountId, move)) : undefined, text: own, bets })}>Log move and bets</button>
              </div>
              <p className="note">{Object.keys(bets).length} of {staff.length} bets set · once logged it's final. Next week your dashed line sits beside what happened. No score.</p>
            </>
          )}
        </div>
      )}
      {onOpen && <button className="btn primary lopen" onClick={onOpen}>Open the school: this week's strips →</button>}
      {!inline && <p className="note lnote"><span className="hov">✎ = your margin note (hover to read). Hover ⌂ to find their home.</span><span className="tch">✎ = your margin note (tap to read). Tap ⌂ to find their home.</span></p>}
    </aside>
  );
}
