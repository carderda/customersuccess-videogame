import { describe, expect, it } from "vitest";
import { chooseWeek, finishWeek, newWeekLog, offeredWeeks, type WeekLog } from "../src/engine/weeks";

const played = (...ws: number[]): WeekLog => ({ done: Object.fromEntries(ws.map((w) => [w, "played"])), playing: undefined });

describe("[P2-M4-02] weeks: catch up or skip ahead", () => {
  it("[P2-M4-02] a new run lands on the earliest missed week", () => {
    expect(newWeekLog(7)).toEqual({ done: {}, playing: 1 });
    expect(newWeekLog(0)).toEqual({ done: {}, playing: undefined }); // before the term starts
  });

  it("[P2-M4-02] from week 4 played and week 8 current, exactly weeks 5–8 are offered", () => {
    expect(offeredWeeks(played(1, 2, 3, 4), 8)).toEqual([5, 6, 7, 8]);
  });

  it("[P2-M4-02] skipping to 7 marks 5 and 6 skipped", () => {
    const log = chooseWeek(played(1, 2, 3, 4), 7, 8, false);
    expect(log.done).toEqual({ 1: "played", 2: "played", 3: "played", 4: "played", 5: "skipped", 6: "skipped" });
    expect(log.playing).toBe(7);
    expect(offeredWeeks(log, 8)).toEqual([7, 8]);
  });

  it("[P2-M4-02] a skipped week stays skipped", () => {
    const log = chooseWeek(played(1, 2, 3, 4), 7, 8, false);
    expect(() => chooseWeek(log, 5, 8, false)).toThrow();
  });

  it("[P2-M4-02] a finished week can't be replayed", () => {
    const log = finishWeek({ done: {}, playing: 1 }, 7);
    expect(log.done[1]).toBe("played");
    expect(log.playing).toBe(2); // on to the next missed week
    expect(() => chooseWeek(log, 1, 7, false)).toThrow();
    expect(() => finishWeek({ done: { 1: "played" }, playing: 1 }, 7)).toThrow();
  });

  it("[P2-M4-02] future weeks can't be opened", () => {
    expect(() => chooseWeek(played(1, 2, 3, 4), 9, 8, false)).toThrow();
    expect(offeredWeeks(played(1, 2, 3, 4, 5, 6, 7, 8), 8)).toEqual([]);
    expect(finishWeek({ done: played(1, 2, 3, 4, 5, 6, 7).done, playing: 8 }, 8).playing).toBeUndefined(); // caught up
  });

  it("[P2-M4-02] once anything is played in a week, the week can't be swapped", () => {
    expect(() => chooseWeek({ done: {}, playing: 1 }, 3, 7, true)).toThrow();
    expect(chooseWeek({ done: {}, playing: 1 }, 3, 7, false).playing).toBe(3);
  });
});
