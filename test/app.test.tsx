// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, ErrorBoundary } from "../src/App";

// every test starts a fresh run: the game is saved to localStorage and the screen to the URL hash
// The term is pinned to the calendar: every test runs on Sat 12 Dec 2026 (week 7). Only Date is faked.
beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-12T10:00:00"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
// Newer Chrome returns a Promise from scrollTo; an effect must not return it.
window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo;

/** Opens a school's ledger from the town map by its name (P2-M4-07). */
// P2-M4-09: each week opens on its front page; tests that start on the map open the town first (CHANGE 2026-12-12)
const openTown = () => { const o = screen.queryByRole("button", { name: "Open the town →" }); if (o) act(() => fireEvent.click(o)); };
function renderApp() {
  const r = render(<App />);
  openTown();
  return r;
}
/** P2-M4-11 (CHANGE 2026-12-12): Finish opens the weekly digest; your read goes in first. Replaces the closing note. */
const writeRead = (text: string) => {
  act(() => fireEvent.click(screen.getByRole("button", { name: /Finish/ })));
  act(() => fireEvent.change(screen.getByRole("textbox", { name: /Your words first/ }), { target: { value: text } }));
  act(() => fireEvent.click(screen.getByText("Submit")));
};
const openLedger = (name: RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Opens a school's page of strips: its sign opens the ledger, the ledger opens the page (P2-M4-05, P2-M4-07). */
const openSchool = (name: RegExp) => {
  openLedger(name);
  act(() => fireEvent.click(screen.getByRole("button", { name: /Open the school/ })));
};
/** Reads everyone on the open school page: taps every bubble on every strip. */
function playPage() {
  for (const b of [...document.querySelectorAll<HTMLButtonElement>(".strips .bub")]) act(() => fireEvent.click(b));
}
const backToMap = () => act(() => fireEvent.click([...document.querySelectorAll<HTMLButtonElement>(".foot button")].find((b) => /Back to the map/.test(b.textContent!))!));
/** Skips ahead to week n from the weeks bar above the map, as a player would. */
const skipTo = (n: number) => {
  act(() => fireEvent.click(screen.getByRole("button", { name: new RegExp(`^Week ${n},`) })));
  act(() => fireEvent.click(screen.getByRole("button", { name: "Skip ahead" })));
  openTown();
};
const setClock = (h: number) => act(() => fireEvent.change(screen.getByRole("slider", { name: "Time of day" }), { target: { value: String(h) } }));

describe("app walkthrough", () => {
  it("[P2-M2-01] the player starts on the town map at 0%, with every school in metro, regional or remote", () => {
    renderApp();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
    expect(document.querySelectorAll(".map .sch")).toHaveLength(6);
    expect(document.querySelectorAll(".map .home")).toHaveLength(18);
    expect(screen.getByRole("button", { name: /^Kestrel Bay College: metro/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Wattle Creek Virtual Academy: remote/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Finish/ }).hasAttribute("disabled")).toBe(true);
  });
});

describe("town map", () => {
  it("[P2-M2-02] at 9:40 pm only the late workers' windows glow, with their evidence on focus", () => {
    renderApp();
    setClock(21 + 40 / 60);
    const glowing = [...document.querySelectorAll(".win")].filter((w) => w.getAttribute("data-light") === "late").map((w) => w.getAttribute("data-person")).sort();
    expect(glowing).toEqual(["callum", "dana", "ines", "marco", "priya"]); // marks_after_9pm = yes in the seed
    act(() => fireEvent.focus(document.querySelector('.home[data-person="dana"]')!));
    const tip = screen.getByRole("tooltip").textContent!;
    expect(tip).toContain("still working at home");
    expect(tip).toContain("14 of the last 20 nights");
    expect(tip).toContain("usage log");
    setClock(10);
    expect(document.querySelectorAll('.win[data-light="late"]')).toHaveLength(0);
  });

  it("[P2-M2-02] at 7:40 am city staff walk and everyone else drives", () => {
    renderApp();
    setClock(7 + 40 / 60);
    expect(document.querySelector('.walker[data-person="dana"]')).not.toBeNull(); // Kestrel Bay: metro
    expect(document.querySelector('.ute[data-person="mae"]')).not.toBeNull(); // Wattle Creek: remote
    setClock(12);
    expect(document.querySelectorAll(".walker, .ute")).toHaveLength(0);
  });

  it("[P2-M2-03] fire on the high-risk schools, smoke on the medium ones; labels tag every sign", () => {
    renderApp();
    const fire = [...document.querySelectorAll(".sch")].filter((x) => x.querySelector('[data-signal="fire"]')).map((x) => x.getAttribute("aria-label")!.split(":")[0]).sort();
    const smoke = [...document.querySelectorAll(".sch")].filter((x) => x.querySelector('[data-signal="smoke"]')).map((x) => x.getAttribute("aria-label")!.split(":")[0]).sort();
    expect(fire).toEqual(["Harlow Grove Public School", "Kestrel Bay College"]);
    expect(smoke).toEqual(["Banksia Heights High", "Wattle Creek Virtual Academy"]);
    expect(document.querySelectorAll(".tag")).toHaveLength(0);
    act(() => fireEvent.click(screen.getByRole("radio", { name: "School type" })));
    const tagOf = (name: string) => [...document.querySelectorAll(".sch")].find((x) => x.getAttribute("aria-label")!.startsWith(name))!.querySelector(".tag")!.getAttribute("data-tag");
    expect(tagOf("Wattle Creek")).toBe("VIRTUAL SCHOOL");
    expect(tagOf("North Point")).toBe("TUTORING");
    act(() => fireEvent.click(screen.getByRole("radio", { name: "Risk" })));
    expect(tagOf("Red Gum")).toBe("LOW RISK");
    expect(tagOf("Kestrel Bay")).toBe("HIGH RISK");
  });

  it("[P2-M2-02] a top-row home's details open below it, and follow the clock while open", () => {
    renderApp();
    setClock(21 + 40 / 60);
    act(() => fireEvent.focus(document.querySelector('.home[data-person="ines"]')!));
    expect(screen.getByRole("tooltip").getAttribute("data-flip")).toBe("below");
    expect(screen.getByRole("tooltip").textContent).toContain("still working at home");
    setClock(10);
    expect(screen.getByRole("tooltip").textContent).toContain("10:00 am");
    expect(screen.getByRole("tooltip").textContent).not.toContain("still working at home");
  });

  it("[P2-M2-02] walkers and utes are drawn under the schools, so nobody covers a school's sign", () => {
    renderApp();
    setClock(7.95);
    const layer = document.querySelector(".commuters")!;
    expect(layer.querySelectorAll(".walker, .ute").length).toBeGreaterThan(0);
    for (const sch of document.querySelectorAll(".sch")) expect(layer.compareDocumentPosition(sch) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("[P2-M2-01] the key lists every mark on the map", () => {
    renderApp();
    const keys = [...document.querySelectorAll('[data-testid="map-key"] li')].map((li) => li.getAttribute("data-key"));
    for (const k of ["scenery", "school", "home", "tag", "glow", "lit", "fire", "smoke", "count", "played", "walker", "ute", "sealed", "dirt", "highway"]) expect(keys, k).toContain(k);
  });

  it("[P2-M2-03] a school's details show location, type, risk, weeks to renewal and staff played", () => {
    renderApp();
    act(() => fireEvent.focus(screen.getByRole("button", { name: /^Wattle Creek Virtual Academy:/ })));
    const tip = screen.getByRole("tooltip").textContent!;
    for (const w of ["remote", "virtual school", "medium risk", "renews in", "0 of 3 staff seen"]) expect(tip, w).toContain(w);
  });

  it("[P2-M2-03] each label setting tags all six school signs", () => {
    renderApp();
    for (const name of ["Risk", "School type"]) {
      act(() => fireEvent.click(screen.getByRole("radio", { name })));
      expect(document.querySelectorAll(".sch .tag"), name).toHaveLength(6);
    }
    act(() => fireEvent.click(screen.getByRole("radio", { name: "None" })));
    expect(document.querySelectorAll(".sch .tag")).toHaveLength(0);
  });

  it("[P2-M2-04] [P2-M4-05] any school opens first; everyone there is seen at once; back on the map they're marked", () => {
    renderApp();
    openSchool(/^Red Gum Learning Center:/);
    expect(screen.getByText("[School · Red Gum Learning Center · week 1]")).toBeTruthy();
    expect(document.querySelectorAll(".strips .srow")).toHaveLength(3);
    backToMap();
    expect(document.querySelectorAll('.home [data-played="yes"]')).toHaveLength(3);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("17"); // 3 of 18
    expect(screen.getByRole("button", { name: /Finish/ }).hasAttribute("disabled")).toBe(false);
  });

  it("[P2-M4-07] [P2-M4-11] note, finish, write your read, then the patterns unlock: all of it reaches the digest", () => {
    renderApp();
    openLedger(/^Kestrel Bay College:/);
    act(() => fireEvent.click(screen.getByRole("button", { name: "Add a margin note for Dana, week 1" })));
    act(() => fireEvent.change(screen.getByRole("textbox", { name: /Note on Dana/ }), { target: { value: "test-note essays still on paper" } }));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Save note" })));
    expect(screen.getByRole("note", { name: /test-note essays still on paper/ })).toBeTruthy();
    act(() => fireEvent.click(screen.getByRole("button", { name: /Open the school/ })));
    playPage();
    backToMap();
    act(() => fireEvent.click(screen.getByRole("button", { name: /Finish/ })));
    expect(document.querySelectorAll("[data-pattern]")).toHaveLength(0);
    expect(screen.getByText("Locked until you submit your read.")).toBeTruthy();
    act(() => fireEvent.change(screen.getByRole("textbox", { name: /Your words first/ }), { target: { value: "test-note late nights" } }));
    act(() => fireEvent.click(screen.getByText("Submit")));
    expect(screen.getByText("test-note late nights")).toBeTruthy();
    expect(document.querySelectorAll("[data-pattern]").length).toBeGreaterThanOrEqual(1);
    expect(document.querySelector('[data-section="notes"]')!.textContent).toContain("Dana Whitlow: test-note essays still on paper");
  }, 20_000);
});

describe("map signals", () => {
  const signOf = (name: string) => [...document.querySelectorAll(".sch")].find((x) => x.getAttribute("aria-label")!.startsWith(name))!;
  it("[P2-M3-01] every sign has its renewal row; 10 weeks or fewer is orange; no date is a gap", () => {
    renderApp();
    skipTo(7); // renewal counts down by week (P2-M4-03): these are week 7's numbers
    expect(signOf("Kestrel Bay").querySelector(".renew")!.textContent).toBe("RENEWS IN 6 WK");
    expect(signOf("Kestrel Bay").querySelector(".renew")!.getAttribute("data-soon")).toBe("yes");
    expect(signOf("Harlow Grove").querySelector(".renew")!.getAttribute("data-soon")).toBe("yes");
    expect(signOf("Banksia Heights").querySelector(".renew")!.textContent).toBe("RENEWS IN 20 WK");
    expect(signOf("Banksia Heights").querySelector(".renew")!.getAttribute("data-soon")).toBe("no");
    expect(signOf("Red Gum").querySelector(".renew")!.textContent).toBe("RENEWAL DATE ?");
    expect(document.querySelectorAll(".sch .renew")).toHaveLength(6);
  });

  it("[P2-M3-02] mailboxes and speech tabs sit on exactly the homes with that contact on file, with the date and detail on hover", () => {
    renderApp();
    const who = (sig: string) => [...document.querySelectorAll(`.home:has([data-signal="${sig}"])`)].map((h) => h.getAttribute("data-person")).sort();
    expect(who("ticket")).toEqual(["ines", "priya"]);
    expect(who("talk")).toEqual(["hale", "hamish", "ruth"]);
    act(() => fireEvent.focus(document.querySelector('.home[data-person="priya"]')!));
    expect(screen.getByRole("tooltip").textContent).toContain("support ticket · Nov 18: AI feedback too generic for 11th grade");
  });

  it("[P2-M3-03] nothing found shows until a person is played, then the kinds popped show over their roof", () => {
    renderApp();
    expect(document.querySelectorAll(".home .found")).toHaveLength(0);
    openSchool(/^Kestrel Bay College:/);
    playPage();
    backToMap();
    const tabs = [...document.querySelectorAll(".home .found")];
    expect(tabs.length).toBeGreaterThan(0);
    for (const t of tabs) {
      const kinds = t.getAttribute("data-found")!.split(",");
      expect(kinds.length).toBeLessThanOrEqual(3);
      expect(t.closest(".home")!.querySelector('[data-played="yes"]')).not.toBeNull();
    }
    const dana = document.querySelector('.home[data-person="dana"]')!;
    act(() => fireEvent.focus(dana));
    expect(screen.getByRole("tooltip").textContent).toContain(`you found: ${dana.querySelector(".found")!.getAttribute("data-found")!.split(",").map((k) => (k === "ai" ? "AI" : k)).join(", ")}`);
  });

  it("[P2-M3-04] fire and smoke sit above their own school, clear of its frame and its label tag", () => {
    renderApp();
    act(() => fireEvent.click(screen.getByRole("radio", { name: "Risk" }))); // tags on, so the tag is drawn
    /** One pixel rect in its school's coordinates, through the wrapper's translate and optional mirror. */
    const pixelOf = (m: Element, r: Element) => {
      const [tx, ty, sx = 1, sy = 1] = m.parentElement!.getAttribute("transform")!.match(/-?[\d.]+/g)!.map(Number);
      const [x, y, w, h] = ["x", "y", "width", "height"].map((k) => Number(r.getAttribute(k)));
      const xs = [tx! + sx * x!, tx! + sx * (x! + w!)], ys = [ty! + sy * y!, ty! + sy * (y! + h!)];
      return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
    };
    /** Box of a mark in its school's own coordinates, from its wrapper's translate and its pixel rects. */
    const boxOf = (m: Element) => {
      const ps = [...m.querySelectorAll("rect")].map((r) => pixelOf(m, r));
      return { l: Math.min(...ps.map((p) => p.l)), t: Math.min(...ps.map((p) => p.t)), r: Math.max(...ps.map((p) => p.r)), b: Math.max(...ps.map((p) => p.b)) };
    };
    const hits = (a: { l: number; t: number; r: number; b: number }, b: typeof a) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    const marks = document.querySelectorAll('.sch [data-signal="fire"], .sch [data-signal="smoke"]');
    expect(marks).toHaveLength(4);
    for (const m of marks) {
      const box = boxOf(m), tag = m.closest(".sch")!.querySelector(".tag rect")!;
      const tagBox = { l: Number(tag.getAttribute("x")), t: Number(tag.getAttribute("y")), r: Number(tag.getAttribute("x")) + Number(tag.getAttribute("width")), b: Number(tag.getAttribute("y")) + Number(tag.getAttribute("height")) };
      for (const r of m.querySelectorAll("rect")) expect(hits(pixelOf(m, r), tagBox), `a ${m.getAttribute("data-signal")} pixel hits the tag`).toBe(false);
      expect(box.b, "sits on the roof, not inside the frame").toBeLessThanOrEqual(0);
    }
  });

  it("[P2-M3-04] smoke rises from the top right like the fire: its first two puffs stay inside the school's right wall", () => {
    renderApp();
    const frame = document.querySelector(".sch .frame")!;
    const wall = Number(frame.getAttribute("x")) + Number(frame.getAttribute("width")); // right wall
    for (const m of document.querySelectorAll('.sch [data-signal="smoke"]')) {
      const [tx] = m.parentElement!.getAttribute("transform")!.match(/-?[\d.]+/g)!.map(Number);
      const fire = Number(document.querySelector('.sch [data-signal="fire"]')!.parentElement!.getAttribute("transform")!.match(/-?[\d.]+/g)![0]);
      expect(tx, "same x as the fire").toBe(fire);
      const puffs = [...m.querySelectorAll(":scope > g")];
      for (const g of puffs.slice(0, 2)) for (const r of g.querySelectorAll("rect")) expect(tx! + Number(r.getAttribute("x")) + Number(r.getAttribute("width"))).toBeLessThanOrEqual(wall);
    }
  });

  it("[P2-M3-04] the flame has a red edge, orange body and yellow core; the smoke is three soft puffs, each paler than the last", () => {
    renderApp();
    const fire = document.querySelector('[data-signal="fire"]')!;
    const fills = new Set([...fire.querySelectorAll("rect")].map((r) => r.getAttribute("fill")));
    for (const c of ["#e8590c", "#ff9f1c", "#ffd34d"]) expect(fills, c).toContain(c);
    const f = [...fire.querySelectorAll("rect")].map((r) => Number(r.getAttribute("x")) + Number(r.getAttribute("width")));
    expect(Math.max(...f), "about twice the M2 flame (15px wide)").toBeGreaterThanOrEqual(28);
    const smoke = document.querySelector('[data-signal="smoke"]')!;
    expect(smoke.querySelectorAll("[stroke]"), "no outline").toHaveLength(0);
    const ops = [...smoke.querySelectorAll(":scope > g")].map((g) => Number(g.getAttribute("opacity")));
    expect(ops).toHaveLength(3);
    expect(ops[0]!).toBeGreaterThan(ops[1]!);
    expect(ops[1]!).toBeGreaterThan(ops[2]!);
  });

  it("[P2-M3-05] the key lists the four new marks alongside fire and smoke", () => {
    renderApp();
    const keys = [...document.querySelectorAll('[data-testid="map-key"] li')].map((li) => li.getAttribute("data-key"));
    for (const k of ["renew", "ticket", "talk", "found", "fire", "smoke"]) expect(keys, k).toContain(k);
  });
});

describe("fast clicks", () => {
  it("[P2-M4-08] two quick bets in a row both count", () => {
    renderApp();
    openSchool(/^Kestrel Bay College:/);
    const bet = (who: string, w: string) => screen.getByRole("group", { name: new RegExp(`Your bet on ${who}`) }).querySelector<HTMLButtonElement>(`button:nth-child(${["cool", "mixed", "warm"].indexOf(w) + 1})`)!;
    act(() => { fireEvent.click(bet("Dana", "warm")); fireEvent.click(bet("Priya", "cool")); });
    expect(bet("Dana", "warm").getAttribute("aria-pressed")).toBe("true");
    expect(bet("Priya", "cool").getAttribute("aria-pressed")).toBe("true");
  }, 20_000); // plays a whole school through the real UI: slower on CI runners
});

describe("show, don't say", () => {
  it("[P2-M4-05] tapping a bubble shows the words at once in a big balloon, with source and confidence", () => {
    renderApp();
    openSchool(/^Kestrel Bay College:/);
    expect(document.querySelectorAll(".balloon")).toHaveLength(0);
    expect(document.querySelectorAll(".choices, .gut")).toHaveLength(0); // no choice buttons remain
    act(() => fireEvent.click(screen.getByRole("button", { name: /^Dana: call/ })));
    const b = screen.getByRole("status");
    expect(b.textContent).toContain("“I don't trust it with essays.”");
    expect(b.textContent).toMatch(/source: call · Tue, Oct 27, 4:10 PM/);
    expect(b.textContent).toContain("confidence: their own words");
  });

});

describe("bug fixes: crash, persistence, pins, digest export, bubble hit areas", () => {
  it("[P2-M4-05] two quick taps on one bubble count once and keep its balloon open", () => {
    renderApp();
    openSchool(/^Kestrel Bay College:/);
    const bub = screen.getByRole("button", { name: /^Dana: call/ });
    act(() => { fireEvent.click(bub); fireEvent.click(bub); });
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(bub.getAttribute("aria-expanded")).toBe("true");
  });

  it("[P2-M2-04] an unexpected error shows a way to start again, not a blank page", () => {
    const Boom = () => { throw new Error("boom"); };
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorBoundary><Boom /></ErrorBoundary>);
    quiet.mockRestore();
    expect(screen.getByRole("alert").textContent).toMatch(/went wrong/i);
    expect(screen.getByRole("button", { name: /Start again/ })).toBeTruthy();
  });

  it("[P2-M2-04] rev 1: a reload restores the game and the school page you were on", () => {
    renderApp();
    openSchool(/^Kestrel Bay College:/);
    playPage();
    const progressBefore = screen.getByRole("progressbar").getAttribute("aria-valuenow");
    expect(progressBefore).not.toBe("0");
    cleanup(); // "reload": a fresh App reads what was saved
    renderApp();
    expect(screen.getByText("[School · Kestrel Bay College · week 1]")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(progressBefore);
    backToMap();
    expect(document.querySelectorAll('.home [data-played="yes"]')).toHaveLength(4);
  }, 20_000);

  it("[P2-M2-04] rev 1: a saved game that fails to parse or is an older shape is ignored and cleared", () => {
    for (const bad of ["{not json", JSON.stringify({ v: 0, game: {}, view: { kind: "map" } })]) {
      localStorage.setItem("sweep-save", bad);
      renderApp();
      expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
      expect(localStorage.getItem("sweep-save") ?? "").not.toBe(bad);
      cleanup();
    }
  });

  it("[P2-M2-04] rev 1: browser Back from a school page returns to the map", async () => {
    renderApp();
    openSchool(/^Red Gum Learning Center:/);
    expect(location.hash).toMatch(/^#school\//);
    act(() => history.back());
    await waitFor(() => expect(document.querySelector(".map")).not.toBeNull());
    expect(location.hash).toBe("");
  });

  it("[P2-M4-05] every bubble on a strip is a real button, at least 44 by 44 on a phone", async () => {
    renderApp();
    openSchool(/^Kestrel Bay College:/);
    const bubs = document.querySelectorAll(".strips .bub");
    expect(bubs.length).toBeGreaterThan(0);
    for (const b of bubs) expect(b.tagName).toBe("BUTTON");
    const css = (await import("node:fs")).readFileSync(`${process.cwd()}/src/styles.css`, "utf8");
    const phone = css.slice(css.indexOf("/* strips: phone */"));
    expect(phone).toMatch(/\.strips \.bub\s*\{[^}]*min-height:\s*44px[^}]*min-width:\s*44px/);
  });

  it("[P2-M1-07] copy without clipboard permission says so; the download link is revoked later, not at once", async () => {
    renderApp();
    openSchool(/^Kestrel Bay College:/);
    playPage();
    backToMap();
    writeRead("test note");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("denied")) } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Copy markdown/ })));
    expect(await screen.findByText("Copy failed: use Download")).toBeTruthy();
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: () => "blob:test", revokeObjectURL: revoke });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole("button", { name: /Download markdown/ }));
      expect(revoke).not.toHaveBeenCalled();
      vi.advanceTimersByTime(60_000);
      expect(revoke).toHaveBeenCalledWith("blob:test");
    } finally {
      vi.useRealTimers();
      vi.restoreAllMocks();
    }
  }, 20_000);
});

describe("M4 weekly town: weeks, school facts, risk", () => {
  const weekState = (n: number) => document.querySelector(`.wk[data-week="${n}"]`)!.getAttribute("data-state");
  const weekBtn = (n: number) => screen.getByRole("button", { name: new RegExp(`^Week ${n},`) }) as HTMLButtonElement;
  const hoverSchool = (name: RegExp) => act(() => fireEvent.focus(screen.getByRole("button", { name })));
  const finishWeekFlow = () => writeRead("test-run read");

  it("[P2-M4-02] on 12 Dec a new run opens on week 1; weeks 2–7 are open; 8–10 are shut until they're released", () => {
    renderApp();
    expect(weekState(1)).toBe("playing");
    for (let w = 2; w <= 7; w++) expect(weekState(w)).toBe("open");
    for (let w = 8; w <= 10; w++) {
      expect(weekState(w)).toBe("future");
      expect(weekBtn(w).disabled).toBe(true);
    }
    expect(weekBtn(8).getAttribute("aria-label")).toContain("opens Mon Dec 14");
  });

  it("[P2-M4-02] skipping ahead to week 7 marks weeks 1–6 skipped, for good", () => {
    renderApp();
    act(() => fireEvent.click(weekBtn(7)));
    expect(screen.getByRole("dialog", { name: "Change week" }).textContent).toContain("Skip weeks 1–6 and play week 7?");
    act(() => fireEvent.click(screen.getByRole("button", { name: "Skip ahead" })));
    for (let w = 1; w <= 6; w++) {
      expect(weekState(w)).toBe("skipped");
      expect(weekBtn(w).disabled).toBe(true);
    }
    expect(weekState(7)).toBe("playing");
  });

  it("[P2-M4-02] Cancel keeps the week; once a week is under way it can't be swapped", () => {
    renderApp();
    act(() => fireEvent.click(weekBtn(3)));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Cancel" })));
    expect(weekState(1)).toBe("playing");
    openSchool(/^Kestrel Bay College:/);
    playPage();
    backToMap();
    expect(weekBtn(3).disabled).toBe(true);
    expect(weekBtn(3).getAttribute("aria-label")).toContain("finish week 1 first");
  }, 20_000);

  it("[P2-M4-02] finishing a week locks it and opens the next missed one; a reload keeps it", () => {
    renderApp();
    openSchool(/^North Point Tutoring:/);
    playPage();
    backToMap();
    finishWeekFlow();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Finish week 1" })));
    expect(weekState(1)).toBe("played");
    expect(weekBtn(1).disabled).toBe(true);
    expect(weekState(2)).toBe("playing");
    cleanup();
    renderApp();
    expect(weekState(1)).toBe("played");
    expect(weekState(2)).toBe("playing");
  }, 20_000);

  it("[P2-M4-03] a school's hover and page show the week's facts; an unknown signer is a gap", () => {
    renderApp();
    skipTo(7);
    hoverSchool(/^Kestrel Bay College:/);
    const tip = screen.getByRole("tooltip").textContent!;
    for (const w of ["2 of 5 seats used this week", "champion ?", "signer: Mr Hale (last email Nov 30)", "$18,000/yr"]) expect(tip, w).toContain(w);
    hoverSchool(/^North Point Tutoring:/);
    expect(screen.getByRole("tooltip").textContent).toContain("signer ?");
    expect(screen.getByRole("tooltip").textContent).toContain("expansion: a second center opening in spring");
    openSchool(/^Kestrel Bay College:/);
    const box = document.querySelector('.facts[data-account="kestrel-bay"]')!;
    expect(box.textContent).toContain("[Week 7 · facts]");
    expect(box.textContent).toContain("2 of 5 seats used this week");
  });

  it("[P2-M4-04] fire and smoke follow the week's risk, and every fire or smoke gives two reasons on hover", () => {
    renderApp();
    const kestrel = () => [...document.querySelectorAll(".sch")].find((x) => x.getAttribute("aria-label")!.startsWith("Kestrel Bay"))!;
    expect(kestrel().getAttribute("data-risk")).toBe("high"); // week 1: handed over as high risk
    expect(kestrel().querySelector("[data-signal=fire]")).toBeTruthy();
    skipTo(7);
    expect(kestrel().getAttribute("data-risk")).toBe("medium");
    expect(kestrel().querySelector("[data-signal=fire]")).toBeNull();
    expect(kestrel().querySelector("[data-signal=smoke]")).toBeTruthy();
    for (const s of document.querySelectorAll(".sch")) {
      if (s.getAttribute("data-risk") === "low") continue;
      act(() => fireEvent.focus(s));
      const why = [...screen.getByRole("tooltip").querySelectorAll("*")].map((e) => e.textContent!).find((t) => t.startsWith("why: "));
      expect(why, s.getAttribute("aria-label")!).toMatch(/^why: [^·]+ · [^·]+$/);
    }
  });
});

describe("M4 review fixes: the skip warning when caught up", () => {
  it("[P2-M4-02] when caught up and two new weeks are out, picking the later one warns that the earlier is skipped", () => {
    localStorage.setItem("sweep-save", "");
    vi.setSystemTime(new Date("2027-01-05T10:00:00")); // week 9
    const done = { 1: "skipped", 2: "skipped", 3: "skipped", 4: "skipped", 5: "skipped", 6: "skipped", 7: "played" };
    renderApp();
    // reach "caught up through week 7" the way a player would is long; seed the save the app itself writes
    cleanup();
    const raw = JSON.parse(localStorage.getItem("sweep-save")!);
    localStorage.setItem("sweep-save", JSON.stringify({ ...raw, log: { done, playing: undefined } }));
    renderApp();
    act(() => fireEvent.click(screen.getByRole("button", { name: /^Week 9,/ })));
    expect(screen.getByRole("dialog", { name: "Change week" }).textContent).toContain("Skip week 8 and play week 9?");
    expect(screen.getByRole("status").textContent).toContain("weeks 8, 9 are out");
  });
});

describe("M4 review fixes: before the term", () => {
  it("[P2-M4-01] before Mon 26 Oct the map still loads and says when the term starts", () => {
    vi.setSystemTime(new Date("2026-10-20T10:00:00"));
    renderApp();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("The term starts Mon Oct 26");
    expect((screen.getByRole("button", { name: /^Week 1,/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("M4 PR 2: strips, thermometer, ledger", () => {
  let clicks = 0;
  const click = (el: Element) => { clicks++; act(() => fireEvent.click(el)); };

  it("[P2-M4-05] every task in the week's data is on the strip with the right mark", async () => {
    const { seedSource } = await import("../src/seed/seedSource");
    const s = seedSource();
    renderApp();
    skipTo(7);
    openSchool(/^Harlow Grove Public School:/);
    for (const row of document.querySelectorAll<HTMLElement>(".strips .srow")) {
      const id = row.dataset.person!;
      const tasks = s.listWeekItems(id).filter((i) => i.week === 7 && i.kind === "task" && new Date(i.at) <= new Date());
      const chips = [...row.querySelectorAll<HTMLElement>(".chip")].map((c) => c.dataset.mode);
      expect(chips.sort(), id).toEqual(tasks.map((t) => t.task!.mode).sort());
    }
  });

  it("[P2-M4-05] a scripted full weekly sweep (every school, every bubble) takes at most 60 clicks", () => {
    renderApp();
    skipTo(7);
    clicks = 2; // the two clicks of skipTo
    const names = [/^Kestrel Bay College:/, /^Harlow Grove Public School:/, /^Banksia Heights High:/, /^Wattle Creek Virtual Academy:/, /^North Point Tutoring:/, /^Red Gum Learning Center:/];
    for (const n of names) {
      click(screen.getByRole("button", { name: n }));
      click(screen.getByRole("button", { name: /Open the school/ }));
      for (const b of [...document.querySelectorAll(".strips .bub")]) click(b);
      click([...document.querySelectorAll(".foot button")].find((b) => /Back to the map/.test(b.textContent!))!);
    }
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
    expect(clicks).toBeLessThanOrEqual(60);
  }, 20_000);

  it("[P2-M4-06] each thermometer shows its warmth and, on focus, the evidence behind it", () => {
    renderApp();
    skipTo(7);
    openSchool(/^Harlow Grove Public School:/);
    const ines = document.querySelector('.srow[data-person="ines"] .thermo')!;
    expect(ines.getAttribute("data-warmth")).toBe("mixed");
    expect(ines.querySelector(".ev")!.textContent).toContain("Offline upload worked");
  });

  it("[P2-M4-07] a note written in week 3 shows in that person's week-3 cell, and stays there in week 4", () => {
    renderApp();
    skipTo(3);
    openLedger(/^Kestrel Bay College:/);
    act(() => fireEvent.click(screen.getByRole("button", { name: "Add a margin note for Priya, week 3" })));
    act(() => fireEvent.change(screen.getByRole("textbox", { name: /Note on Priya/ }), { target: { value: "test-note asked about rubrics" } }));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Save note" })));
    const cell = () => document.querySelector('.ledger-panel tr[data-person="priya"] td[data-week="3"]')!;
    expect(cell().querySelector(".nm")!.getAttribute("aria-label")).toContain("test-note asked about rubrics");
    // finish week 3 and come back in week 4
    act(() => fireEvent.click(screen.getByRole("button", { name: /Open the school/ })));
    backToMap();
    writeRead("test note");
    expect(document.querySelector('[data-section="notes"]')!.textContent).toContain("Priya Anand: test-note asked about rubrics");
    act(() => fireEvent.click(screen.getByRole("button", { name: "Finish week 3" })));
    openTown();
    openLedger(/^Kestrel Bay College:/);
    expect(cell().querySelector(".nm")!.getAttribute("aria-label")).toContain("test-note asked about rubrics");
    expect(document.querySelector('.ledger-panel tr[data-person="priya"] td[data-week="4"] .nm')).toBeNull();
  }, 20_000);

  it("[P2-M4-07] hovering a row's house mark lights exactly that home on the map", () => {
    renderApp();
    openLedger(/^Kestrel Bay College:/);
    act(() => fireEvent.mouseEnter(screen.getByRole("button", { name: "Light Callum's home on the map" })));
    const lit = [...document.querySelectorAll('.home[data-lit="yes"]')].map((h) => h.getAttribute("data-person"));
    expect(lit).toEqual(["callum"]);
    act(() => fireEvent.mouseLeave(screen.getByRole("button", { name: "Light Callum's home on the map" })));
    expect(document.querySelectorAll('.home[data-lit="yes"]')).toHaveLength(0);
  });

  it("[P2-M4-07] skipped and future weeks look different from played ones; rows never repeat the school name", () => {
    renderApp();
    skipTo(3);
    openLedger(/^Kestrel Bay College:/);
    const heads = [...document.querySelectorAll<HTMLElement>(".ledger-panel thead th[data-weeks]")].map((th) => `${th.className}:${th.dataset.weeks}`);
    expect(heads).toEqual(["skipped:1,2", "now:3", "ahead:4,5,6,7,8,9,10"]);
    expect(document.querySelectorAll('.ledger-panel td.skipped .thermo, .ledger-panel td.ahead .thermo')).toHaveLength(0);
    expect(document.querySelector(".ledger-panel tbody")!.textContent).not.toContain("Kestrel");
  });
});

describe("M4 PR 2 review fixes", () => {
  it("[P2-M4-07] a title stays with the name: 'Light Mr Hale's home', and a tap on ⌂ toggles the light", () => {
    renderApp();
    openLedger(/^Kestrel Bay College:/);
    const mark = screen.getByRole("button", { name: "Light Mr Hale's home on the map" });
    act(() => { fireEvent.pointerDown(mark, { pointerType: "touch" }); fireEvent.mouseEnter(mark); fireEvent.click(mark); });
    expect([...document.querySelectorAll('.home[data-lit="yes"]')].map((h) => h.getAttribute("data-person"))).toEqual(["hale"]);
    act(() => fireEvent.click(mark));
    expect(document.querySelectorAll('.home[data-lit="yes"]')).toHaveLength(0);
  });
  it("[P2-M4-05] the school page says how many weeks to renewal", () => {
    renderApp();
    skipTo(7);
    openSchool(/^Kestrel Bay College:/);
    expect(screen.getByLabelText("6 weeks to renewal")).toBeTruthy();
  });
});

describe("[P2-M4-07] ledger pops up over the whole map", () => {
  it("[P2-M4-07] a school opens its ledger; a click elsewhere on the map closes it", () => {
    renderApp();
    openLedger(/^Kestrel Bay College:/);
    expect(document.querySelector(".ledger-pop .ledger-panel")).toBeTruthy();
    act(() => fireEvent.click(document.querySelector(".mapbox svg.map")!));
    expect(document.querySelector(".ledger-panel")).toBeNull();
  });
});

describe("M4 review round 2 fixes", () => {
  it("[P2-M4-02] [P2-M4-07] a margin note starts the week: you can't skip past it and lose the note", () => {
    renderApp();
    openLedger(/^Kestrel Bay College:/);
    act(() => fireEvent.click(screen.getByRole("button", { name: /Add a margin note for Dana/ })));
    act(() => fireEvent.change(screen.getByLabelText(/Note on Dana/), { target: { value: "test-r2 keep me" } }));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Save note" })));
    expect((screen.getByRole("button", { name: /^Week 7,/ }) as HTMLButtonElement).disabled).toBe(true);
  });
  it("[P2-M4-07] opening a ledger moves focus into it and hides the school's hover card; Escape closes it and refocuses the school", () => {
    renderApp();
    const sign = screen.getByRole("button", { name: /^Kestrel Bay College:/ });
    act(() => fireEvent.mouseMove(sign));
    act(() => fireEvent.click(sign));
    expect(document.activeElement?.closest(".ledger-panel")).toBeTruthy();
    expect(document.querySelector(".mtip")).toBeNull();
    act(() => fireEvent.keyDown(window, { key: "Escape" }));
    expect(document.querySelector(".ledger-panel")).toBeNull();
    expect(document.activeElement).toBe(sign);
  });
});

describe("M4 PR 3: moves and bets, front page, understood, weekly digest", () => {
  const nowCell = (who: string, wk: number) => document.querySelector(`.ledger-panel tr[data-person="${who}"] td[data-week="${wk}"] .thermo`)!;
  const logMove = (move: string, bets: Record<string, string> = {}) => {
    act(() => fireEvent.click(screen.getByRole("button", { name: move })));
    for (const [who, w] of Object.entries(bets)) {
      const g = screen.getByRole("group", { name: new RegExp(`Your bet on ${who}`) });
      act(() => fireEvent.click([...g.querySelectorAll("button")].find((b) => b.textContent === w)!));
    }
    act(() => fireEvent.click(screen.getByRole("button", { name: "Log move and bets" })));
  };

  it("[P2-M4-06] this week's thermometer stays empty until you open the school; then it fills in", () => {
    renderApp();
    openLedger(/^Kestrel Bay College:/);
    expect(nowCell("dana", 1).getAttribute("data-warmth")).toBe("held");
    expect(nowCell("dana", 1).getAttribute("aria-label")).toMatch(/Open the school to read this week/);
    act(() => fireEvent.click(screen.getByRole("button", { name: /Open the school/ })));
    backToMap();
    openLedger(/^Kestrel Bay College:/);
    expect(nowCell("dana", 1).getAttribute("data-warmth")).not.toBe("held");
  });

  it("[P2-M4-08] [P2-M4-09] a bet made in week 1 is listed on week 2's front page and drawn dashed in week 2; the reaction matches the move", async () => {
    const { reactions } = await import("../src/seed/reactions");
    const { warmthOf } = await import("../src/engine/warmth");
    const { seedSource } = await import("../src/seed/seedSource");
    renderApp();
    openSchool(/^Kestrel Bay College:/);
    logMove("Book a check-in", { Dana: "warm" });
    expect(document.querySelector(".lmove .logged")!.textContent).toMatch(/Book a check-in with Dana Whitlow.*logged: final/);
    expect(screen.queryByRole("button", { name: "Log move and bets" })).toBeNull(); // no undo
    backToMap();
    writeRead("test-read week 1");
    act(() => fireEvent.click(screen.getByRole("button", { name: "Finish week 1" })));
    const paper = screen.getByRole("region", { name: /The Town Weekly, week 2/ });
    expect(paper.querySelector('[data-person="dana"]')!.textContent).toMatch(/You expected Dana Whitlow to warm up/);
    expect(paper.querySelectorAll("li[data-person]")).toHaveLength(1);
    openTown();
    openLedger(/^Kestrel Bay College:/);
    expect(nowCell("dana", 2).querySelector(".bet")!.getAttribute("data-bet")).toBe("warm");
    expect(nowCell("dana", 2).getAttribute("data-warmth")).toBe("held"); // result waits until the school is opened
    act(() => fireEvent.click(screen.getByRole("button", { name: /Open the school/ })));
    const w = warmthOf(seedSource(), "dana", 2).warmth!;
    expect(document.querySelector(".lreply .reply")!.textContent).toContain(reactions["kestrel-bay"]!["check-in"][w]);
  }, 20_000);

  it("[P2-M4-09] week 1 opens on one framed line with no bets; Finish sits on the week bar", () => {
    render(<App />);
    const paper = screen.getByRole("region", { name: /The Town Weekly, week 1/ });
    expect(paper.textContent).toContain("Your first week with six schools");
    expect(paper.querySelector('[aria-label="Your forecasts"]')).toBeNull();
    openTown();
    expect(screen.getByRole("button", { name: /Finish/ }).closest(".weeks")).toBeTruthy();
  });

  it("[P2-M4-10] the understood stamp needs strips read, off-platform bubbles tapped and a move; fire stays", () => {
    renderApp();
    const sign = (n: string) => [...document.querySelectorAll(".sch")].find((x) => x.getAttribute("aria-label")!.startsWith(n))!;
    openSchool(/^Kestrel Bay College:/);
    backToMap();
    expect(sign("Kestrel Bay").querySelector(".stamp")).toBeNull();
    openSchool(/^Kestrel Bay College:/);
    playPage();
    logMove("Wait");
    backToMap();
    expect(sign("Kestrel Bay").querySelector(".stamp")).toBeTruthy();
    expect(sign("Kestrel Bay").querySelector('[data-signal="fire"]')).toBeTruthy();
    expect(document.querySelectorAll(".sch .stamp")).toHaveLength(1);
  }, 20_000);

  it("[P2-M4-11] the reader filter previews one reader's copy: product sees no bets or next moves", () => {
    renderApp();
    openSchool(/^Kestrel Bay College:/);
    backToMap();
    writeRead("test-read");
    const sections = () => [...document.querySelectorAll(".mrow")].map((r) => r.getAttribute("data-section"));
    expect(sections()).toEqual(expect.arrayContaining(["read", "since", "off", "patterns", "next"]));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Product" })));
    expect(sections()).toEqual(["read", "off", "patterns"]);
  }, 20_000);
});
