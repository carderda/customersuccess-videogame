// spec: P2-M4-03 — a school's facts for the week, on its hover and at the top of its page. A missing fact is a gap ("?"), never a guess.
import { schoolFacts, type Contact, type RiskRead } from "../engine/school";
import { src } from "./world";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
const who = (c: Contact | undefined, role: string) =>
  !c ? `${role} ?` : `${role}: ${c.name}${c.lastContact ? ` (last ${c.lastContact.channel} ${day(c.lastContact.at)})` : " (no contact on file)"}`;
const usd = (n: number) => `$${n.toLocaleString("en-US")}/yr`;

/** The fact lines, shared by the map tooltip and the school page. `now` decides what is released. */
export function factLines(accountId: string, week: number, now: Date = new Date()): string[] {
  const f = schoolFacts(src, accountId, week, now);
  return [
    `${f.active} of ${f.seats ?? "?"} seats used ${f.partial ? "so far this week" : "this week"}, by teachers · usage ${f.trend ?? "? (nothing to compare)"}`,
    who(f.champion, "champion"),
    who(f.signer, "signer"),
    `${f.valueUsd === undefined ? "contract value ?" : usd(f.valueUsd)}${f.expansion ? ` · expansion: ${f.expansion}` : ""}`,
  ];
}

export function SchoolFactsBox({ accountId, week, risk }: { accountId: string; week: number; risk: RiskRead }) {
  return (
    <div className="facts" data-account={accountId}>
      <div className="lbl">[Week {week} · facts]</div>
      <ul>
        <li data-risk={risk.level}>{risk.level} risk{risk.reasons.length ? `: ${risk.reasons.join(" · ")}` : ""}</li>
        {factLines(accountId, week).map((l) => <li key={l}>{l}</li>)}
      </ul>
    </div>
  );
}
