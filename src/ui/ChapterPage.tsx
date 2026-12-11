import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { bubbles, type Bubble } from "../engine/bubbles";
import { currentMoment, type Day } from "../engine/day";
import { chooseOption, decideProposal, enterPerson, pendingNoticing, submitChapterNote, tapBubble, type Game } from "../engine/game";
import { momentById, type Place } from "../engine/moments";
import { proposalsOf, type Noticing, type Proposal } from "../engine/noticing";
import { chapterLabel, currentChapter, isChapterComplete, LENS_LABEL, progress, type Chapter } from "../engine/sweep";
import { bodyOf, iconSvg, lineIcon, scene, type BubbleState, type IconKind } from "./art";
import { Svg } from "./Svg";
import { account, confDots, crowdOf, facadeFor, person, src, staffOf, TYPE_WORD } from "./world";

const FX: Record<Place, number> = { class: 54, staff: 34, home: 42, desk: 10, office: 40 };
const KINDS: IconKind[] = ["time", "ai", "trust", "worry", "pride", "gap"];
type Highlight = { kind: IconKind } | { proposal: Proposal } | null;

const dayOf = (g: Game, id: string): Day | undefined => (g.active?.personId === id ? g.active : g.days[id]);

function evidenceLine(b: Bubble): string {
  const sources = [...new Set(b.evidence.map((f) => f.source))].join(", ");
  return `${b.evidence.length > 1 ? `${b.evidence.length} records · ` : ""}${sources} · conf ${confDots(b.confidence!)}`;
}

/** update(fn) applies fn to the LATEST game state, so quick successive clicks never overwrite each other. */
export function ChapterPage({ g, update, index, onNext }: { g: Game; update: (fn: (g: Game) => Game) => void; index: number; onNext: () => void }) {
  const ch: Chapter = g.sweep.chapters[index]!;
  const [hl, setHl] = useState<Highlight>(null);
  const [draft, setDraft] = useState("");
  const noticing: Noticing | undefined = g.noticings[ch.id];
  const submitted = !!noticing?.note;
  const complete = isChapterComplete(g.sweep, ch.id);
  const canEnter = (id: string) => !g.active && !pendingNoticing(g) && currentChapter(g.sweep)?.id === ch.id && !g.sweep.visited.has(id);
  const last = index === g.sweep.chapters.length - 1;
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
    if (!day || !mid) return <div key={slot} className="pc blank">{day ? "…" : "not visited"}</div>;
    const m = momentById(mid)!;
    const p = person(id);
    const isNow = g.active?.personId === id && g.active.current === mid;
    const lit = hl && "proposal" in hl && hl.proposal.holders.includes(id) && hl.proposal.slot === slot;
    const bs = bubbles(src, id, mid).map((b) => {
      const popped = g.popped.includes(`${id}|${b.id}`);
      let s: BubbleState = popped ? "popped" : "idle";
      if (hl && "kind" in hl) s = b.kind === hl.kind ? "lit" : "faded";
      return { k: b.kind as IconKind, s, id: isNow ? b.id : undefined };
    });
    const html = scene({ u: 3, W: 92, H: 50, room: m.place, role: p.role as "teacher" | "admin", body: bodyOf(id), fx: FX[m.place], bsize: 24, bubbles: bs, crowd: m.place === "class" ? crowdOf(id) : undefined });
    return (
      <div key={slot} className={`pc${isNow ? " now" : ""}${lit ? " hit" : ""}`} onClick={isNow ? onTap : undefined} onKeyDown={isNow ? onTap : undefined}>
        <span className="t">{m.time} · {m.place === "class" ? "classroom" : m.place === "desk" ? "desk" : m.place}</span>
        <Svg html={html} />
      </div>
    );
  }

  function gutter(id: string) {
    const day = g.active!;
    const m = currentMoment(day)!;
    const all = bubbles(src, id, m.id);
    const popped = all.filter((b) => g.popped.includes(`${id}|${b.id}`));
    return (
      <div className="gut" aria-live="polite">
        <div className="mt">[{m.time} · {m.title}]</div>
        {popped.length === 0 && <div className="note">Tap the bubbles over {person(id).name.split(" ")[0]} to see what's on their mind.</div>}
        {popped.map((b) =>
          b.gap ? (
            <div key={b.id} className="ev gapcard">
              <Svg inline html={iconSvg("gap", 2, "#8a8778")} />
              <div><div className="f">{b.gap.question}</div><div className="meta">gap · nothing in the data says · logged ✓</div></div>
            </div>
          ) : (
            <div key={b.id} className="ev">
              <Svg inline html={iconSvg(b.kind as IconKind, 2)} />
              <div><div className="f">“{b.thought}”</div><div className="meta">↳ {evidenceLine(b)}</div></div>
            </div>
          ),
        )}
        <div className="choices">
          <span className="cap" style={{ color: "#55534a" }}>{popped.length ? "What next?" : `Pop a bubble first (${all.length} here)`}</span>
          {m.choices.map((c) => (
            <button key={c.id} className="btn" disabled={popped.length === 0} onClick={() => update((cur) => chooseOption(cur, c.id))}>
              <Svg inline html={lineIcon(c.icon)} /> {c.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const proposals = submitted ? proposalsOf(noticing!) : [];
  const decision = (pid: string) => (noticing?.decisions ?? {})[pid];

  return (
    <section className="dir">
      <div className="legend lbl">[Ch {index + 1} of {g.sweep.chapters.length} · {chapterLabel(ch)}]</div>
      <div className="top">
        <span className="lbl">Lens: {LENS_LABEL[g.lens]} › {chapterLabel(ch)}</span>
        <div className="bar" role="progressbar" aria-valuenow={progress(g.sweep)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress(g.sweep)}%` }} /></div>
        <span className="lbl">{seen} / {ch.personIds.length} here · {progress(g.sweep)}% of sweep</span>
      </div>
      <div className="row" style={{ marginBottom: 14 }}>
        {KINDS.map((k) => {
          const on = hl && "kind" in hl && hl.kind === k;
          return submitted ? (
            <button key={k} className={`chip${on ? " on" : ""}`} onClick={() => setHl(on ? null : { kind: k })}>
              <Svg inline html={iconSvg(k, 2, on ? "#fff" : "#14161a")} />{k}
            </button>
          ) : (
            <span key={k} className="chip lock" title="Unlocks after you write what you noticed"><Svg inline html={iconSvg(k, 2, "#8a8778")} />{k} · locked</span>
          );
        })}
      </div>
      <div className="pagewrap">
      {!submitted && <div className="note" style={{ margin: "-6px 0 14px" }}>The key unlocks at the end of the chapter, after you write what you noticed.</div>}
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
                  <span className="chip">{a.attributes.risk} risk</span>
                  {a.renewalInWeeks !== undefined && <span className="chip">renews in {a.renewalInWeeks} wks</span>}
                </div>
              </div>
            </div>,
            ...staff.flatMap((p) => {
              const visited = g.sweep.visited.has(p.id);
              const cells = [
                <div key={`${p.id}-who`} className="who">
                  {p.name}
                  <small>{p.role}{p.role === "teacher" ? ` · ${src.listClasses().find((c) => c.teacherId === p.id)?.name ?? ""}` : ""}</small>
                  {visited && <small>✓ visited</small>}
                  {canEnter(p.id) && <button className="btn" onClick={() => update((cur) => enterPerson(cur, p.id))}>Step in</button>}
                </div>,
                ...([0, 1, 2] as const).map((s) => <div key={`${p.id}-${s}`} style={{ display: "contents" }}>{panel(p.id, s)}</div>),
              ];
              if (g.active?.personId === p.id) cells.push(<div key={`${p.id}-gutpad`} />, <div key={`${p.id}-gut`} style={{ display: "contents" }}>{gutter(p.id)}</div>);
              return cells;
            }),
          ];
        })}
      </div>
      </div>

      {complete && (
        <div className="notice">
          <div>
            <div className="lbl" style={{ marginBottom: 8 }}>[1 · What did you notice?]</div>
            {submitted ? (
              <>
                <div className="said">{noticing!.note}</div>
                <div className="note" style={{ marginTop: 8 }}>Submitted · the key and the game's suggestions are unlocked</div>
              </>
            ) : (
              <>
                <textarea aria-label="What did you notice?" maxLength={600} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Across these people, what stands out to you?" />
                <div className="row" style={{ marginTop: 8, justifyContent: "space-between" }}>
                  <span className="note">Your words first. No hints until you submit.</span>
                  <button className="btn primary" disabled={!draft.trim()} onClick={() => update((cur) => submitChapterNote(cur, src, ch.id, draft))}><Svg inline html={lineIcon("check")} /> Submit</button>
                </div>
              </>
            )}
          </div>
          <div>
            <div className="lbl" style={{ marginBottom: 8 }}>[2 · The game suggests]</div>
            {!submitted && <div className="note">Locked until you submit what you noticed.</div>}
            {submitted && proposals.length === 0 && <div className="note">Nothing shared stands out across this chapter.</div>}
            {proposals.map((p) => {
              const sel = !!hl && "proposal" in hl && hl.proposal.id === p.id;
              return (
                <div key={p.id} className={`prop${sel ? " sel" : ""}`}>
                  <button
                    className="lab"
                    title="Show on the page"
                    onClick={() => {
                      setHl(sel ? null : { proposal: p });
                      if (!sel) requestAnimationFrame(() => document.querySelector(".pc.hit")?.scrollIntoView({ behavior: "smooth", block: "center" }));
                    }}
                  >
                    <b>{p.label}</b>
                    <small>{p.holders.length} of {p.of} {p.role}s · {sel ? "shown on the page" : "tap to show on the page"}</small>
                  </button>
                  <span className="row" style={{ flexWrap: "nowrap", gap: 6 }}>
                    <button className={`btn${decision(p.id) === "keep" ? " on" : ""}`} aria-pressed={decision(p.id) === "keep"} onClick={() => update((cur) => decideProposal(cur, ch.id, p.id, "keep"))}><Svg inline html={lineIcon("check", 16)} />Keep</button>
                    <button className={`btn${decision(p.id) === "drop" ? " on" : ""}`} aria-pressed={decision(p.id) === "drop"} onClick={() => update((cur) => decideProposal(cur, ch.id, p.id, "drop"))}><Svg inline html={lineIcon("x", 16)} />Drop</button>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {complete && (
        <div className="foot">
          <button className="btn primary" disabled={!submitted} onClick={() => { setHl(null); setDraft(""); onNext(); }}>
            {last ? "See the digest" : `Next chapter: ${chapterLabel(g.sweep.chapters[index + 1]!)}`} <Svg inline html={lineIcon("arrow", 18)} />
          </button>
        </div>
      )}
    </section>
  );
}
