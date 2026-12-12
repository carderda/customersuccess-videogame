import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { newTownGame, type Game } from "./engine/game";
import { StripPage } from "./ui/StripPage";
import { addNote, notesOfWeek, type Notes } from "./engine/notes";
import { DigestScreen } from "./ui/DigestScreen";
import { MapScreen } from "./ui/MapScreen";
import { src } from "./ui/world";
import { clearSave, emptyRecord, loadGame, saveGame, type TermRecord, type View } from "./save";
import { logPlan, plansOfWeek } from "./engine/moves";
import { TownWeekly } from "./ui/TownWeekly";
import { currentWeek } from "./engine/term";
import { chooseWeek, finishWeek, newWeekLog, type WeekLog } from "./engine/weeks";
import { WeekBar } from "./ui/WeekBar";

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
  // spec: P2-M4-01, P2-M4-02 — the newest released week comes from today's date; a new run starts on the earliest missed week
  const current = currentWeek(src, new Date());
  const [log, setLog] = useState<WeekLog>(() => saved?.log ?? newWeekLog(current));
  // spec: P2-M4-07 — margin notes outlive each week's game: kept for the whole term
  const [notes, setNotes] = useState<Notes>(() => saved?.notes ?? {});
  const [game, setGame] = useState<Game>(() => saved?.game ?? newTownGame(src, (saved?.log ?? newWeekLog(current)).playing ?? Math.max(1, current)));
  // spec: P2-M4-08, P2-M4-09, P2-M4-11 — moves and bets, weekly reads and front pages read: kept for the whole term
  const [record, setRecord] = useState<TermRecord>(() => saved?.record ?? emptyRecord());
  const [view, setView] = useState<View>(() => (saved && (saved.view.kind !== "school" || hasSchool(saved.game, saved.view.accountId)) ? saved.view : { kind: "map" }));
  const [t, setT] = useState(15.5);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);
  // spec: P2-M2-04 rev 1 — save the run and the screen on every change, so a reload restores both.
  useEffect(() => saveGame(game, view, log, notes, record), [game, view, log, notes, record]);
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
  // a margin note counts as starting the week: skipping past it would hide the note for good
  const started = game.sweep.visited.size > 0 || !!game.active || (log.playing !== undefined && (notesOfWeek(notes, log.playing).length > 0 || plansOfWeek(record.plans, log.playing).length > 0));
  const pickWeek = (n: number) => {
    let next: WeekLog;
    try {
      next = chooseWeek(log, n, current, started);
    } catch (e) {
      console.warn(`ignored: ${(e as Error).message}`);
      return;
    }
    setLog(next);
    setGame(newTownGame(src, n));
  };
  // Finishing a week locks it and opens the next missed one (or, when caught up, shows the newest week read-only).
  const endWeek = () => {
    const next = finishWeek(log, current);
    setLog(next);
    setGame(newTownGame(src, next.playing ?? Math.max(1, current)));
    setView({ kind: "map" });
  };
  const writeNote = (personId: string, text: string) => {
    if (log.playing === undefined || game.week !== log.playing) return;
    const week = log.playing;
    setNotes((cur) => addNote(cur, personId, week, text));
  };

  const logMove = (accountId: string, p: Parameters<typeof logPlan>[3]) => {
    if (log.playing === undefined || game.week !== log.playing) return;
    const week = log.playing;
    setRecord((r) => {
      try {
        return { ...r, plans: logPlan(r.plans, accountId, week, p) };
      } catch (e) {
        console.warn(`ignored: ${(e as Error).message}`);
        return r;
      }
    });
  };
  const playing = log.playing !== undefined && game.week === log.playing ? log.playing : undefined;
  // spec: P2-M4-09 — a week opens on its front page until the player opens the town
  const paper = view.kind === "map" && playing !== undefined && !record.papers.includes(playing);
  const finish = () => setView({ kind: "digest" });

  return (
    <div className="wrap">
      <h1>Customer Success Videogame</h1>
      <p className="note" style={{ margin: "0 0 26px" }}>An invented edtech world. No real people or data.</p>
      {view.kind === "map" && <WeekBar log={log} current={current} started={started} onChoose={pickWeek} g={game} onFinish={paper ? undefined : finish} />}
      {paper && <TownWeekly week={playing!} plans={record.plans} onOpen={() => setRecord((r) => ({ ...r, papers: [...r.papers, playing!] }))} />}
      {view.kind === "map" && !paper && (
        <MapScreen g={game} t={t} setT={setT} log={log} notes={notes} onAddNote={writeNote} plans={record.plans} onLogPlan={logMove} canOpen={log.playing !== undefined} onOpen={(accountId) => log.playing !== undefined && setView({ kind: "school", accountId })} />
      )}
      {view.kind === "school" && hasSchool(game, view.accountId) && <StripPage key={view.accountId} g={game} update={update} accountId={view.accountId} onBack={toMap} log={log} notes={notes} onAddNote={writeNote} plans={record.plans} onLogPlan={playing !== undefined ? (p: Parameters<typeof logPlan>[3]) => logMove(view.accountId, p) : undefined} />}
      {view.kind === "digest" && (
        <DigestScreen week={game.week ?? Math.max(1, current)} plans={record.plans} notes={notes} read={record.reads[game.week ?? 0]}
          onRead={(text) => playing !== undefined && setRecord((r) => ({ ...r, reads: { ...r.reads, [playing]: text } }))}
          restartLabel={log.playing !== undefined ? `Finish week ${log.playing}` : "Back to the map"} onRestart={() => (log.playing !== undefined ? endWeek() : setView({ kind: "map" }))} />
      )}
    </div>
  );
}
