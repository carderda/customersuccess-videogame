// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/App";

afterEach(cleanup);
// Newer Chrome returns a Promise from scrollTo; an effect must not return it.
window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo;

describe("app walkthrough", () => {
  it("[P2-M1-03] the player picks a lens and starts at 0% on chapter 1", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: "Location" }));
    act(() => fireEvent.click(screen.getByText(/Start the sweep/)));
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
    expect(screen.getAllByText("Step in").length).toBeGreaterThan(0);
  });
});

describe("fast clicks", () => {
  it("[P2-M1-06] two quick decisions in a row both count", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: "Location" }));
    act(() => fireEvent.click(screen.getByText(/Start the sweep/)));
    // play chapters until the regional one (two proposals) is finished
    for (let guard = 0; guard < 300; guard++) {
      const props = document.querySelectorAll(".prop");
      if (props.length >= 2) break;
      const gut = document.querySelector(".gut");
      if (gut) {
        act(() => document.querySelectorAll(".pc.now [data-bubble]").forEach((b) => fireEvent.click(b)));
        const c = [...document.querySelectorAll<HTMLButtonElement>(".gut .choices button")].find((b) => !b.disabled)!;
        act(() => fireEvent.click(c));
        continue;
      }
      const step = document.querySelector<HTMLButtonElement>(".who button");
      if (step) { act(() => fireEvent.click(step)); continue; }
      const ta = document.querySelector("textarea");
      if (ta) {
        act(() => fireEvent.change(ta, { target: { value: "test note" } }));
        act(() => fireEvent.click(screen.getByText("Submit")));
        continue;
      }
      act(() => fireEvent.click([...document.querySelectorAll<HTMLButtonElement>(".foot button")].find((b) => !b.disabled)!));
    }
    const keeps = [...document.querySelectorAll(".prop")].map((p) => [...p.querySelectorAll("button")].find((b) => b.textContent === "Keep")!);
    expect(keeps.length).toBeGreaterThanOrEqual(2);
    act(() => keeps.forEach((k) => fireEvent.click(k)));
    for (const p of document.querySelectorAll(".prop")) {
      expect([...p.querySelectorAll("button")].find((b) => b.textContent === "Keep")!.getAttribute("aria-pressed")).toBe("true");
    }
  }, 20_000); // plays two whole chapters through the real UI: ~1.6 s locally, slower on CI runners
});

describe("show, don't say", () => {
  it("[P2-M1-04] a popped bubble becomes a picture whose exact words and source are one focus away", () => {
    render(<App />);
    act(() => fireEvent.click(screen.getByText(/Start the sweep/)));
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
    act(() => fireEvent.click(screen.getByText(/Start the sweep/)));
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
