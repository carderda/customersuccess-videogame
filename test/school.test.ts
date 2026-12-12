import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { riskOf, RISK_RULES, schoolFacts, weeksToRenewal } from "../src/engine/school";
import type { Source } from "../src/domain/source";
import type { Warmth, WeekItem } from "../src/domain/types";

const src = seedSource();
const LATER = new Date("2027-02-01T12:00:00"); // the whole term released
const TODAY = new Date("2026-12-12T12:00:00");
const acc = (id: string) => src.listAccounts().find((a) => a.id === id)!;

describe("[P2-M4-03] school facts", () => {
  it("[P2-M4-03] weeks to renewal count down from the week being viewed", () => {
    expect(weeksToRenewal(src, acc("kestrel-bay"), 7)).toBe(6);
    expect(weeksToRenewal(src, acc("kestrel-bay"), 1)).toBe(12);
    expect(weeksToRenewal(src, acc("harlow-grove"), 7)).toBe(10);
    expect(weeksToRenewal(src, acc("red-gum"), 7)).toBeUndefined();
  });

  it("[P2-M4-03] seats bought vs teachers active match the week's data", () => {
    // week 7: Dana and Priya used it; Callum had no logins
    expect(schoolFacts(src, "kestrel-bay", 7, TODAY)).toMatchObject({ seats: 5, active: 2, activeIds: ["dana", "priya"] });
    // week 1: all three teachers were on it in some form
    expect(schoolFacts(src, "kestrel-bay", 1, TODAY)).toMatchObject({ active: 3 });
    // Harlow week 3: Ines did everything off the platform
    expect(schoolFacts(src, "harlow-grove", 3, TODAY).activeIds).toEqual(["marco"]);
  });

  it("[P2-M4-03] an unknown signer or champion is a gap, never a guess", () => {
    expect(schoolFacts(src, "north-point", 7, TODAY).signer).toBeUndefined();
    expect(schoolFacts(src, "red-gum", 7, TODAY).signer).toBeUndefined();
    expect(schoolFacts(src, "kestrel-bay", 7, TODAY).champion).toBeUndefined();
    expect(schoolFacts(src, "harlow-grove", 7, TODAY).signer?.name).toBe("June Whitaker");
  });

  it("[P2-M4-03] last contact is the latest email, call or ticket released by then", () => {
    const hale = schoolFacts(src, "kestrel-bay", 7, TODAY).signer!;
    expect(hale.lastContact).toMatchObject({ channel: "email", at: "2026-11-30T09:10:00" });
    // by week 8 Hale has emailed again, but only once that email is released
    expect(schoolFacts(src, "kestrel-bay", 8, LATER).signer!.lastContact!.at).toBe("2026-12-16T11:30:00");
    expect(schoolFacts(src, "kestrel-bay", 8, TODAY).signer!.lastContact!.at).toBe("2026-11-30T09:10:00");
    // a chat overheard in the staffroom is not a contact
    expect(schoolFacts(src, "banksia-heights", 7, TODAY).champion!.lastContact).toBeUndefined();
  });

  it("[P2-M4-03] usage trend changes when the week changes", () => {
    expect(schoolFacts(src, "kestrel-bay", 5, LATER).trend).toBeUndefined(); // Thanksgiving: too short to read
    expect(schoolFacts(src, "kestrel-bay", 7, LATER).trend).toBe("flat"); // compared with week 4, past the short week
    expect(schoolFacts(src, "kestrel-bay", 1, LATER).trend).toBeUndefined(); // nothing to compare yet
    expect(schoolFacts(src, "harlow-grove", 4, LATER).trend).toBe("flat");
    expect(schoolFacts(src, "harlow-grove", 7, LATER).trend).toBe("up"); // Ines back on it after the offline fix
  });

  it("[P2-M4-03] contract value and expansion come from the contract record", () => {
    expect(schoolFacts(src, "banksia-heights", 7, TODAY)).toMatchObject({ valueUsd: 22000, expansion: "the science department asked for a demo" });
    expect(schoolFacts(src, "kestrel-bay", 7, TODAY).expansion).toBeUndefined();
  });
});

/** The seed with one school's signals replaced, to drive the rule table directly. */
function withSchool(over: { renewsOn?: string | null; signer?: boolean; tickets?: number; trend?: "up" | "flat" | "down"; activeShare?: number; tones?: Partial<Record<"dana" | "priya" | "hale", Warmth>> }): Source {
  const base = seedSource();
  const a = base.listAccounts().find((x) => x.id === "kestrel-bay")!;
  const account = {
    ...a,
    renewsOn: over.renewsOn === null ? undefined : (over.renewsOn ?? a.renewsOn),
    contract: { ...a.contract!, seats: 2, signerId: over.signer === false ? undefined : "hale", championId: "dana" },
  };
  // two teachers; week 3 and week 5 usage chosen to give the wanted trend; tickets in week 5
  const per = { up: [1, 3], flat: [2, 2], down: [3, 1] }[over.trend ?? "flat"];
  const items = (id: string, w: number, n: number): WeekItem[] =>
    Array.from({ length: n }, (_, i) => ({ id: `${id}${w}${i}`, personId: id, week: w, at: `2026-11-${w === 3 ? "1" + i : "2" + i}T10:00:00`, kind: "task" as const, task: { type: "quizzes" as const, mode: "by-hand" as const } }));
  const share = over.activeShare ?? 1;
  const fake: Record<string, WeekItem[]> = {
    dana: [...items("dana", 3, per[0]!), ...items("dana", 5, per[1]!)],
    priya: share >= 1 ? [...items("priya", 3, per[0]!), ...items("priya", 5, per[1]!)] : [],
    callum: [],
    hale: Array.from({ length: over.tickets ?? 0 }, (_, i) => ({ id: `t${i}`, personId: "hale", week: 5, at: `2026-11-2${i}T09:00:00`, kind: "words" as const, words: { channel: "ticket" as const, text: "x", tone: "mixed" as const } })),
  };
  // a line said in week 5 with a set tone: the evidence the warmth rules read (P2-M4-06)
  for (const [id, tone] of Object.entries(over.tones ?? {}) as [keyof typeof fake, Warmth][])
    fake[id] = [...(fake[id] ?? []), { id: `${id}-tone`, personId: id, week: 5, at: "2026-11-24T12:00:00", kind: "words" as const, words: { channel: "email" as const, text: "x", tone } }];
  return {
    ...base,
    listAccounts: () => base.listAccounts().map((x) => (x.id === a.id ? account : x)),
    listPeople: () => base.listPeople().filter((p) => p.accountId !== a.id || ["dana", "priya", "hale"].includes(p.id) || p.role === "student"),
    listWeekItems: (id: string) => fake[id] ?? base.listWeekItems(id),
    getTerm: () => ({ ...base.getTerm(), weeks: base.getTerm().weeks.map((w) => (w.n === 5 ? { ...w, schoolDays: 5 } : w)) }),
    getProfile: base.getProfile,
    listClasses: base.listClasses,
    listEvents: base.listEvents,
  };
}

describe("[P2-M4-04] risk from signals", () => {
  const at5 = (s: Source) => riskOf(s, "kestrel-bay", 5, LATER);

  it("[P2-M4-04] rule table: every input moves the score by its stated points", () => {
    const calm = at5(withSchool({ renewsOn: "2027-12-06", trend: "flat" }));
    expect(calm.level).toBe("low");
    expect(calm.score).toBe(0);
    const cases: [Parameters<typeof withSchool>[0], number][] = [
      [{ renewsOn: "2027-01-04", trend: "flat" }, RISK_RULES.renewalWithin6], // 6 weeks from week 5
      [{ renewsOn: "2027-01-25", trend: "flat" }, RISK_RULES.renewalWithin10], // 9 weeks
      [{ renewsOn: null, trend: "flat" }, RISK_RULES.renewalUnknown],
      [{ renewsOn: "2027-12-06", signer: false, trend: "flat" }, RISK_RULES.noSigner],
      [{ renewsOn: "2027-12-06", trend: "down" }, RISK_RULES.usageDown],
      [{ renewsOn: "2027-12-06", trend: "up" }, RISK_RULES.usageUp],
      [{ renewsOn: "2027-12-06", trend: "flat", tickets: 1 }, RISK_RULES.perTicket],
      [{ renewsOn: "2027-12-06", trend: "flat", tickets: 5 }, RISK_RULES.perTicket * RISK_RULES.maxTickets],
      [{ renewsOn: "2027-12-06", trend: "flat", activeShare: 0.5 }, RISK_RULES.fewSeatsUsed],
    ];
    for (const [over, pts] of cases) expect(at5(withSchool(over)).score, JSON.stringify(over)).toBe(pts);
  });

  it("[P2-M4-04] [P2-M4-06] rule table, warmth: staff cool, signer cool and everyone warm move the score by their points", () => {
    const calm = { renewsOn: "2027-12-06", trend: "flat" as const };
    expect(at5(withSchool({ ...calm, tones: { dana: "cool", priya: "cool" } })).score).toBe(RISK_RULES.staffCool); // 2 of 2 readings cool
    expect(at5(withSchool({ ...calm, tones: { hale: "cool" } })).score).toBe(RISK_RULES.signerCool); // 1 of 3 cool: not half the staff
    expect(at5(withSchool({ ...calm, tones: { dana: "cool", hale: "cool" } })).score).toBe(RISK_RULES.staffCool + RISK_RULES.signerCool); // they stack
    expect(at5(withSchool({ ...calm, tones: { dana: "warm", priya: "warm", hale: "warm" } })).score).toBe(RISK_RULES.allWarm);
    expect(at5(withSchool({ ...calm, tones: { dana: "cool", hale: "cool" } })).reasons).toContain("the signer is cool");
  });

  it("[P2-M4-04] an unknown signer within 10 weeks of renewal is at least medium", () => {
    for (const renewsOn of ["2027-01-04", "2027-01-25"]) {
      const r = at5(withSchool({ renewsOn, signer: false, trend: "up" }));
      expect(["medium", "high"]).toContain(r.level);
    }
    expect(["medium", "high"]).toContain(at5(withSchool({ renewsOn: null, signer: false, trend: "up" })).level);
  });

  it("[P2-M4-04] levels: 4+ is high, 2–3 medium, below 2 low", () => {
    expect(at5(withSchool({ renewsOn: "2027-01-04", signer: false, trend: "flat" })).level).toBe("high");
    expect(at5(withSchool({ renewsOn: "2027-01-04", trend: "flat" })).level).toBe("medium");
    expect(at5(withSchool({ renewsOn: "2027-12-06", trend: "flat", tickets: 1 })).level).toBe("low");
  });

  it("[P2-M4-04] every medium or high risk has two reasons, strongest first", () => {
    for (const a of src.listAccounts())
      for (let w = 1; w <= 10; w++) {
        const r = riskOf(src, a.id, w, LATER);
        if (r.level !== "low") expect(r.reasons.length, `${a.id} w${w}`).toBe(2);
        for (const why of r.reasons) expect(why.length).toBeGreaterThan(5);
      }
    expect(at5(withSchool({ renewsOn: "2027-01-04", signer: false, trend: "flat" })).reasons).toEqual(["renews in 6 wks", "no known signer"]);
  });

  it("[P2-M4-04] risk on the seed changes from week to week", () => {
    const levels = (id: string) => new Set(Array.from({ length: 10 }, (_, i) => riskOf(src, id, i + 1, LATER).level));
    const changing = src.listAccounts().filter((a) => levels(a.id).size > 1);
    expect(changing.length).toBeGreaterThanOrEqual(3);
  });

  it("[P2-M4-04] week 1, with nothing to compare, starts from the seed's risk", () => {
    for (const a of src.listAccounts()) expect(riskOf(src, a.id, 1, LATER).level, a.id).toBe(a.attributes.risk);
  });
});

describe("[P2-M4-03] [P2-M4-04] a live week is read fairly (review fixes)", () => {
  it("[P2-M4-04] on Monday morning of a live week no school flares up from 'usage down' or empty seats", () => {
    const monday9 = new Date("2026-12-07T09:00:00"); // week 7 has barely started
    for (const a of src.listAccounts()) {
      const f = schoolFacts(src, a.id, 7, monday9);
      expect(f.partial).toBe(true);
      expect(f.trend, a.id).not.toBe("down");
      expect(riskOf(src, a.id, 7, monday9).reasons.join(" "), a.id).not.toMatch(/seats used|usage down/);
    }
  });

  it("[P2-M4-03] mid-week, usage compares the same stretch of an earlier week", () => {
    const wed = new Date("2026-12-09T23:00:00");
    const sat = new Date("2026-12-12T12:00:00");
    expect(schoolFacts(src, "harlow-grove", 7, wed).trend).toBe(schoolFacts(src, "harlow-grove", 7, sat).trend);
    expect(schoolFacts(src, "kestrel-bay", 7, sat).partial).toBe(false);
  });

  it("[P2-M4-04] a renewal date that has passed reads 'renewal due', never a negative count", () => {
    const s = withSchool({ renewsOn: "2026-11-16", trend: "flat" });
    expect(at5for(s).reasons).toContain("renewal due");
  });
});
function at5for(s: Source) {
  return riskOf(s, "kestrel-bay", 5, LATER);
}

describe("[P2-M4-04] risk reads consistently week to week (review round 2)", () => {
  const src = seedSource();
  const R = { low: 0, medium: 1, high: 2 } as const;
  it("[P2-M4-04] no school falls more than one level from one week to the next", () => {
    for (const a of src.listAccounts())
      for (let w = 2; w <= 10; w++) {
        const before = riskOf(src, a.id, w - 1, LATER).level, now = riskOf(src, a.id, w, LATER);
        expect(R[before] - R[now.level], `${a.id} w${w - 1}→w${w}`).toBeLessThanOrEqual(1);
      }
  });
  it("[P2-M4-04] a low risk's reasons never argue for more risk: those are marked 'watch:'", () => {
    const raising = /seats used|staff cool|signer is cool|renews in|ticket|usage down|no known signer|renewal date unknown|renewal due/;
    for (const a of src.listAccounts())
      for (let w = 1; w <= 10; w++) {
        const r = riskOf(src, a.id, w, LATER);
        if (r.level === "low") for (const why of r.reasons) if (raising.test(why)) expect(why, `${a.id} w${w}`).toMatch(/^watch: /);
      }
  });
});
