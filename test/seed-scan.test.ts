import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SEED_DIR = join(__dirname, "../src/seed");
const seedText = readdirSync(SEED_DIR)
  .filter((f) => f.endsWith(".ts"))
  .map((f) => readFileSync(join(SEED_DIR, f), "utf8"))
  .join("\n");

describe("seed scan: no real data", () => {
  it("[P2-M1-02] contains no email addresses", () => {
    expect(seedText).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  });
  // The company's name, built from parts so this file never contains it. SPEC.md may name it (Carson, 10 Dec 2026).
  const COMPANY = ["ed", "ex", "ia"].join("");
  it("[P2-M1-02] no tracked file except SPEC.md contains the company's name or an email address", () => {
    const root = join(__dirname, "..");
    const files = execSync("git ls-files", { cwd: root, encoding: "utf8" }).split("\n").filter((f) => f && f !== "SPEC.md" && f !== "package-lock.json" && !/\.(png|jpg|ico)$/.test(f));
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) {
      const text = readFileSync(join(root, f), "utf8");
      expect(text.toLowerCase().includes(COMPANY), f).toBe(false);
      expect(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.(com|org|net|edu|ai|io|au)\b/.test(text), f).toBe(false);
    }
  });
  it("[P2-M1-02] contains no URLs, domains or phone numbers", () => {
    expect(seedText).not.toMatch(/https?:\/\/|www\.|\.(com|au|org|edu|net)\b/i);
    expect(seedText).not.toMatch(/\b(\+?61|0)[2-478](\s?\d){8}\b/);
  });
  // Real names can't be proven absent by code alone. Carson's private denylist (never committed)
  // is checked when DENYLIST_PATH points at it; the HITL review covers the rest.
  it("[P2-M1-02] contains no name from the private denylist (when provided)", () => {
    const path = process.env.DENYLIST_PATH;
    if (!path || !existsSync(path)) return;
    const names = readFileSync(path, "utf8").split("\n").map((s) => s.trim().toLowerCase()).filter(Boolean);
    for (const n of names) expect(seedText.toLowerCase()).not.toContain(n);
  });
});
