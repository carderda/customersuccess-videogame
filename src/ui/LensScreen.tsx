import { useLayoutEffect, useRef } from "react";
import { chapterLabel, chapters, LENS_LABEL, LENSES, type Lens } from "../engine/sweep";
import { lineIcon } from "./art";
import { Svg } from "./Svg";
import { account, crestFor, src } from "./world";

/** Sorting table: switching the lens re-sorts the school crests into chapter columns. */
export function LensScreen({ lens, setLens, onStart }: { lens: Lens; setLens: (l: Lens) => void; onStart: () => void }) {
  const ch = chapters(src, lens);
  const root = useRef<HTMLDivElement>(null);
  const before = useRef(new Map<string, DOMRect>());

  // FLIP: crests glide from their old column to the new one when the lens changes.
  useLayoutEffect(() => {
    const els = root.current?.querySelectorAll<HTMLElement>("[data-school]") ?? [];
    els.forEach((el) => {
      const old = before.current.get(el.dataset.school!);
      const now = el.getBoundingClientRect();
      if (old && (old.left !== now.left || old.top !== now.top)) {
        el.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: "none" }], { duration: 380, easing: "ease-in-out" });
      }
    });
  }, [lens]);
  const pick = (l: Lens) => {
    root.current?.querySelectorAll<HTMLElement>("[data-school]").forEach((el) => before.current.set(el.dataset.school!, el.getBoundingClientRect()));
    setLens(l);
  };

  return (
    <section className="dir">
      <div className="legend lbl">[Sweep] Pick a lens</div>
      <p className="sub">Schools sort into chapters by the lens you pick. You'll step into every teacher and admin, one chapter at a time, and finish with a to-do list, the gaps you found and the patterns worth sharing.</p>
      <div className="row" style={{ marginBottom: 18 }} role="radiogroup" aria-label="Lens">
        {LENSES.map((l) => (
          <button key={l} role="radio" aria-checked={l === lens} className={`btn${l === lens ? " on" : ""}`} onClick={() => pick(l)}>
            {LENS_LABEL[l]}
          </button>
        ))}
      </div>
      <div ref={root} className="table" style={{ gridTemplateColumns: `repeat(${ch.length}, 1fr)` }}>
        {ch.map((c, i) => (
          <div key={c.group} className={`scol${i === 0 ? " next" : ""}`}>
            <h4>
              <span>Ch {i + 1} · {chapterLabel(c)}</span>
              <span>{c.personIds.length} people</span>
            </h4>
            <div className="in">
              {c.accountIds.map((id) => (
                <div key={id} data-school={id} className="crest" title={account(id).name}>
                  <Svg html={crestFor(account(id))} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="foot">
        <button className="btn primary" onClick={onStart}>
          Start the sweep: chapter 1, {chapterLabel(ch[0]!)} <Svg inline html={lineIcon("arrow", 18)} />
        </button>
      </div>
    </section>
  );
}
