import { type KeyboardEvent, type MouseEvent } from "react";
import { bubbles, moodOf } from "../engine/bubbles";
import { currentMoment, dayTrail, type Day } from "../engine/day";
import { chooseOption, enterPerson, riskFor, schoolSignals, tapBubble, type Game } from "../engine/game";
import { momentById, type Place } from "../engine/moments";
import { chapterLabel, progress, type Chapter } from "../engine/sweep";
import { bodyOf, lineIcon, scene, type BubbleState, type IconKind, type Prop } from "./art";
import { choiceIcon, ChoiceTrail, PictureCard, RenewalTrack } from "./Look";
import { SchoolFactsBox } from "./SchoolFacts";
import { weeksToRenewal } from "../engine/school";
import { Svg } from "./Svg";
import { account, crowdOf, facadeFor, person, src, staffOf, TYPE_WORD } from "./world";

const FX: Record<Place, number> = { class: 54, staff: 34, home: 42, desk: 10, office: 40 };

const dayOf = (g: Game, id: string): Day | undefined => (g.active?.personId === id ? g.active : g.days[id]);

/** Situation props per moment: the story told without words. */
const PROPS: Record<string, Prop[]> = { "t-600-class": ["phone"], "t-940-hand": ["marking", "lateClock"], "t-940-ai": ["lateClock"] };

/** One school's comic page, opened from the town map. update(fn) applies fn to the LATEST game state, so quick successive clicks never overwrite each other. */
export function ChapterPage({ g, update, index, onBack }: { g: Game; update: (fn: (g: Game) => Game) => void; index: number; onBack: () => void }) {
  // spec: P2-M2-04 — anyone here can be played, in any order; the way out is back to the map.
  const ch: Chapter = g.sweep.chapters[index]!;
  const canEnter = (id: string) => !g.active && !g.sweep.visited.has(id) && !g.closing;
  const seen = ch.personIds.filter((id) => g.sweep.visited.has(id)).length;

  const onTap = (e: MouseEvent | KeyboardEvent) => {
    if ("key" in e && e.key !== "Enter" && e.key !== " ") return;
    const el = (e.target as Element).closest("[data-bubble]");
    const day = g.active, m = day && currentMoment(day);
    if (!el || !day || !m) return;
    const b = bubbles(src, day.personId, m.id).find((x) => x.id === el.getAttribute("data-bubble"));
    if (b) update((cur) => tapBubble(cur, src, b));
  };

  function panel(id: string, slot: 0 | 1 | 2) {
    const day = dayOf(g, id);
    const mid = day?.path[slot];
    if (!day || !mid) return <div key={slot} className={`pc blank${day || slot > 0 ? " extra" : ""}`}>{day ? "…" : "not visited"}</div>;
    const m = momentById(mid)!;
    const p = person(id);
    const isNow = g.active?.personId === id && g.active.current === mid;
    const raw = bubbles(src, id, mid);
    const bs = raw.map((b) => {
      const popped = g.popped.includes(`${id}|${b.id}`);
      const s: BubbleState = popped ? "popped" : "idle";
      return { k: b.kind as IconKind, s, id: isNow ? b.id : undefined };
    });
    const html = scene({ u: 3, W: 92, H: 50, room: m.place, role: p.role as "teacher" | "admin", body: bodyOf(id), fx: FX[m.place], bsize: 24, bubbles: bs, crowd: m.place === "class" ? crowdOf(id) : undefined, mood: moodOf(raw.filter((b) => g.popped.includes(`${id}|${b.id}`))), props: PROPS[mid] });
    return (
      <div key={slot} className={`pc${isNow ? " now" : ""}`} onClick={isNow ? onTap : undefined} onKeyDown={isNow ? onTap : undefined}>
        <span className="t">{m.time} · {m.place === "class" ? "classroom" : m.place === "desk" ? "desk" : m.place}</span>
        <Svg html={html} />
      </div>
    );
  }

  /** Pictures of what the player popped, under the moment they came from; the active person also gets the choices. */
  function strip(id: string) {
    const day = dayOf(g, id)!;
    const active = g.active?.personId === id;
    const m = active ? currentMoment(day) : undefined;
    const cells = ([0, 1, 2] as const).map((slot) => {
      const mid = day.path[slot];
      const popped = mid ? bubbles(src, id, mid).filter((b) => g.popped.includes(`${id}|${b.id}`)) : [];
      return <div key={slot} className="cell">{popped.map((b) => <PictureCard key={b.id} b={b} personId={id} />)}</div>;
    });
    const poppedNow = m ? bubbles(src, id, m.id).filter((b) => g.popped.includes(`${id}|${b.id}`)).length : 0;
    return (
      <div className={active ? "gut" : "strip"} aria-live={active ? "polite" : undefined}>
        <div className="cells">{cells}</div>
        {m && (
          <div className="choices">
            {poppedNow === 0 ? (
              <span className="note">Tap the bubbles over {person(id).name.split(" ")[0]}</span>
            ) : (
              <span className="q"><Svg inline html={lineIcon("arrow", 18)} /></span>
            )}
            {m.choices.map((c) => (
              <button key={c.id} className="ib" title={c.label} aria-label={`${c.short}: ${c.label}`} disabled={poppedNow === 0} onClick={() => update((cur) => chooseOption(cur, c.id))}>
                <Svg inline html={choiceIcon(c.icon)} /><span>{c.short}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="dir">
      <div className="legend lbl">[School · {chapterLabel(ch)}]</div>
      <div className="top">
        <button className="btn sm" disabled={!!g.active} title={g.active ? `Finish ${person(g.active.personId).name.split(" ")[0]}'s day first` : "Back to the town map"} onClick={onBack}>← Back to the map</button>
        <div className="bar" role="progressbar" aria-valuenow={progress(g.sweep)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress(g.sweep)}%` }} /></div>
        <span className="lbl">{seen} / {ch.personIds.length} here · {progress(g.sweep)}% of the town</span>
      </div>
      <div className="tracks">
        {ch.accountIds.map((aid) => <RenewalTrack key={aid} a={account(aid)} weeks={g.week ? weeksToRenewal(src, account(aid), g.week) : undefined} signals={schoolSignals(src, g, aid)} />)}
        {g.week && ch.accountIds.map((aid) => <SchoolFactsBox key={`f-${aid}`} accountId={aid} week={g.week!} risk={riskFor(src, g, aid)} />)}
      </div>
      <div className="pagewrap">
      <div className="page">
        <div />
        {["Moment 1", "Moment 2", "Moment 3"].map((h) => <div key={h} className="hd">{h}</div>)}
        {ch.accountIds.map((aid) => {
          const a = account(aid);
          const staff = staffOf(aid).filter((p) => ch.personIds.includes(p.id));
          return [
            <div key={aid} className="school">
              <div className="who">School</div>
              <div className="fac"><Svg html={facadeFor(a, 4)} /></div>
              <div>
                <div className="nm">{a.name}</div>
                <div className="tags">
                  <span className="chip">{TYPE_WORD[a.attributes.institutionType]}</span>
                  <span className="chip">{a.attributes.location}</span>
                  <span className="chip" data-risk={riskFor(src, g, aid).level}>{riskFor(src, g, aid).level} risk</span>
                </div>
              </div>
            </div>,
            ...staff.flatMap((p) => {
              const visited = g.sweep.visited.has(p.id);
              const cells = [
                <div key={`${p.id}-who`} className="who">
                  {p.name}
                  <small>{p.role}{p.role === "teacher" ? ` · ${src.listClasses().find((c) => c.teacherId === p.id)?.name ?? ""}` : ""}</small>
                  <ChoiceTrail trail={dayTrail(dayOf(g, p.id))} name={p.name.split(" ")[0]!} />
                  {canEnter(p.id) && <button className="btn" onClick={() => update((cur) => enterPerson(cur, p.id))}>Step in</button>}
                </div>,
                ...([0, 1, 2] as const).map((s) => <div key={`${p.id}-${s}`} style={{ display: "contents" }}>{panel(p.id, s)}</div>),
              ];
              const day = dayOf(g, p.id);
              const anyPopped = g.popped.some((k) => k.startsWith(`${p.id}|`));
              if (day && (g.active?.personId === p.id || anyPopped)) cells.push(<div key={`${p.id}-strippad`} />, <div key={`${p.id}-strip`} style={{ display: "contents" }}>{strip(p.id)}</div>);
              return cells;
            }),
          ];
        })}
      </div>
      </div>
      <div className="foot">
        <button className="btn primary" disabled={!!g.active} onClick={onBack}>← Back to the map</button>
      </div>
    </section>
  );
}
