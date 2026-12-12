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

/** Opens a school's page from the town map by its name. */
const openSchool = (name: RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Plays everyone on the open school page: taps every bubble, takes the first choice each time. */
function playPage() {
  for (let guard = 0; guard < 60; guard++) {
    if (document.querySelector(".gut")) {
      act(() => document.querySelectorAll(".pc.now [data-bubble]").forEach((b) => fireEvent.click(b)));
      act(() => fireEvent.click([...document.querySelectorAll<HTMLButtonElement>(".gut .choices button")].find((b) => !b.disabled)!));
      continue;
    }
    const step = document.querySelector<HTMLButtonElement>(".who button");
    if (!step) return;
    act(() => fireEvent.click(step));
  }
}
const backToMap = () => act(() => fireEvent.click([...document.querySelectorAll<HTMLButtonElement>(".foot button")].find((b) => /Back to the map/.test(b.textContent!))!));
/** Skips ahead to week n from the weeks bar above the map, as a player would. */
const skipTo = (n: number) => {
  act(() => fireEvent.click(screen.getByRole("button", { name: new RegExp(`^Week ${n},`) })));
  act(() => fireEvent.click(screen.getByRole("button", { name: "Skip ahead" })));
};
const setClock = (h: number) => act(() => fireEvent.change(screen.getByRole("slider", { name: "Time of day" }), { target: { value: String(h) } }));

describe("app walkthrough", () => {
  it("[P2-M2-01] the player starts on the town map at 0%, with every school in metro, regional or remote", () => {
    render(<App />);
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
    render(<App />);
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
    render(<App />);
    setClock(7 + 40 / 60);
    expect(document.querySelector('.walker[data-person="dana"]')).not.toBeNull(); // Kestrel Bay: metro
    expect(document.querySelector('.ute[data-person="mae"]')).not.toBeNull(); // Wattle Creek: remote
    setClock(12);
    expect(document.querySelectorAll(".walker, .ute")).toHaveLength(0);
  });

  it("[P2-M2-03] fire on the high-risk schools, smoke on the medium ones; labels tag every sign", () => {
    render(<App />);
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
    render(<App />);
    setClock(21 + 40 / 60);
    act(() => fireEvent.focus(document.querySelector('.home[data-person="ines"]')!));
    expect(screen.getByRole("tooltip").getAttribute("data-flip")).toBe("below");
    expect(screen.getByRole("tooltip").textContent).toContain("still working at home");
    setClock(10);
    expect(screen.getByRole("tooltip").textContent).toContain("10:00 am");
    expect(screen.getByRole("tooltip").textContent).not.toContain("still working at home");
  });

  it("[P2-M2-02] walkers and utes are drawn under the schools, so nobody covers a school's sign", () => {
    render(<App />);
    setClock(7.95);
    const layer = document.querySelector(".commuters")!;
    expect(layer.querySelectorAll(".walker, .ute").length).toBeGreaterThan(0);
    for (const sch of document.querySelectorAll(".sch")) expect(layer.compareDocumentPosition(sch) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("[P2-M2-01] the key lists every mark on the map", () => {
    render(<App />);
    const keys = [...document.querySelectorAll('[data-testid="map-key"] li')].map((li) => li.getAttribute("data-key"));
    for (const k of ["scenery", "school", "home", "tag", "glow", "lit", "fire", "smoke", "count", "played", "walker", "ute", "sealed", "dirt", "highway"]) expect(keys, k).toContain(k);
  });

  it("[P2-M2-03] a school's details show location, type, risk, weeks to renewal and staff played", () => {
    render(<App />);
    act(() => fireEvent.focus(screen.getByRole("button", { name: /^Wattle Creek Virtual Academy:/ })));
    const tip = screen.getByRole("tooltip").textContent!;
    for (const w of ["remote", "virtual school", "medium risk", "renews in", "0 of 3 staff played"]) expect(tip, w).toContain(w);
  });

  it("[P2-M2-03] each label setting tags all six school signs", () => {
    render(<App />);
    for (const name of ["Risk", "School type"]) {
      act(() => fireEvent.click(screen.getByRole("radio", { name })));
      expect(document.querySelectorAll(".sch .tag"), name).toHaveLength(6);
    }
    act(() => fireEvent.click(screen.getByRole("radio", { name: "None" })));
    expect(document.querySelectorAll(".sch .tag")).toHaveLength(0);
  });

  it("[P2-M2-04] any school opens first; its people play in any order; back on the map they're marked played", () => {
    render(<App />);
    openSchool(/^Red Gum Learning Center:/);
    expect(screen.getByText("[School · Red Gum Learning Center]")).toBeTruthy();
    // the admin first: the last Step in button on the page
    const steps = [...document.querySelectorAll<HTMLButtonElement>(".who button")];
    act(() => fireEvent.click(steps[steps.length - 1]!));
    expect(screen.getAllByRole("button", { name: /Back to the map/ }).every((b) => b.hasAttribute("disabled"))).toBe(true);
    playPage();
    backToMap();
    expect(document.querySelectorAll('.home [data-played="yes"]')).toHaveLength(3);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("17"); // 3 of 18
    expect(screen.getByRole("button", { name: /Finish/ }).hasAttribute("disabled")).toBe(false);
  });

  it("[P2-M2-05] [P2-M1-07] pin, finish, write the closing note, then keep a suggestion: all of it reaches the digest", () => {
    render(<App />);
    setClock(21 + 40 / 60);
    act(() => fireEvent.change(screen.getByRole("textbox", { name: "Pin what you notice" }), { target: { value: "test-pin lights on at Kestrel Bay" } }));
    act(() => fireEvent.click(screen.getByRole("button", { name: /Pin it/ })));
    expect(screen.getByText("test-pin lights on at Kestrel Bay")).toBeTruthy();
    openSchool(/^Kestrel Bay College:/);
    playPage();
    backToMap();
    act(() => fireEvent.click(screen.getByRole("button", { name: /Finish/ })));
    expect(document.querySelectorAll(".prop")).toHaveLength(0);
    expect(screen.getByText("Locked until you submit what you noticed.")).toBeTruthy();
    act(() => fireEvent.change(screen.getByRole("textbox", { name: "What did you notice?" }), { target: { value: "test-note late nights" } }));
    act(() => fireEvent.click(screen.getByText("Submit")));
    const keep = [...document.querySelectorAll<HTMLButtonElement>(".prop button")].find((b) => b.textContent === "Keep")!;
    act(() => fireEvent.click(keep));
    act(() => fireEvent.click(screen.getByText(/See the digest/)));
    expect(screen.getByText("test-note late nights")).toBeTruthy();
    expect(screen.getByText("Pinned at 9:40 pm")).toBeTruthy();
    expect(screen.getByText(/Schools not visited · 5/)).toBeTruthy();
  }, 20_000);
});

describe("map signals", () => {
  const signOf = (name: string) => [...document.querySelectorAll(".sch")].find((x) => x.getAttribute("aria-label")!.startsWith(name))!;
  it("[P2-M3-01] every sign has its renewal row; 10 weeks or fewer is orange; no date is a gap", () => {
    render(<App />);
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
    render(<App />);
    const who = (sig: string) => [...document.querySelectorAll(`.home:has([data-signal="${sig}"])`)].map((h) => h.getAttribute("data-person")).sort();
    expect(who("ticket")).toEqual(["ines", "priya"]);
    expect(who("talk")).toEqual(["hale", "hamish", "ruth"]);
    act(() => fireEvent.focus(document.querySelector('.home[data-person="priya"]')!));
    expect(screen.getByRole("tooltip").textContent).toContain("support ticket · Nov 18: AI feedback too generic for 11th grade");
  });

  it("[P2-M3-03] nothing found shows until a person is played, then the kinds popped show over their roof", () => {
    render(<App />);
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
    render(<App />);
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
    render(<App />);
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
    render(<App />);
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
    render(<App />);
    const keys = [...document.querySelectorAll('[data-testid="map-key"] li')].map((li) => li.getAttribute("data-key"));
    for (const k of ["renew", "ticket", "talk", "found", "fire", "smoke"]) expect(keys, k).toContain(k);
  });
});

describe("fast clicks", () => {
  it("[P2-M1-06] [P2-M2-05] two quick decisions in a row both count", () => {
    render(<App />);
    openSchool(/^Kestrel Bay College:/);
    playPage();
    backToMap();
    act(() => fireEvent.click(screen.getByRole("button", { name: /Finish/ })));
    act(() => fireEvent.change(screen.getByRole("textbox", { name: "What did you notice?" }), { target: { value: "test note" } }));
    act(() => fireEvent.click(screen.getByText("Submit")));
    const keeps = [...document.querySelectorAll(".prop")].map((p) => [...p.querySelectorAll("button")].find((b) => b.textContent === "Keep")!);
    expect(keeps.length).toBeGreaterThanOrEqual(2);
    act(() => keeps.forEach((k) => fireEvent.click(k)));
    for (const p of document.querySelectorAll(".prop")) {
      expect([...p.querySelectorAll("button")].find((b) => b.textContent === "Keep")!.getAttribute("aria-pressed")).toBe("true");
    }
  }, 20_000); // plays a whole school through the real UI: slower on CI runners
});

describe("show, don't say", () => {
  it("[P2-M1-04] a popped bubble becomes a picture whose exact words and source are one focus away", () => {
    render(<App />);
    openSchool(/^Kestrel Bay College:/);
    act(() => fireEvent.click(document.querySelector<HTMLButtonElement>(".who button")!));
    expect(document.querySelectorAll(".pic")).toHaveLength(0);
    const choice = document.querySelector<HTMLButtonElement>(".gut .choices button")!;
    expect(choice.disabled).toBe(true);
    expect(choice.getAttribute("aria-label")).toMatch(new RegExp(`^${choice.textContent}: .{8,}`, "i"));
    expect(choice.getAttribute("title")!.length).toBeGreaterThan(choice.textContent!.length);
    act(() => fireEvent.click(document.querySelector(".pc.now [data-bubble]")!));
    const card = document.querySelector<HTMLButtonElement>(".pic")!;
    expect(card).not.toBeNull();
    expect(card.getAttribute("aria-label")).toMatch(/“.+”|\?/);
    expect(card.getAttribute("aria-label")).toMatch(/conf|nothing in the data says/);
    expect(card.querySelector(".tip")!.textContent).toContain(card.getAttribute("aria-label")!.split(" ↳")[0]!.split(" gap ·")[0]!);
    expect(choice.disabled).toBe(false);
  });

  it("[P2-M1-03] a row's trail names the choice taken and the one not taken; the header shows weeks to renewal", () => {
    render(<App />);
    skipTo(7); // week 7's renewal count
    openSchool(/^Kestrel Bay College:/);
    expect(document.querySelectorAll(".trail")).toHaveLength(0);
    expect(screen.getByLabelText("6 weeks to renewal")).toBeTruthy();
    act(() => fireEvent.click(document.querySelector<HTMLButtonElement>(".who button")!));
    act(() => fireEvent.click(document.querySelector(".pc.now [data-bubble]")!));
    act(() => fireEvent.click(screen.getByRole("button", { name: /^Check work:/ })));
    const trail = screen.getByRole("list", { name: /Dana's choices/ });
    expect(trail.querySelector(".took")!.textContent).toContain("Check work");
    expect(trail.querySelector(".not")!.textContent).toContain("Staffroom");
    expect(trail.querySelector(".not")!.getAttribute("title")).toBe("Chat in the staffroom");
    expect(trail.textContent).toContain("now");
  });
});

describe("bug fixes: crash, persistence, pins, digest export, bubble hit areas", () => {
  /** Steps into the first person and plays to their last choice, leaving it unclicked. */
  function toLastChoice() {
    act(() => fireEvent.click(document.querySelector<HTMLButtonElement>(".who button")!));
    for (let i = 0; i < 2; i++) {
      act(() => fireEvent.click(document.querySelector(".pc.now [data-bubble]")!));
      act(() => fireEvent.click([...document.querySelectorAll<HTMLButtonElement>(".gut .choices button")].find((b) => !b.disabled)!));
    }
    act(() => fireEvent.click(document.querySelector(".pc.now [data-bubble]")!));
  }

  it("[P2-M2-04] two quick Step in clicks start the day once instead of blanking the page", () => {
    render(<App />);
    openSchool(/^Kestrel Bay College:/);
    const step = document.querySelector<HTMLButtonElement>(".who button")!;
    act(() => { fireEvent.click(step); fireEvent.click(step); });
    expect(document.querySelector(".gut")).not.toBeNull();
    expect(document.querySelectorAll(".pc.now")).toHaveLength(1);
  });

  it("[P2-M2-04] two quick clicks on the last choice finish the day once instead of blanking the page", () => {
    render(<App />);
    openSchool(/^Kestrel Bay College:/);
    toLastChoice();
    const last = [...document.querySelectorAll<HTMLButtonElement>(".gut .choices button")].find((b) => !b.disabled)!;
    act(() => { fireEvent.click(last); fireEvent.click(last); });
    expect(document.querySelector(".gut")).toBeNull();
    expect(screen.getByText(/1 \/ 4 here/)).toBeTruthy();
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
    render(<App />);
    openSchool(/^Kestrel Bay College:/);
    playPage();
    const progressBefore = screen.getByRole("progressbar").getAttribute("aria-valuenow");
    expect(progressBefore).not.toBe("0");
    cleanup(); // "reload": a fresh App reads what was saved
    render(<App />);
    expect(screen.getByText("[School · Kestrel Bay College]")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(progressBefore);
    backToMap();
    expect(document.querySelectorAll('.home [data-played="yes"]')).toHaveLength(4);
  }, 20_000);

  it("[P2-M2-04] rev 1: a saved game that fails to parse or is an older shape is ignored and cleared", () => {
    for (const bad of ["{not json", JSON.stringify({ v: 0, game: {}, view: { kind: "map" } })]) {
      localStorage.setItem("sweep-save", bad);
      render(<App />);
      expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
      expect(localStorage.getItem("sweep-save") ?? "").not.toBe(bad);
      cleanup();
    }
  });

  it("[P2-M2-04] rev 1: browser Back from a school page returns to the map", async () => {
    render(<App />);
    openSchool(/^Red Gum Learning Center:/);
    expect(location.hash).toMatch(/^#school\//);
    act(() => history.back());
    await waitFor(() => expect(document.querySelector(".map")).not.toBeNull());
    expect(location.hash).toBe("");
  });

  it("[P2-M1-05] every bubble on a phone has a hit area of at least 44 by 44", () => {
    render(<App />);
    openSchool(/^Kestrel Bay College:/);
    act(() => fireEvent.click(document.querySelector<HTMLButtonElement>(".who button")!));
    const bubs = document.querySelectorAll(".pc.now [data-bubble]");
    expect(bubs.length).toBeGreaterThan(0);
    for (const b of bubs) {
      const hit = b.querySelector('rect[data-hit]')!;
      expect(hit, "a transparent hit rect").not.toBeNull();
      expect(hit.getAttribute("fill")).toBe("transparent");
      expect(Number(hit.getAttribute("width"))).toBeGreaterThanOrEqual(44);
      expect(Number(hit.getAttribute("height"))).toBeGreaterThanOrEqual(44);
    }
  });

  it("[P2-M1-07] copy without clipboard permission says so; the download link is revoked later, not at once", async () => {
    render(<App />);
    openSchool(/^Kestrel Bay College:/);
    playPage();
    backToMap();
    act(() => fireEvent.click(screen.getByRole("button", { name: /Finish/ })));
    act(() => fireEvent.change(screen.getByRole("textbox", { name: "What did you notice?" }), { target: { value: "test note" } }));
    act(() => fireEvent.click(screen.getByText("Submit")));
    act(() => fireEvent.click(screen.getByText(/See the digest/)));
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
  const finishWeekFlow = () => {
    act(() => fireEvent.click(screen.getByRole("button", { name: /Finish/ })));
    act(() => fireEvent.change(screen.getByRole("textbox", { name: "What did you notice?" }), { target: { value: "test-run note" } }));
    act(() => fireEvent.click(screen.getByText("Submit")));
    act(() => fireEvent.click(screen.getByRole("button", { name: /See the digest/ })));
  };

  it("[P2-M4-02] on 12 Dec a new run opens on week 1; weeks 2–7 are open; 8–10 are shut until they're released", () => {
    render(<App />);
    expect(weekState(1)).toBe("playing");
    for (let w = 2; w <= 7; w++) expect(weekState(w)).toBe("open");
    for (let w = 8; w <= 10; w++) {
      expect(weekState(w)).toBe("future");
      expect(weekBtn(w).disabled).toBe(true);
    }
    expect(weekBtn(8).getAttribute("aria-label")).toContain("opens Mon Dec 14");
  });

  it("[P2-M4-02] skipping ahead to week 7 marks weeks 1–6 skipped, for good", () => {
    render(<App />);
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
    render(<App />);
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
    render(<App />);
    openSchool(/^North Point Tutoring:/);
    playPage();
    backToMap();
    finishWeekFlow();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Finish week 1" })));
    expect(weekState(1)).toBe("played");
    expect(weekBtn(1).disabled).toBe(true);
    expect(weekState(2)).toBe("playing");
    cleanup();
    render(<App />);
    expect(weekState(1)).toBe("played");
    expect(weekState(2)).toBe("playing");
  }, 20_000);

  it("[P2-M4-03] a school's hover and page show the week's facts; an unknown signer is a gap", () => {
    render(<App />);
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
    render(<App />);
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
    render(<App />);
    // reach "caught up through week 7" the way a player would is long; seed the save the app itself writes
    cleanup();
    const raw = JSON.parse(localStorage.getItem("sweep-save")!);
    localStorage.setItem("sweep-save", JSON.stringify({ ...raw, log: { done, playing: undefined } }));
    render(<App />);
    act(() => fireEvent.click(screen.getByRole("button", { name: /^Week 9,/ })));
    expect(screen.getByRole("dialog", { name: "Change week" }).textContent).toContain("Skip week 8 and play week 9?");
    expect(screen.getByRole("status").textContent).toContain("weeks 8, 9 are out");
  });
});

describe("M4 review fixes: before the term", () => {
  it("[P2-M4-01] before Mon 26 Oct the map still loads and says when the term starts", () => {
    vi.setSystemTime(new Date("2026-10-20T10:00:00"));
    render(<App />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("The term starts Mon Oct 26");
    expect((screen.getByRole("button", { name: /^Week 1,/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
