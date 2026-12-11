import { describe, expect, it } from "vitest";
import type { Source } from "../../src/domain/source";

/** The same behaviour every Source must have, whatever its backing data. */
export function sourceContract(name: string, makeSource: () => Source) {
  describe(`Source contract: ${name}`, () => {
    it("[P2-M1-01] loads accounts, people and profiles through the interface", () => {
      const src = makeSource();
      const accounts = src.listAccounts();
      const people = src.listPeople();
      expect(accounts.length).toBeGreaterThan(0);
      expect(people.length).toBeGreaterThan(0);
      for (const p of people) {
        expect(accounts.some((a) => a.id === p.accountId)).toBe(true);
        const profile = src.getProfile(p.id);
        expect(profile?.person.id).toBe(p.id);
        for (const f of profile!.facts) {
          expect(f.personId).toBe(p.id);
          expect(f.source.length).toBeGreaterThan(0);
          expect([1, 2, 3, 4]).toContain(f.confidence);
        }
      }
    });

    it("[P2-M1-01] every account carries risk, location and institution type", () => {
      for (const a of makeSource().listAccounts()) {
        expect(["high", "medium", "low"]).toContain(a.attributes.risk);
        expect(["metro", "regional", "remote"]).toContain(a.attributes.location);
        expect(["traditional", "distance-ed", "tutoring"]).toContain(a.attributes.institutionType);
      }
    });

    it("[P2-M1-01] writing a profile fails by design", () => {
      const src = makeSource();
      const id = src.listPeople()[0]!.id;
      const profile = src.getProfile(id)!;
      expect(() => {
        (profile.facts as unknown as unknown[]).push({});
      }).toThrow(TypeError);
      expect(() => {
        (profile.facts[0] as { value: string }).value = "changed";
      }).toThrow(TypeError);
      expect(() => {
        (profile.person as { name: string }).name = "changed";
      }).toThrow(TypeError);
      expect(src.getProfile(id)!.facts.length).toBe(profile.facts.length);
    });

    it("[P2-M1-01] event lists are read-only too", () => {
      const src = makeSource();
      const id = src.listPeople()[0]!.id;
      expect(() => (src.listEvents(id) as unknown[]).push({})).toThrow(TypeError);
    });

    it("[P2-M1-01] the interface has no write path", () => {
      const src = makeSource() as unknown as Record<string, unknown>;
      const methods = Object.keys(Object.getPrototypeOf(src) ?? {}).concat(Object.keys(src));
      for (const m of methods) expect(m).not.toMatch(/^(set|write|update|save|put|add|delete|remove)/i);
    });

    it("[P2-M1-01] every student belongs to a class whose teacher is in the same school", () => {
      const src = makeSource();
      const people = src.listPeople();
      const classes = src.listClasses();
      for (const c of classes) {
        const t = people.find((p) => p.id === c.teacherId);
        expect(t?.role).toBe("teacher");
        expect(t?.accountId).toBe(c.accountId);
      }
      for (const s of people.filter((p) => p.role === "student")) {
        const c = classes.find((k) => k.id === s.classId);
        expect(c).toBeDefined();
        expect(c!.accountId).toBe(s.accountId);
      }
    });

    it("[P2-M1-01] unknown person gives no profile and no events", () => {
      const src = makeSource();
      expect(src.getProfile("nobody")).toBeUndefined();
      expect(src.listEvents("nobody")).toEqual([]);
    });
  });
}
