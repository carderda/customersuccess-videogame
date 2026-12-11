import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { newTownGame, type Game } from "./engine/game";
import { ChapterPage } from "./ui/ChapterPage";
import { ClosingScreen } from "./ui/ClosingScreen";
import { DigestScreen } from "./ui/DigestScreen";
import { MapScreen } from "./ui/MapScreen";
import { src } from "./ui/world";
import { clearSave, loadGame, saveGame, type View } from "./save";

const hashOf = (v: View) => (v.kind === "school" ? `#school/${encodeURIComponent(v.accountId)}` : "");
const hasSchool = (g: Game, accountId: string) => g.sweep.chapters.some((c) => c.accountIds.includes(accountId));

/** Anything that still throws shows a way to start again instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const restart = () => {
      clearSave();
      history.replaceState(null, "", location.pathname + location.search);
      location.reload();
    };
    return (
      <div className="wrap">
        <section className="dir" role="alert">
          <div className="legend lbl">[Something went wrong]</div>
          <p className="sub">Something went wrong and the game stopped. Start a fresh sweep to keep playing.</p>
          <button className="btn primary" onClick={restart}>Start again</button>
        </section>
      </div>
    );
  }
}

// spec: P2-M2-04 — the town map is the hub: school pages, the closing note and the digest all start from it.
export function App() {
  const [saved] = useState(loadGame);
  const [game, setGame] = useState<Game>(() => saved?.game ?? newTownGame(src));
  const [view, setView] = useState<View>(() => (saved && (saved.view.kind !== "school" || hasSchool(saved.game, saved.view.accountId)) ? saved.view : { kind: "map" }));
  const [t, setT] = useState(15.5);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);
  // spec: P2-M2-04 rev 1 — save the run and the screen on every change, so a reload restores both.
  useEffect(() => saveGame(game, view), [game, view]);
  // A school page gets its own history entry, so browser Back returns to the map instead of leaving the app.
  useEffect(() => {
    const h = hashOf(view);
    if (h && location.hash !== h) history.pushState({ sweepSchool: true }, "", h);
    else if (!h && location.hash.startsWith("#school/")) history.replaceState(null, "", location.pathname + location.search);
  }, [view]);
  const live = useRef({ game, view });
  live.current = { game, view };
  useEffect(() => {
    const onPop = () => {
      const { game: g, view: v } = live.current;
      const m = location.hash.match(/^#school\/(.+)$/);
      const id = m && decodeURIComponent(m[1]!);
      if (id && hasSchool(g, id)) return setView({ kind: "school", accountId: id });
      if (v.kind !== "school") return; // Back only ever leaves a school page; other screens stay put
      // a person mid-day must finish before the player leaves the page: stay put
      if (g.active) return history.pushState({ sweepSchool: true }, "", hashOf(v));
      setView({ kind: "map" });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  /**
   * update(fn) applies fn to the LATEST game state, so quick successive clicks never overwrite each other.
   * A click that is no longer valid by the time it runs (a second "Step in", a second last choice) leaves the game unchanged.
   */
  const update = useCallback(
    (fn: (g: Game) => Game) =>
      setGame((cur) => {
        try {
          return fn(cur);
        } catch (e) {
          console.warn(`ignored: ${(e as Error).message}`);
          return cur;
        }
      }),
    [],
  );
  const toMap = () => setView({ kind: "map" });
  const index = view.kind === "school" ? game.sweep.chapters.findIndex((c) => c.accountIds.includes(view.accountId)) : -1;

  return (
    <div className="wrap">
      <h1>Customer Success Videogame</h1>
      <p className="note" style={{ margin: "0 0 26px" }}>An invented edtech world. No real people or data.</p>
      {view.kind === "map" && (
        <MapScreen g={game} update={update} t={t} setT={setT} onOpen={(accountId) => setView({ kind: "school", accountId })} onFinish={() => setView({ kind: "closing" })} />
      )}
      {view.kind === "school" && index >= 0 && <ChapterPage key={view.accountId} g={game} update={update} index={index} onBack={toMap} />}
      {view.kind === "closing" && <ClosingScreen g={game} update={update} onBack={() => setView({ kind: "map" })} onDigest={() => setView({ kind: "digest" })} />}
      {view.kind === "digest" && <DigestScreen g={game} onRestart={() => { setGame(newTownGame(src)); setView({ kind: "map" }); }} />}
    </div>
  );
}
