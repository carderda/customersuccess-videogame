import type { Role } from "../domain/types";

/**
 * Shared traits planted in the seed, at least one per lens.
 * A pattern holds when ≥ 60% (and at least 2) of the chapter's people in `role` have fact key = value.
 * The noticing step (P2-M1-06) must propose exactly the patterns that hold.
 */
export interface PlantedPattern {
  readonly lens: "risk" | "location" | "institutionType";
  readonly group: string;
  readonly role: Role;
  readonly key: string;
  readonly value: string;
}

export const plantedPatterns: readonly PlantedPattern[] = [
  { lens: "risk", group: "high", role: "teacher", key: "marks_after_9pm", value: "yes" },
  { lens: "risk", group: "medium", role: "student", key: "asks_ai_before_teacher", value: "yes" },
  { lens: "risk", group: "low", role: "admin", key: "renewal_owner_unclear", value: "yes" },
  { lens: "location", group: "regional", role: "teacher", key: "patchy_internet_at_home", value: "yes" },
  { lens: "location", group: "regional", role: "student", key: "patchy_internet_at_home", value: "yes" },
  { lens: "location", group: "remote", role: "student", key: "works_offline_first", value: "yes" },
  { lens: "institutionType", group: "traditional", role: "teacher", key: "marks_after_9pm", value: "yes" },
  { lens: "institutionType", group: "distance-ed", role: "student", key: "works_offline_first", value: "yes" },
  { lens: "institutionType", group: "tutoring", role: "admin", key: "renewal_owner_unclear", value: "yes" },
];
