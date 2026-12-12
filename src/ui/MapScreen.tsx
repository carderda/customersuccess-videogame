// spec: P2-M2-01, P2-M2-02, P2-M2-03, P2-M2-04, P2-M4-07
// The living town: the hub of the town sweep. A clock you drag or play, every school and staff home; a school opens its ledger beside the map.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { riskFor, type Game } from "../engine/game";
import type { MoveKind, Plans } from "../engine/moves";
import type { Warmth } from "../domain/types";
import { isUnderstood } from "../engine/weekly";
import type { Notes } from "../engine/notes";
import type { WeekLog } from "../engine/weeks";
import { Ledger } from "./Ledger";
import { factLines } from "./SchoolFacts";
import { progress } from "../engine/sweep";
import { clockLabel, commuteAt, DAY_END, DAY_START, lateEvidence, nightAt, residentOf, statusAt, type Status } from "../engine/town";
import { bodyOf, icon, lineIcon, sprite } from "./art";
import { contactOf, foundAt, renewalOf } from "../engine/signals";
import { areaLabelsSvg, fireSvg, highwaySvg, landSvg, roadsSvg, smokeSvg, uteSvg, wrapName } from "./mapArt";
import { Svg } from "./Svg";
import { along, MAP_H, MAP_W, placeTown } from "./townLayout";
import { account, confDots, mapFacadeFor, person, src, TYPE_WORD } from "./world";

type Label = "none" | "risk" | "type";
const STATUS_WORD: Record<Status, string> = { school: "at school", commute: "on the way", home: "home", late: "still working at home", asleep: "asleep" };
const RISK_WORD = { high: "high risk", medium: "medium risk", low: "low risk" } as const;
const UTES = ["#c2412d", "#2f5d8a", "#e0b43a", "#4f7a3a"];

/** A tooltip for one home or school: its words are worked out at render time, so they follow the clock.
 *  `y` is the point just above the thing; `below` the point just under it, used near the top edge. */
type Tip = { kind: "home" | "school"; id: string; x: number; y: number; below: number } | null;

export function MapScreen({ g, onOpen, t, setT, log, notes, onAddNote, canOpen, plans = {}, onLogPlan }: {
  g: Game;
  /** open a school's page of strips */
  onOpen: (accountId: string) => void;
  /** a school's page can be opened (a week is being played) */
  canOpen: boolean;
  log: WeekLog;
  notes: Notes;
  onAddNote: (personId: string, text: string) => void;
  /** spec: P2-M4-08 — moves and bets, logged from the ledger */
  plans?: Plans;
  onLogPlan?: (accountId: string, p: { move?: MoveKind; targetId?: string; text?: string; bets: Record<string, Warmth> }) => void;
  /** the clock lives in App so it survives a visit to a school's page */
  t: number;
  setT: (t: number | ((t: number) => number)) => void;
}) {
  const town = useMemo(() => placeTown(src), []);
  const land = useMemo(() => landSvg() + roadsSvg(town), [town]);
  // drawn once: the clock only moves people, windows and the dusk, never these
  const hwy = useMemo(() => highwaySvg(), []);
  const areaLabels = useMemo(() => areaLabelsSvg(), []);
  const facades = useMemo(() => Object.fromEntries(src.listAccounts().map((a) => [a.id, mapFacadeFor(a)])), []);
  const [playing, setPlaying] = useState(false);
  const [label, setLabel] = useState<Label>("none");
  const [tip, setTip] = useState<Tip>(null);
  // spec: P2-M4-07 — the school whose ledger is open beside the map, and the home its ⌂ lights
  const [ledgerOf, setLedgerOf] = useState<string | null>(null);
  // the ledger pops up over the half of the map away from the school, so the school stays in sight
  const [ledgerSide, setLedgerSide] = useState<"left" | "right">("right");
  // the school that opened the ledger: focus goes back to it when the ledger closes
  const opener = useRef<HTMLElement | SVGElement | null>(null);
  const openLedger = (id: string, el: Element) => {
    opener.current = el as SVGElement;
    setTip(null); // the school's hover card would sit under the ledger (and stick after a tap on touch)
    const r = el.getBoundingClientRect(), box = boxRef.current?.getBoundingClientRect();
    setLedgerSide(box && r.left + r.width / 2 > box.left + box.width / 2 ? "left" : "right");
    setLedgerOf(id);
  };
  const closeLedger = (refocus = false) => {
    setLedgerOf(null);
    setLit(null);
    if (refocus) (opener.current as HTMLElement | null)?.focus?.();
  };
  // Escape closes the ledger and puts focus back on its school
  useEffect(() => {
    if (!ledgerOf) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape" && !(e.target as Element).closest?.("textarea")) closeLedger(true); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ledgerOf]);
  const [lit, setLit] = useState<string | null>(null);
  // on a narrow screen the ledger is a sheet over the bottom of the screen: bring a lit home into the part above it
  useEffect(() => {
    if (!lit) return;
    const el = document.querySelector<SVGGElement>(`.home[data-person="${lit}"]`);
    el?.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [lit]);

  // Play: a whole day in about 70 seconds, looping back to the morning.
  const last = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  // Keep the tooltip inside the part of the map you can see (on a phone the map scrolls sideways).
  useLayoutEffect(() => {
    const el = tipRef.current, box = boxRef.current;
    if (!el || !box) return;
    el.style.marginLeft = "0px";
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    const shift = r.right > b.right - 4 ? b.right - 4 - r.right : r.left < b.left + 4 ? b.left + 4 - r.left : 0;
    el.style.marginLeft = `${shift}px`;
  });
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    last.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - last.current) / 1000;
      last.current = now;
      setT((cur) => (cur + dt * 0.25 > DAY_END ? DAY_START : cur + dt * 0.25));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, setT]);

  const night = nightAt(t);
  const played = (id: string) => g.sweep.visited.has(id);
  const understood = (aid: string) => log.playing !== undefined && g.week === log.playing && isUnderstood(src, g, plans, aid);
  const staffCount = (aid: string) => town.homes.filter((h) => h.accountId === aid);

  // spec: P2-M3-02, P2-M3-03 — contact on file, and what the player found here
  const contact = (personId: string) => contactOf(src, personId);
  const found = (personId: string) => foundAt(src, g, personId);
  const homeWords = (personId: string) => {
    const p = person(personId), r = residentOf(src, personId), st = statusAt(r, t), ev = st === "late" ? lateEvidence(src, personId) : undefined;
    const lines = [`${clockLabel(t)} · ${STATUS_WORD[st]}`];
    if (ev) lines.push(`☾ “${ev.text}” ↳ ${ev.source} · conf ${confDots(ev.confidence)}`);
    lines.push(...contact(personId).lines);
    const f = found(personId);
    if (f.length) lines.push(`you found: ${f.map((k) => (k === "ai" ? "AI" : k)).join(", ")}`);
    lines.push(account(p.accountId).name + (played(personId) ? " · played ✓" : ""));
    return { title: `${p.name} · ${p.role}`, lines };
  };
  // spec: P2-M4-04 — fire, smoke, the Risk label and the hover all read the week's worked-out risk
  // Worked out once per week and hour, not on every clock-drag frame: the data only changes as time releases it.
  const hour = Math.floor(Date.now() / 3_600_000);
  const weekRead = useMemo(
    () => Object.fromEntries(src.listAccounts().map((a) => [a.id, { risk: riskFor(src, g, a.id), facts: factLines(a.id, g.week ?? 1) }])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [g.week, hour],
  );
  const riskOf = (aid: string) => weekRead[aid]!.risk;
  const week = g.week ?? 1;
  const renew = (a: ReturnType<typeof account>) => renewalOf(src, a, week);
  const schoolWords = (aid: string) => {
    const a = account(aid), staff = staffCount(aid), done = staff.filter((h) => played(h.personId)).length;
    return {
      title: a.name,
      lines: [
        `${a.attributes.location} · ${TYPE_WORD[a.attributes.institutionType].toLowerCase()} · ${RISK_WORD[riskOf(aid).level]}`,
        ...(riskOf(aid).reasons.length ? [`why: ${riskOf(aid).reasons.join(" · ")}`] : []),
        // the renewal line is left out when it is already one of the reasons
        ...(riskOf(aid).reasons.some((r) => r.startsWith("renew")) ? [] : [renew(a).weeks === undefined ? "renewal date not on file" : `renews in ${renew(a).weeks} weeks`]),
        ...weekRead[aid]!.facts,
        `${done} of ${staff.length} staff seen · click for its ledger`,
      ],
    };
  };
  const key = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
  };

  const pct = progress(g.sweep);
  return (
    <section className="dir town">
      <div className="legend lbl">[The town · {clockLabel(t)}]</div>
      <p className="sub">Watch a day go by. Click any school for its ledger: how its people have felt week by week. Open the school to read this week, in any order; finish whenever you're ready.</p>
      <div className="tbar">
        <div className="clock" aria-live="off">{clockLabel(t)}</div>
        <button className="btn" onClick={() => setPlaying(!playing)} aria-pressed={playing}>{playing ? "❚❚ Pause" : "▶ Play"}</button>
        <input type="range" aria-label="Time of day" aria-valuetext={clockLabel(t)} min={DAY_START} max={DAY_END} step={1 / 12} value={t} onChange={(e) => setT(Number(e.target.value))} />
        <div className="row" role="radiogroup" aria-label="Label the schools" style={{ gap: 6 }}>
          <span className="lbl">Label</span>
          {(["none", "risk", "type"] as const).map((l) => (
            <button key={l} role="radio" aria-checked={label === l} className={`btn sm${label === l ? " on" : ""}`} onClick={() => setLabel(l)}>
              {l === "none" ? "None" : l === "risk" ? "Risk" : "School type"}
            </button>
          ))}
        </div>
      </div>

      <p className="note scrollhint" aria-hidden="true">← Swipe the map sideways: regional and remote schools are to the right →</p>
      <div className={`mapwrap${ledgerOf ? " withledger" : ""}`}>
      {/* click anywhere on the map but a school: the ledger closes, so the next school is easy to reach */}
      <div className="mapbox" ref={boxRef} onMouseLeave={() => setTip(null)} onClick={(e) => { if (ledgerOf && !(e.target as Element).closest?.(".sch")) closeLedger(); }}>
        <div className="mapin">
        <svg className="map" viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="group" aria-label="Town map: schools and staff homes in metro, regional and remote areas" shapeRendering="crispEdges">
          <defs>
            <radialGradient id="glow"><stop offset="0" stopColor="#ffe08a" stopOpacity=".95" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></radialGradient>
          </defs>
          <g dangerouslySetInnerHTML={{ __html: land }} />
          <g dangerouslySetInnerHTML={{ __html: hwy }} />
          {/* walkers and utes go under the schools: at the gate they disappear behind the sign, as if going in */}
          <g className="commuters" pointerEvents="none">
            {town.homes.map((h, i) => {
              const r = residentOf(src, h.personId), k = commuteAt(r, t);
              if (k === null) return null;
              const [x, y] = along(h.route, k);
              const metro = town.schools.find((s) => s.id === h.accountId)!.loc === "metro";
              return metro ? (
                <g key={h.personId} className="walker" data-person={h.personId} transform={`translate(${x - 7} ${y - 24})`} dangerouslySetInnerHTML={{ __html: sprite(r.role, bodyOf(h.personId), 0, 0, 0.9, false, false) }} />
              ) : (
                <g key={h.personId} className="ute" data-person={h.personId} transform={`translate(${x - 11} ${y - 10})`} dangerouslySetInnerHTML={{ __html: uteSvg(UTES[i % UTES.length]!) }} />
              );
            })}
          </g>
          {town.schools.map((s) => {
            const a = account(s.id);
            const lines = wrapName(a.name);
            const risk = riskOf(a.id).level;
            const tag = label === "risk" ? RISK_WORD[risk].toUpperCase() : label === "type" ? TYPE_WORD[a.attributes.institutionType].toUpperCase() : null;
            const staff = staffCount(s.id), done = staff.filter((h) => played(h.personId)).length;
            const w = schoolWords(s.id);
            const show = () => { if (ledgerOf !== s.id) setTip({ kind: "school", id: s.id, x: s.x, y: s.y - 50, below: s.y + 86 }); };
            return (
              <g
                key={s.id}
                className="sch"
                data-risk={risk}
                transform={`translate(${s.x - 51} ${s.y - 35})`}
                role="button"
                tabIndex={0}
                aria-label={`${a.name}: ${w.lines.join(", ")}`}
                aria-expanded={ledgerOf === s.id}
                aria-controls={ledgerOf === s.id ? "ledger-panel" : undefined}
                onClick={(e) => openLedger(s.id, e.currentTarget)}
                onKeyDown={(e) => { const el = e.currentTarget; key(() => openLedger(s.id, el))(e); }}
                onMouseMove={show}
                onFocus={show}
                onBlur={() => setTip(null)}
              >
                <rect className="frame" x={-3} y={-3} width={108} height={76} fill="#fff" stroke="#14161a" strokeWidth={2} />
                <g style={{ filter: `brightness(${1 - night * 0.6})` }} dangerouslySetInnerHTML={{ __html: facades[a.id]! }} />
                {risk === "high" && <g transform="translate(78 -37)"><g className="fire" data-signal="fire" dangerouslySetInnerHTML={{ __html: fireSvg(4) }} /></g>}
                {risk === "medium" && <g transform="translate(78 -58)"><g className="smoke" data-signal="smoke" dangerouslySetInnerHTML={{ __html: smokeSvg() }} /></g>}
                <rect x={-3} y={75} width={108} height={6 + lines.length * 12 + 15} fill="#fff" stroke="#14161a" strokeWidth={1.5} />
                {lines.map((ln, k) => <text key={k} x={51} y={88 + k * 12} textAnchor="middle" className="sign">{ln}</text>)}
                {(() => {
                  // spec: P2-M3-01
                  const y0 = 81 + lines.length * 12, r = renew(a);
                  return (
                    <g className="renew" data-weeks={r.weeks ?? "unknown"} data-soon={r.soon ? "yes" : "no"}>
                      <line x1={-3} y1={y0} x2={105} y2={y0} stroke="#14161a" strokeWidth={1} strokeDasharray="2 2" />
                      {r.soon && <rect x={-3} y={y0} width={108} height={15} fill="#e8590c" />}
                      <text x={51} y={y0 + 11} textAnchor="middle" className="sign" fill={r.soon ? "#fff" : r.weeks === undefined ? "#8a8778" : "#14161a"}>{r.label}</text>
                    </g>
                  );
                })()}
                {tag && (
                  <g className="tag" data-tag={tag}>
                    <rect x={6} y={-20} width={70} height={15} fill={risk === "high" && label === "risk" ? "#e8590c" : "#14161a"} />
                    <text x={41} y={-9} textAnchor="middle" className="tagt">{tag}</text>
                  </g>
                )}
                {/* spec: P2-M4-10 — understood this week: a stamp on the sign; risk marks stay as they are */}
                {understood(s.id) && (
                  <g className="stamp" data-understood="yes" transform="translate(-10 -12) rotate(-8)">
                    <rect x={0} y={0} width={74} height={17} fill="#fff" stroke="#14161a" strokeWidth={2} />
                    <text x={37} y={12.5} textAnchor="middle" className="tagt" fill="#14161a">✓ UNDERSTOOD</text>
                  </g>
                )}
                <g className="count" aria-hidden="true">
                  <rect x={74} y={54} width={30} height={15} fill={done === staff.length ? "#14161a" : "#fff"} stroke="#14161a" strokeWidth={1.5} />
                  <text x={89} y={65} textAnchor="middle" className="cnt" fill={done === staff.length ? "#fff" : "#14161a"}>{done}/{staff.length}</text>
                </g>
              </g>
            );
          })}
          {town.homes.map((h) => {
            const p = person(h.personId);
            const w = homeWords(h.personId);
            const show = () => setTip({ kind: "home", id: h.personId, x: h.x, y: h.y - 20, below: h.y + 32 });
            const roof = town.schools.find((s) => s.id === h.accountId)!.loc === "remote" ? "#9a6a3a" : "#8a5a3a";
            return (
              <g key={h.personId} className={`home${lit === h.personId ? " lit" : ""}`} data-person={h.personId} data-lit={lit === h.personId ? "yes" : undefined} transform={`translate(${h.x - 16} ${h.y - 15})`} tabIndex={0} role="img" aria-label={`${w.title}: ${w.lines.join(", ")}`} onMouseMove={show} onFocus={show} onBlur={() => setTip(null)}>
                {lit === h.personId && <rect className="litring" x={-12} y={-10} width={56} height={60} fill="none" stroke="#e8590c" strokeWidth={4} />}
                <path d="M-3 12L16 0L35 12Z" fill={roof} stroke="#14161a" strokeWidth={1.5} />
                <rect x={0} y={12} width={32} height={18} fill="#efe6d2" stroke="#14161a" strokeWidth={1.5} />
                <rect x={21} y={19} width={7} height={11} fill="#6e4630" />
                <rect x={-8} y={33} width={48} height={12} fill="#fff" opacity={0.85} />
                <text x={16} y={42} textAnchor="middle" className="hn">{p.name.split(" ").slice(-1)[0]}</text>
                {(() => {
                  const c = contact(h.personId);
                  return (
                    <>
                      {c.ticket && (
                        <g className="mailbox" data-signal="ticket">
                          <rect x={-8} y={19} width={2} height={11} fill="#14161a" />
                          <rect x={-13} y={12} width={12} height={8} fill="#fff" stroke="#14161a" strokeWidth={1.5} />
                          <rect x={-2} y={5} width={2} height={8} fill="#14161a" />
                          <rect x={0} y={5} width={5} height={4} fill="#e8590c" />
                        </g>
                      )}
                      {c.talk && (
                        <g className="talk" data-signal="talk">
                          <path d="M-12 -2h14v9h-8l-4 4v-4h-2z" fill="#fff" stroke="#14161a" strokeWidth={1.5} strokeLinejoin="round" />
                          <rect x={-8} y={2} width={2} height={2} fill="#14161a" /><rect x={-5} y={2} width={2} height={2} fill="#14161a" /><rect x={-2} y={2} width={2} height={2} fill="#14161a" />
                        </g>
                      )}
                    </>
                  );
                })()}
                {found(h.personId).length > 0 && (
                  <g className="found" data-found={found(h.personId).join(",")} dangerouslySetInnerHTML={{ __html: (() => {
                    const f = found(h.personId), w = 4 + f.length * 12, x0 = 16 - w / 2;
                    return `<rect x="${x0}" y="-21" width="${w}" height="14" fill="#fff" stroke="#14161a" stroke-width="1.5"/>` +
                      f.map((k, i) => icon(k, x0 + 3 + i * 12, -18.5, 1, k === "gap" ? "#8a8778" : "#14161a")).join("");
                  })() }} />
                )}
                {played(h.personId) && <g className="played" data-played="yes"><rect x={30} y={-6} width={12} height={12} fill="#14161a" /><path d="M33 0l2 3 5-6" stroke="#fff" strokeWidth={1.6} fill="none" /></g>}
              </g>
            );
          })}
          <g dangerouslySetInnerHTML={{ __html: areaLabels }} />
          <rect className="night" width={MAP_W} height={MAP_H} fill="#121735" opacity={night} pointerEvents="none" />
          <g pointerEvents="none">
            {town.homes.map((h) => {
              const st = statusAt(residentOf(src, h.personId), t);
              const late = st === "late", lit = late || (st === "home" && t >= 17);
              return (
                <g key={h.personId} transform={`translate(${h.x - 16} ${h.y - 15})`}>
                  {late && <circle className="glow" data-person={h.personId} cx={10} cy={20} r={26} fill="url(#glow)" />}
                  <rect className="win" data-person={h.personId} data-light={late ? "late" : lit ? "lit" : "dark"} x={4} y={15} width={12} height={9} fill={late ? "#fff3c2" : lit ? "#f3dc8a" : "#2a3350"} stroke="#14161a" />
                  {late && <text x={30} y={6} fontSize={13} fill="#fff">☾</text>}
                </g>
              );
            })}
          </g>
        </svg>
        {tip && (() => {
          const w = tip.kind === "home" ? homeWords(tip.id) : schoolWords(tip.id);
          // near the top edge the tooltip opens below its thing, so the map's border never cuts it off
          const flip = tip.y < 190;
          return (
            <div className="mtip" ref={tipRef} role="tooltip" data-flip={flip ? "below" : "above"} style={{ left: `${(tip.x / MAP_W) * 100}%`, top: `${((flip ? tip.below : tip.y) / MAP_H) * 100}%`, transform: `translate(${tip.x < MAP_W * 0.22 ? "-10%" : tip.x > MAP_W * 0.78 ? "-90%" : "-50%"}, ${flip ? "0" : "-100%"})` }}>
              <b>{w.title}</b>
              {w.lines.map((l, i) => <small key={i}>{l}</small>)}
            </div>
          );
        })()}
        </div>
      </div>
      {ledgerOf && (
        <div className={`ledger-pop on-${ledgerSide}`}>
        <Ledger
          key={ledgerOf}
          accountId={ledgerOf}
          log={log}
          playing={g.week && log.playing === g.week ? g.week : undefined}
          notes={notes}
          onAddNote={onAddNote}
          onLight={setLit}
          lit={lit}
          onOpen={canOpen ? () => onOpen(ledgerOf) : undefined}
          plans={plans}
          opened={staffCount(ledgerOf).some((h) => played(h.personId))}
          onLogPlan={onLogPlan && g.week && log.playing === g.week ? (p) => onLogPlan(ledgerOf, p) : undefined}
          onClose={() => closeLedger(true)}
        />
        </div>
      )}
      </div>

      <div className="tfoot">
        <details className="tkey">
          <summary className="lbl">[Key] what the marks on the map mean</summary>
          <ul data-testid="map-key">
            <li data-key="school"><Svg inline html={`<svg width="40" height="22"><rect x="6" y="1" width="28" height="13" fill="#dfe6ea" stroke="#14161a" stroke-width="1.5"/><rect x="13" y="5" width="14" height="9" fill="#b5523a"/><rect x="6" y="14" width="28" height="7" fill="#fff" stroke="#14161a" stroke-width="1.2"/><path d="M10 17.5H30" stroke="#14161a" stroke-width="1.4"/></svg>`} />School and its sign: click for its ledger</li>
            <li data-key="home"><Svg inline html={`<svg width="40" height="22"><path d="M10 9L20 2L30 9Z" fill="#8a5a3a" stroke="#14161a" stroke-width="1.2"/><rect x="12" y="9" width="16" height="9" fill="#efe6d2" stroke="#14161a" stroke-width="1.2"/><rect x="14" y="11" width="5" height="4" fill="#f3dc8a" stroke="#14161a" stroke-width=".8"/></svg>`} />A teacher's or admin's home, with their surname</li>
            <li data-key="tag"><Svg inline html={`<svg width="40" height="22"><rect x="2" y="5" width="36" height="12" fill="#14161a"/><text x="20" y="14" text-anchor="middle" font-family="JetBrains Mono" font-size="7" font-weight="700" fill="#fff">TAG</text></svg>`} />Label tag: the school's risk or type</li>
            <li data-key="renew"><Svg inline html={`<svg width="40" height="22"><rect x="2" y="4" width="36" height="14" fill="#e8590c" stroke="#14161a" stroke-width="1.5"/><text x="20" y="14.5" text-anchor="middle" font-family="JetBrains Mono" font-size="7.5" font-weight="700" fill="#fff">6 WK</text></svg>`} />Renewal on the sign: orange within 10 weeks</li>
            <li data-key="ticket"><Svg inline html={`<svg width="40" height="22"><g transform="translate(18 0)"><rect x="-8" y="11" width="2" height="11" fill="#14161a"/><rect x="-13" y="4" width="12" height="8" fill="#fff" stroke="#14161a" stroke-width="1.5"/><rect x="-2" y="-3" width="2" height="8" fill="#14161a"/><rect x="0" y="-3" width="5" height="4" fill="#e8590c"/></g></svg>`} />Flag up: a support ticket on file</li>
            <li data-key="talk"><Svg inline html={`<svg width="40" height="22"><g transform="translate(25 5)"><path d="M-12 -2h14v9h-8l-4 4v-4h-2z" fill="#fff" stroke="#14161a" stroke-width="1.5" stroke-linejoin="round"/><rect x="-8" y="2" width="2" height="2" fill="#14161a"/><rect x="-5" y="2" width="2" height="2" fill="#14161a"/><rect x="-2" y="2" width="2" height="2" fill="#14161a"/></g></svg>`} />A renewal call or email on file</li>
            <li data-key="found"><Svg inline html={`<svg width="40" height="22"><rect x="7" y="4" width="28" height="14" fill="#fff" stroke="#14161a" stroke-width="1.5"/>${icon("worry", 10, 6.5, 1, "#14161a")}${icon("gap", 22, 6.5, 1, "#8a8778")}</svg>`} />What you found there, once played</li>
            <li data-key="glow"><Svg inline html={`<svg width="40" height="22"><rect width="40" height="22" fill="#121735"/><circle cx="14" cy="11" r="11" fill="#ffe08a" opacity=".9"/><rect x="8" y="7" width="12" height="9" fill="#fff3c2" stroke="#14161a"/><text x="26" y="10" font-size="11" fill="#fff">☾</text></svg>`} />Glow and moon: still working after 9 pm</li>
            <li data-key="lit"><Svg inline html={`<svg width="40" height="22"><rect width="40" height="22" fill="#121735"/><rect x="8" y="7" width="12" height="9" fill="#f3dc8a" stroke="#14161a"/></svg>`} />Lit window: home for the evening</li>
            <li><Svg inline html={`<svg width="40" height="22"><rect width="40" height="22" fill="#121735"/><rect x="8" y="7" width="12" height="9" fill="#2a3350" stroke="#14161a"/></svg>`} />Dark window: out, or asleep</li>
            <li data-key="fire"><Svg inline html={`<svg width="40" height="22"><g transform="translate(13 2)">${fireSvg(2)}</g></svg>`} />Fire: high-risk school</li>
            <li data-key="smoke"><Svg inline html={`<svg width="40" height="22"><g transform="translate(12 0)">${smokeSvg(1)}</g></svg>`} />Smoke: medium-risk school</li>
            <li data-key="count"><Svg inline html={`<svg width="40" height="22"><rect x="6" y="2" width="28" height="15" fill="#fff" stroke="#14161a" stroke-width="1.5"/><text x="20" y="13" text-anchor="middle" font-family="JetBrains Mono" font-size="9" font-weight="700">1/3</text></svg>`} />Staff you've seen at that school</li>
            <li data-key="played"><Svg inline html={`<svg width="40" height="22"><rect x="14" y="5" width="12" height="12" fill="#14161a"/><path d="M17 11l2 3 5-6" stroke="#fff" stroke-width="1.6" fill="none"/></svg>`} />You've seen their week</li>
            <li data-key="walker"><Svg inline html={`<svg width="40" height="22"><g transform="translate(13 -1)">${sprite("teacher", 0, 0, 0, 0.55, false, false)}</g></svg>`} />Walking: city staff on their way</li>
            <li data-key="ute"><Svg inline html={`<svg width="40" height="22"><g transform="translate(9 4)">${uteSvg("#c2412d")}</g></svg>`} />Driving: everyone outside the city</li>
            <li data-key="sealed"><Svg inline html={`<svg width="40" height="22"><path d="M0 11H40" stroke="#6c6d70" stroke-width="9"/><path d="M0 11H40" stroke="#f4f3ee" stroke-dasharray="5 6"/></svg>`} />Sealed road</li>
            <li data-key="dirt"><Svg inline html={`<svg width="40" height="22"><path d="M0 11H40" stroke="#c98b4f" stroke-width="7"/><path d="M0 11H40" stroke="#dba46c" stroke-width="2" stroke-dasharray="3 7"/></svg>`} />Dirt track</li>
            <li data-key="scenery"><Svg inline html={`<svg width="40" height="22"><rect width="13" height="22" fill="#4f6d8a"/><rect x="13" width="14" height="22" fill="#9aa88a"/><rect x="27" width="13" height="22" fill="#8a6248"/><circle cx="20" cy="11" r="4" fill="#5d7a4f"/></svg>`} />Scenery only: sea, paddocks, scrub, red dirt, wheel tracks</li>
            <li data-key="highway"><Svg inline html={`<svg width="40" height="22"><path d="M0 11H40" stroke="#46474a" stroke-width="14"/><path d="M0 11H40" stroke="#f2d04a" stroke-width="2" stroke-dasharray="8 6"/></svg>`} />Highway</li>
            <li data-key="understood"><Svg inline html={`<svg width="40" height="22"><rect x="1" y="4" width="38" height="14" fill="#fff" stroke="#14161a" stroke-width="1.5" transform="rotate(-6 20 11)"/><text x="20" y="14" text-anchor="middle" font-family="JetBrains Mono" font-size="6.5" font-weight="700" transform="rotate(-6 20 11)">✓ UNDERST.</text></svg>`} />Understood this week: strips read, off-platform bubbles tapped, a move logged</li>
          </ul>
        </details>
      </div>
    </section>
  );
}
