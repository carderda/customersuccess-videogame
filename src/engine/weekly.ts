// spec: P2-M4-09, P2-M4-10 — the week in numbers across the town, and when a school counts as understood.
import type { Source } from "../domain/source";
import type { WeekItem } from "../domain/types";
import type { Game } from "./game";
import { planOf, type Plans } from "./moves";
import { releasedItems } from "./term";

const staff = (src: Source, accountId?: string) => src.listPeople().filter((p) => p.role !== "student" && (!accountId || p.accountId === accountId));
const itemsOf = (src: Source, week: number, now: Date) => staff(src).flatMap((p) => releasedItems(src, p.id, now).filter((i) => i.week === week));

export interface TownNumbers {
  readonly week: number;
  readonly people: number;
  /** whole percent of this week's tasks done on the platform (AI or by hand); undefined with no tasks yet */
  readonly onPlatform?: number;
  /** the same, last week */
  readonly onPlatformBefore?: number;
  readonly tickets: number;
  readonly ticketsBefore?: number;
  readonly surveys: number;
}

const share = (items: WeekItem[]) => {
  const tasks = items.filter((i) => i.kind === "task");
  return tasks.length ? Math.round((100 * tasks.filter((i) => i.task!.mode !== "off").length) / tasks.length) : undefined;
};
const tickets = (items: WeekItem[]) => items.filter((i) => i.kind === "words" && i.words!.channel === "ticket").length;

export function townNumbers(src: Source, week: number, now: Date = new Date()): TownNumbers {
  const items = itemsOf(src, week, now);
  const before = week > 1 ? itemsOf(src, week - 1, now) : undefined;
  return {
    week,
    people: staff(src).length,
    onPlatform: share(items),
    onPlatformBefore: before && share(before),
    tickets: tickets(items),
    ticketsBefore: before && tickets(before),
    surveys: items.filter((i) => i.kind === "survey").length,
  };
}

/** One plain line from the numbers: the front page's lead. Says only what the numbers say. */
export function leadLine(n: TownNumbers): string {
  const parts: string[] = [];
  if (n.onPlatform === undefined) parts.push("No tasks logged yet this week");
  else if (n.onPlatformBefore === undefined || n.onPlatform === n.onPlatformBefore) parts.push(`${n.onPlatform}% of tasks done on the platform`);
  else parts.push(`Tasks on the platform ${n.onPlatform > n.onPlatformBefore ? "up" : "down"} to ${n.onPlatform}% from ${n.onPlatformBefore}%`);
  parts.push(n.tickets === 0 ? "no new tickets" : `${n.tickets} new ticket${n.tickets > 1 ? "s" : ""}`);
  return parts.join("; ");
}

/**
 * spec: P2-M4-10 — understood for the week: every person's strip opened (the school page shows them all), every
 * bubble tapped on the strips of people who did a task off the platform, and a move logged.
 */
export function isUnderstood(src: Source, g: Game, plans: Plans, accountId: string, now: Date = new Date()): boolean {
  const week = g.week;
  if (week === undefined || !planOf(plans, accountId, week)) return false;
  const people = staff(src, accountId).filter((p) => g.roles[p.id]);
  if (!people.every((p) => g.sweep.visited.has(p.id))) return false;
  return people.every((p) => {
    const items = releasedItems(src, p.id, now).filter((i) => i.week === week);
    if (!items.some((i) => i.kind === "task" && i.task!.mode === "off")) return true;
    return items.filter((i) => i.kind === "words" || i.kind === "survey").every((i) => g.popped.includes(`${p.id}|${i.id}`));
  });
}
