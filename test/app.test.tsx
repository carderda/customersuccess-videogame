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
  });
});
