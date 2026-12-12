import type { TaskType } from "../domain/types";

/**
 * Why a task stays off the platform at a school (P2-M4-11, the product team's section). A task with no entry
 * shows as a gap ("blocker ?"), never a guess. Invented (docs/DATA.md).
 */
export const blockers: Readonly<Record<string, Partial<Record<TaskType, string>>>> = {
  "kestrel-bay": {
    essays: "teachers don't yet trust the AI's judgment on essays",
    "lesson-prep": "the platform has no lesson-prep tool",
    reports: "report cards go through the district's own system",
    feedback: "feedback comments read as generic for older grades",
    "pd-planning": "PD is planned in the school's own calendar",
  },
  "harlow-grove": {
    quizzes: "uploads fail on patchy home internet",
    essays: "uploads fail on patchy home internet",
    feedback: "uploads fail on patchy home internet",
    reports: "report cards go through the district's own system",
    "usage-review": "the admin stopped checking usage after the outages",
  },
  "banksia-heights": { "pd-planning": "PD is planned in the school's own calendar" },
  "wattle-creek": {
    essays: "work is done offline first and sync drops submissions",
    feedback: "work is done offline first and sync drops submissions",
  },
  "north-point": { "usage-review": "nobody has shown the admin the usage reports" },
};
