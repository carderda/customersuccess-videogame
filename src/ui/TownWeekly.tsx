// spec: P2-M4-09 — each week opens on a front page (Carson picked B): the week in numbers across the town,
// and your open bets from last week, without their results: those show when you open each school.
import { betPhrase, plansOfWeek, type Plans } from "../engine/moves";
import { leadLine, townNumbers } from "../engine/weekly";
import { warmthOf } from "../engine/warmth";
import { src } from "./world";

const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" });

export function TownWeekly({ week, plans, onOpen, now = new Date() }: { week: number; plans: Plans; onOpen: () => void; now?: Date }) {
  const wk = src.getTerm().weeks.find((w) => w.n === week)!;
  const n = townNumbers(src, week, now);
  const person = (id: string) => src.listPeople().find((p) => p.id === id);
  const school = (id: string) => src.listAccounts().find((a) => a.id === id)?.name ?? id;
  const forecasts = plansOfWeek(plans, week - 1).flatMap(({ accountId, plan }) =>
    Object.entries(plan.bets).map(([id, bet]) => ({ id, bet, accountId, from: warmthOf(src, id, week - 1, now).warmth })),
  );
  const delta = (a?: number, b?: number, unit = "") => (a === undefined || b === undefined || a === b ? null : <em className={a > b ? "up" : "dn"}>{a > b ? "+" : "−"}{Math.abs(a - b)}{unit} vs wk {week - 1}</em>);
  return (
    <section className="paper" aria-label={`The Town Weekly, week ${week}`}>
      <header className="mast">
        <small>THE TOWN WEEKLY · WEEK {week} · {day(wk.start).toUpperCase()}{wk.note ? ` · ${wk.note.toUpperCase()}` : ""}</small>
        <h2>The Town Weekly</h2>
      </header>
      {week === 1 ? (
        <div className="first">
          <p>Your first week with six schools. Nobody expects anything of you yet: open the schools you can, read their week, and make your first moves.</p>
        </div>
      ) : (
        <div className="cols">
          <div>
            <h3>{leadLine(n)}.</h3>
            <div className="tally">
              <div><b>{n.people}</b><small>people</small></div>
              <div><b>{n.onPlatform === undefined ? "–" : `${n.onPlatform}%`}</b><small>tasks on the platform</small>{delta(n.onPlatform, n.onPlatformBefore, " pts")}</div>
              <div><b>{n.tickets}</b><small>new tickets</small>{delta(n.tickets, n.ticketsBefore)}</div>
              <div><b>{n.surveys}</b><small>survey replies</small></div>
            </div>
          </div>
          <aside className="side" aria-label="Your forecasts">
            <span className="lbl">YOUR FORECASTS</span>
            {forecasts.length ? (
              <ul>
                {forecasts.map((f) => (
                  <li key={`${f.accountId}|${f.id}`} data-person={f.id}>You expected {person(f.id)?.name ?? f.id} {betPhrase(f.from, f.bet)} <small>· {school(f.accountId)}</small></li>
                ))}
              </ul>
            ) : (
              <p className="note">No bets from last week.</p>
            )}
            {forecasts.length > 0 && <p className="note">Open each school to see how it went.</p>}
          </aside>
        </div>
      )}
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn primary" autoFocus onClick={onOpen}>Open the town →</button>
      </div>
    </section>
  );
}
