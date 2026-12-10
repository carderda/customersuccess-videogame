import type { Role } from "../domain/types";

/**
 * Shared traits planted in the seed, at least one per lens.
 * A pattern holds when ≥ 60% (and at least 2) of the chapter's people in `role` hold the trait:
 *  - scope "self": the person's own fact key = value;
 *  - scope "class": over half of the teacher's class has fact key = value (teachers only).
 * The noticing step (P2-M1-06) must propose exactly the patterns that hold.
 */
export interface PlantedPattern {
  readonly lens: "risk" | "location" | "institutionType";
  readonly group: string;
  readonly role: Exclude<Role, "student">;
  readonly scope: "self" | "class";
  readonly key: string;
  readonly value: string;
}

export const plantedPatterns: readonly PlantedPattern[] = [
  { lens: "risk", group: "high", role: "teacher", scope: "self", key: "marks_after_9pm", value: "yes" },
  { lens: "risk", group: "medium", role: "teacher", scope: "class", key: "asks_ai_before_teacher", value: "yes" },
  { lens: "risk", group: "low", role: "admin", scope: "self", key: "renewal_owner_unclear", value: "yes" },
  { lens: "location", group: "metro", role: "teacher", scope: "self", key: "parents_ask_about_ai", value: "yes" },
  { lens: "location", group: "regional", role: "teacher", scope: "self", key: "patchy_internet_at_home", value: "yes" },
  { lens: "location", group: "regional", role: "teacher", scope: "class", key: "patchy_internet_at_home", value: "yes" },
  { lens: "location", group: "remote", role: "teacher", scope: "class", key: "works_offline_first", value: "yes" },
  { lens: "location", group: "remote", role: "teacher", scope: "class", key: "asks_ai_before_teacher", value: "yes" },
  { lens: "institutionType", group: "traditional", role: "teacher", scope: "self", key: "marks_after_9pm", value: "yes" },
  { lens: "institutionType", group: "distance-ed", role: "teacher", scope: "class", key: "works_offline_first", value: "yes" },
  { lens: "institutionType", group: "distance-ed", role: "teacher", scope: "class", key: "asks_ai_before_teacher", value: "yes" },
  { lens: "institutionType", group: "tutoring", role: "admin", scope: "self", key: "renewal_owner_unclear", value: "yes" },
];
