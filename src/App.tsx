import { useEffect, useState } from "react";
import { newGame, type Game } from "./engine/game";
import type { Lens } from "./engine/sweep";
import { ChapterPage } from "./ui/ChapterPage";
import { DigestScreen } from "./ui/DigestScreen";
import { LensScreen } from "./ui/LensScreen";
import { src } from "./ui/world";

export function App() {
  const [lens, setLens] = useState<Lens>("risk");
  const [game, setGame] = useState<Game | null>(null);
  const [page, setPage] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page, done, game === null]);

  return (
    <div className="wrap">
      <h1>Customer Success Videogame</h1>
      <p className="note" style={{ margin: "0 0 26px" }}>An invented edtech world. No real people or data.</p>
      {!game && <LensScreen lens={lens} setLens={setLens} onStart={() => { setGame(newGame(src, lens)); setPage(0); setDone(false); }} />}
      {game && !done && (
        <ChapterPage
          key={page}
          g={game}
          update={(fn) => setGame((cur) => (cur ? fn(cur) : cur))}
          index={page}
          onNext={() => (page + 1 < game.sweep.chapters.length ? setPage(page + 1) : setDone(true))}
        />
      )}
      {game && done && <DigestScreen g={game} onRestart={() => setGame(null)} />}
    </div>
  );
}
