import type { Account, Event, Fact, Person } from "../domain/types";

/** The invented world. No real people, schools or company data (see docs/DATA.md). */
export const accounts: Account[] = [
  { id: "kestrel-bay", name: "Kestrel Bay College", attributes: { risk: "high", location: "metro", institutionType: "traditional" }, renewalInWeeks: 6 },
];

export const people: Person[] = [
  { id: "dana", name: "Dana Whitlow", role: "teacher", accountId: "kestrel-bay" },
];

export const facts: Fact[] = [
  { id: "dana-1", personId: "dana", key: "late_night_logins", value: "14 of last 20 nights", source: "usage log", confidence: 3 },
];

export const events: Event[] = [];
