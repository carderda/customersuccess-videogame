// spec: P2-M4-05 — a school's page: every person's week as one strip, stacked. Nothing to choose:
// tasks are marked AI, by hand or off the platform; tapping a bubble shows its words at once.
import { useEffect, useState } from "react";
import type { WeekItem } from "../domain/types";
import { openSchool, riskFor, tapItem, type Game } from "../engine/game";
import { progress } from "../engine/sweep";
import { releasedItems } from "../engine/term";
import { warmthOf } from "../engine/warmth";
import { SchoolFactsBox } from "./SchoolFacts";
import { Thermo } from "./Thermo";
import { account, person, src, staffOf, TYPE_WORD } from "./world";
import { shortName } from "./names";
import { weeksToRenewal } from "../engine/school";
import type { Warmth } from "../domain/types";
import type { MoveKind, Plans } from "../engine/moves";
import type { Notes } from "../engine/notes";
import type { WeekLog } from "../engine/weeks";
import { Ledger } from "./Ledger";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const TASK: Record<string, string> = { essays: "Essays", quizzes: "Quizzes", feedback: "Feedback", reports: "Report cards", "lesson-prep": "Lesson prep", "usage-review": "Usage review", "pd-planning": "PD planning" };
const MODE = { ai: "AI", "by-hand": "by hand", off: "off the platform" } as const;
const MODE_SHORT = { ai: "AI", "by-hand": "hand", off: "off" } as const;

const dayIndex = (at: string) => (new Date(at).getDay() + 6) % 7;
const timeOf = (at: string) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const dateOf = (at: string) => new Date(at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const isBubble = (i: WeekItem) => i.kind === "words" || i.kind === "survey";

/** What a bubble says, where it came from and how sure we are: shown at once in the big balloon. */
function balloon(i: WeekItem) {
  if (i.kind === "survey") return { text: `${i.survey!.score}/10: “${i.survey!.comment}”`, source: `survey answer · ${dateOf(i.at)}`, conf: "their own answer" };
  const w = i.words!;
  return { text: `“${w.text}”`, source: `${w.channel} · ${dateOf(i.at)}, ${timeOf(i.at)}`, conf: w.channel === "chat" ? "overheard in chat: their words, said in passing" : "their own words" };
}

export function StripPage({ g, update, accountId, onBack, log, notes = {}, onAddNote = () => {}, plans = {}, onLogPlan, now = new Date() }: {
  g: Game;
  update: (fn: (g: Game) => Game) => void;
  accountId: string;
  onBack: () => void;
  /** spec: P2-M4-08 — the ledger sits under the strips too, so the move is logged right after reading the week */
  log?: WeekLog;
  notes?: Notes;
  onAddNote?: (personId: string, text: string) => void;
  plans?: Plans;
  onLogPlan?: (p: { move?: MoveKind; targetId?: string; text?: string; bets: Record<string, Warmth> }) => void;
  now?: Date;
}) {
  const week = g.week ?? 1;
  const a = account(accountId);
  const staff = staffOf(accountId).filter((p) => g.roles[p.id]);
  const wk = src.getTerm().weeks.find((w) => w.n === week)!;
  const start = new Date(`${wk.start}T00:00:00`).getTime();
  const today = Math.floor((now.getTime() - start) / 86_400_000);
  const [open, setOpen] = useState<Record<string, string>>({});
  // spec: P2-M4-05 — the whole school is on one page: opening it shows everyone's week
  useEffect(() => update((cur) => openSchool(cur, src, accountId)), [accountId, update]);
  const risk = riskFor(src, g, accountId, now);

  const tap = (personId: string, i: WeekItem) => {
    setOpen((o) => ({ ...o, [personId]: i.id }));
    update((cur) => tapItem(cur, src, personId, i.id, now));
  };

  return (
    <section className="dir strips">
      <div className="legend lbl">[School · {a.name} · week {week}]</div>
      <div className="top">
        <button className="btn sm" onClick={onBack}>← Back to the map</button>
        <div className="bar" role="progressbar" aria-label="Teachers and admins seen" aria-valuenow={progress(g.sweep)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress(g.sweep)}%` }} /></div>
        <span className="lbl">{TYPE_WORD[a.attributes.institutionType]} · {a.attributes.location} · {progress(g.sweep)}% of the town seen</span>
      </div>
      <div className="tracks">
        <SchoolFactsBox accountId={accountId} week={week} risk={risk} />
        {(() => {
          const w = weeksToRenewal(src, a, week);
          return <p className="renewline lbl" aria-label={w === undefined ? "renewal date unknown" : `${w} weeks to renewal`}>{w === undefined ? "renewal date ?" : w <= 0 ? "renewal due" : `renews in ${w} wk`}</p>;
        })()}
      </div>
      <div className="skey" aria-hidden="true">
        <span className="chip ai">Task · AI</span> on the platform with AI
        <span className="chip hand">Task · hand</span> on the platform by hand
        <span className="chip off">Task · off</span> off the platform
        <span className="bubk">“…”</span> tap to read what they said
      </div>
      <p className="note swipehint" aria-hidden="true">Swipe a week sideways for Saturday and Sunday →</p>
      <div className="srows">
        {staff.map((p) => {
          const items = releasedItems(src, p.id, now).filter((i) => i.week === week);
          const cls = src.listClasses().find((c) => c.teacherId === p.id)?.name;
          const shown = items.find((i) => i.id === open[p.id]);
          const b = shown && balloon(shown);
          const first = shortName(p.name);
          return (
            <div key={p.id} className="srow" data-person={p.id}>
              <div className="sname">
                <b>{p.name}</b>
                <small>{p.role}{cls ? ` · ${cls}` : ""}</small>
                <Thermo read={warmthOf(src, p.id, week, now)} who={first} week={week} />
              </div>
              <div className="sweek">
                <div className="strip" role="list" aria-label={`${p.name}'s week ${week}`}>
                  {DAYS.map((d, k) => {
                    const here = items.filter((i) => dayIndex(i.at) === k);
                    const noSchool = k < 5 && k >= wk.schoolDays;
                    const later = today >= 0 && today < 7 && k > today;
                    return (
                      <div key={d} role="listitem" className={`day${noSchool ? " noschool" : ""}${later ? " later" : ""}`} aria-label={`${d}${noSchool ? ", no school" : later ? ", not yet" : ""}`}>
                        <i>{d}</i>
                        {here.map((i) =>
                          i.kind === "task" ? (
                            <span key={i.id} className={`chip ${i.task!.mode === "by-hand" ? "hand" : i.task!.mode}`} data-mode={i.task!.mode} title={`${TASK[i.task!.type]}: ${MODE[i.task!.mode]}, ${timeOf(i.at)}`}>
                              {TASK[i.task!.type]} · {MODE_SHORT[i.task!.mode]}
                            </span>
                          ) : isBubble(i) ? (
                            <button key={i.id} className={`bub${g.popped.includes(`${p.id}|${i.id}`) ? " read" : ""}${open[p.id] === i.id ? " on" : ""}`} aria-expanded={open[p.id] === i.id} aria-label={`${first}: ${i.kind === "survey" ? "survey answer" : i.words!.channel}, ${timeOf(i.at)}`} onClick={() => tap(p.id, i)}>
                              {i.kind === "survey" ? "survey" : i.words!.channel} “…”
                            </button>
                          ) : (
                            <span key={i.id} className="qt" data-quiet={i.quiet}>{i.quiet === "no-logins" ? "no logins this week" : "same as last week"}</span>
                          ),
                        )}
                      </div>
                    );
                  })}
                </div>
                {b && (
                  <div className="balloon" role="status" aria-live="polite">
                    <p>{b.text}</p>
                    <small>source: {b.source} · confidence: {b.conf}</small>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {log && (
        <div className="sledger">
          <Ledger accountId={accountId} log={log} playing={log.playing === week ? week : undefined} notes={notes} onAddNote={onAddNote} onLight={() => {}} onClose={onBack} plans={plans} onLogPlan={onLogPlan} opened inline now={now} />
        </div>
      )}
      <div className="foot">
        <button className="btn primary" onClick={onBack}>← Back to the map</button>
      </div>
    </section>
  );
}

export const personName = (id: string) => person(id).name;
