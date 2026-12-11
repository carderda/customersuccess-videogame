// spec: P2-M1-05 (data). The navigation lives in day.ts.

/** Room the comic panel draws behind the person. */
export type Place = "class" | "staff" | "home" | "desk" | "office";
/** Line icons on choice buttons (bubbles use pixel icons). */
export type ChoiceIcon = "look" | "talk" | "pen" | "ai" | "report" | "people" | "meeting" | "rest" | "moon";

export interface Choice {
  readonly id: string;
  readonly label: string;
  /** button text (the full label is on hover) */
  readonly short: string;
  readonly icon: ChoiceIcon;
  /** Next moment, or null when the person's day ends. */
  readonly next: string | null;
}

/** A short seeded situation. slot = the column on the comic page (time of day). */
export interface Moment {
  readonly id: string;
  readonly role: "teacher" | "admin";
  readonly slot: 0 | 1 | 2;
  readonly time: string;
  readonly place: Place;
  readonly title: string;
  readonly choices: readonly Choice[];
}

export const MOMENTS: readonly Moment[] = [
  // ---- teacher ----
  {
    id: "t-330", role: "teacher", slot: 0, time: "3:30 pm", place: "class", title: "The bell's gone",
    choices: [
      { id: "look", label: "Look over the class's work", short: "Check work", icon: "look", next: "t-600-class" },
      { id: "talk", label: "Chat in the staffroom", short: "Staffroom", icon: "talk", next: "t-600-staff" },
    ],
  },
  {
    id: "t-600-class", role: "teacher", slot: 1, time: "6:00 pm", place: "home", title: "Dinner, class on the phone",
    choices: [
      { id: "hand", label: "Mark it all by hand tonight", short: "By hand", icon: "pen", next: "t-940-hand" },
      { id: "ai", label: "Try the AI marking", short: "Try AI", icon: "ai", next: "t-940-ai" },
    ],
  },
  {
    id: "t-600-staff", role: "teacher", slot: 1, time: "6:00 pm", place: "home", title: "Thinking over the staffroom chat",
    choices: [
      { id: "hand", label: "Mark it all by hand tonight", short: "By hand", icon: "pen", next: "t-940-hand" },
      { id: "ai", label: "Try the AI marking", short: "Try AI", icon: "ai", next: "t-940-ai" },
    ],
  },
  {
    id: "t-940-hand", role: "teacher", slot: 2, time: "9:40 pm", place: "desk", title: "Marking at the desk",
    choices: [{ id: "end", label: "Call it a night", short: "Call it a night", icon: "moon", next: null }],
  },
  {
    id: "t-940-ai", role: "teacher", slot: 2, time: "9:40 pm", place: "desk", title: "Trying the AI marking",
    choices: [{ id: "end", label: "Call it a night", short: "Call it a night", icon: "moon", next: null }],
  },
  // ---- admin ----
  {
    id: "a-900", role: "admin", slot: 0, time: "9:00 am", place: "office", title: "The renewal email arrives",
    choices: [
      { id: "report", label: "Open the usage report", short: "Usage report", icon: "report", next: "a-1200-report" },
      { id: "ask", label: "Ask the teachers", short: "Ask teachers", icon: "people", next: "a-1200-teachers" },
    ],
  },
  {
    id: "a-1200-report", role: "admin", slot: 1, time: "12:00 pm", place: "office", title: "Reading the numbers",
    choices: [
      { id: "budget", label: "Raise it at the budget meeting", short: "Budget meeting", icon: "meeting", next: "a-1530-budget" },
      { id: "later", label: "Leave it for now", short: "Leave it", icon: "rest", next: "a-1530-quiet" },
    ],
  },
  {
    id: "a-1200-teachers", role: "admin", slot: 1, time: "12:00 pm", place: "staff", title: "Lunch with the teachers",
    choices: [
      { id: "budget", label: "Raise it at the budget meeting", short: "Budget meeting", icon: "meeting", next: "a-1530-budget" },
      { id: "later", label: "Leave it for now", short: "Leave it", icon: "rest", next: "a-1530-quiet" },
    ],
  },
  {
    id: "a-1530-budget", role: "admin", slot: 2, time: "3:30 pm", place: "office", title: "Budget meeting",
    choices: [{ id: "end", label: "Head home", short: "Head home", icon: "moon", next: null }],
  },
  {
    id: "a-1530-quiet", role: "admin", slot: 2, time: "3:30 pm", place: "office", title: "A quiet afternoon",
    choices: [{ id: "end", label: "Head home", short: "Head home", icon: "moon", next: null }],
  },
];

export const momentById = (id: string): Moment | undefined => MOMENTS.find((m) => m.id === id);
