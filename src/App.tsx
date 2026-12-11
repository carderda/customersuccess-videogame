import { useCallback, useEffect, useState } from "react";
import { newTownGame, type Game } from "./engine/game";
import { ChapterPage } from "./ui/ChapterPage";
import { ClosingScreen } from "./ui/ClosingScreen";
import { DigestScreen } from "./ui/DigestScreen";
import { MapScreen } from "./ui/MapScreen";
import { src } from "./ui/world";

type View = { kind: "map" } | { kind: "school"; accountId: string } | { kind: "closing" } | { kind: "digest" };

// spec: P2-M2-04 — the town map is the hub: school pages, the closing note and the digest all start from it.
export function App() {
  const [game, setGame] = useState<Game>(() => newTownGame(src));
  const [view, setView] = useState<View>({ kind: "map" });
  const [t, setT] = useState(15.5);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);
  /** update(fn) applies fn to the LATEST game state, so quick successive clicks never overwrite each other. */
  const update = useCallback((fn: (g: Game) => Game) => setGame((cur) => fn(cur)), []);
  const index = view.kind === "school" ? game.sweep.chapters.findIndex((c) => c.accountIds.includes(view.accountId)) : -1;

  return (
    <div className="wrap">
      <h1>Customer Success Videogame</h1>
      <p className="note" style={{ margin: "0 0 26px" }}>An invented edtech world. No real people or data.</p>
      {view.kind === "map" && (
        <MapScreen g={game} update={update} t={t} setT={setT} onOpen={(accountId) => setView({ kind: "school", accountId })} onFinish={() => setView({ kind: "closing" })} />
      )}
      {view.kind === "school" && index >= 0 && <ChapterPage key={view.accountId} g={game} update={update} index={index} onBack={() => setView({ kind: "map" })} />}
      {view.kind === "closing" && <ClosingScreen g={game} update={update} onBack={() => setView({ kind: "map" })} onDigest={() => setView({ kind: "digest" })} />}
      {view.kind === "digest" && <DigestScreen g={game} onRestart={() => { setGame(newTownGame(src)); setView({ kind: "map" }); }} />}
    </div>
  );
}
