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
  it("[P2-M1-02] contains no edexia strings", () => {
    expect(seedText.toLowerCase()).not.toContain("edexia");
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
