// spec: P2-M4-08 — the CSM's move and bets for a school's week. No score and no right answer: a logged week is final.
import type { Source } from "../domain/source";
import type { Warmth } from "../domain/types";
import { reactions } from "../seed/reactions";
import { warmthOf } from "./warmth";

export const MOVES = ["check-in", "training", "guide", "escalate", "wait"] as const;
export type MoveKind = (typeof MOVES)[number];
export const MOVE_LABEL: Record<MoveKind, string> = { "check-in": "Book a check-in", training: "Offer a training", guide: "Send a guide", escalate: "Escalate to the signer", wait: "Wait" };
export const WARMTHS: readonly Warmth[] = ["cool", "mixed", "warm"];
export const MOVE_TEXT_MAX = 200;

export interface Plan {
  readonly move?: MoveKind;
  /** the person the move is aimed at; their warmth next week picks the reaction */
  readonly targetId?: string;
  /** the player's own words, with a move or instead of one */
  readonly text?: string;
  /** how the player expects each person to feel next week */
  readonly bets: Readonly<Record<string, Warmth>>;
  readonly at: string;
}
/** keyed `${accountId}|${week}` */
export type Plans = Readonly<Record<string, Plan>>;

const keyOf = (accountId: string, week: number) => `${accountId}|${week}`;
export const planOf = (plans: Plans, accountId: string, week: number): Plan | undefined => plans[keyOf(accountId, week)];
/** Plans logged in one week, by school. */
export const plansOfWeek = (plans: Plans, week: number): { accountId: string; plan: Plan }[] =>
  Object.entries(plans).filter(([k]) => Number(k.slice(k.lastIndexOf("|") + 1)) === week).map(([k, plan]) => ({ accountId: k.slice(0, k.lastIndexOf("|")), plan }));

/** The person a move goes to unless the player picks someone: the signer for an escalation, else the champion, else the first teacher. */
export function defaultTarget(src: Source, accountId: string, move: MoveKind | undefined): string | undefined {
  const a = src.listAccounts().find((x) => x.id === accountId);
  const staff = src.listPeople().filter((p) => p.accountId === accountId && p.role !== "student");
  if (move === "escalate" && a?.contract?.signerId) return a.contract.signerId;
  return a?.contract?.championId ?? staff.find((p) => p.role === "teacher")?.id ?? staff[0]?.id;
}

export function logPlan(plans: Plans, accountId: string, week: number, p: { move?: MoveKind; targetId?: string; text?: string; bets?: Record<string, Warmth> }, at: Date = new Date()): Plans {
  const k = keyOf(accountId, week);
  if (plans[k]) throw new Error("this week's move is already logged: it's final");
  const text = p.text?.trim().slice(0, MOVE_TEXT_MAX) || undefined;
  if (!p.move && !text) throw new Error("pick a move or write your own");
  const bets: Record<string, Warmth> = {};
  for (const [id, w] of Object.entries(p.bets ?? {})) if (WARMTHS.includes(w)) bets[id] = w;
  const targetId = p.move === "escalate" ? undefined : p.move ? p.targetId : undefined;
  return { ...plans, [k]: { move: p.move, targetId, text, bets, at: at.toISOString() } };
}

/** The bet made last week on this person's warmth this week, if any. */
export const betOn = (plans: Plans, accountId: string, personId: string, week: number): Warmth | undefined => planOf(plans, accountId, week - 1)?.bets[personId];

export interface Reaction {
  readonly personId: string;
  readonly move: MoveKind;
  readonly text: string;
}

/**
 * How the target answers last week's move, this week. None for a move in the player's own words only
 * (nothing scripted answers free text), or while the target has no warmth reading this week.
 */
export function reactionTo(src: Source, plans: Plans, accountId: string, week: number, now: Date = new Date()): Reaction | undefined {
  const plan = planOf(plans, accountId, week - 1);
  if (!plan?.move) return undefined;
  const personId = plan.move === "escalate" ? defaultTarget(src, accountId, "escalate") : plan.targetId ?? defaultTarget(src, accountId, plan.move);
  if (!personId) return undefined;
  const w = warmthOf(src, personId, week, now).warmth;
  const text = w && reactions[accountId]?.[plan.move][w];
  return text ? { personId, move: plan.move, text } : undefined;
}

const RANK: Record<Warmth, number> = { cool: 0, mixed: 1, warm: 2 };
/** "to warm up", "to stay mixed", "to cool off": a bet read against the warmth it was made from. */
export function betPhrase(from: Warmth | undefined, bet: Warmth): string {
  if (!from || from === bet) return `to ${from ? "stay" : "be"} ${bet}`;
  return RANK[bet] > RANK[from] ? (bet === "warm" ? "to warm up" : "to warm a little") : bet === "cool" ? "to cool off" : "to cool a little";
}
