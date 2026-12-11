import { describe, expect, it } from "vitest";
import { seedSource } from "../src/seed/seedSource";
import { clockLabel, commuteAt, lateEvidence, nightAt, residentOf, statusAt } from "../src/engine/town";

const src = seedSource();
const teacher = { role: "teacher", late: false } as const;
const lateTeacher = { role: "teacher", late: true } as const;
const admin = { role: "admin", late: false } as const;

describe("day clock", () => {
  // Expected statuses come from the spec's timetable (teachers leave 3:30 pm, admins 5 pm, late glow after 9 pm), worked out by hand.
  it("[P2-M2-02] a teacher's day: home, on the way, at school, on the way home, home, asleep", () => {
    expect(statusAt(teacher, 7)).toBe("home");
    expect(statusAt(teacher, 7.7)).toBe("commute");
    expect(statusAt(teacher, 10)).toBe("school");
    expect(statusAt(teacher, 15.25)).toBe("school");
    expect(statusAt(teacher, 15.75)).toBe("commute");
    expect(statusAt(teacher, 19)).toBe("home");
    expect(statusAt(teacher, 21.7)).toBe("home");
    expect(statusAt(teacher, 23)).toBe("asleep");
  });

  it("[P2-M2-02] an admin is still at school at 4:30 pm and heads home after 5", () => {
    expect(statusAt(admin, 16.5)).toBe("school");
    expect(statusAt(admin, 17.25)).toBe("commute");
    expect(statusAt(admin, 18.5)).toBe("home");
  });

  it("[P2-M2-02] someone who marks after 9 pm is still working at 9:40 pm and asleep by 11:30", () => {
    expect(statusAt(lateTeacher, 20.5)).toBe("home");
    expect(statusAt(lateTeacher, 21.7)).toBe("late");
    expect(statusAt(lateTeacher, 23.5)).toBe("asleep");
  });

  it("[P2-M2-02] the commute runs from home (0) to school (1) in the morning and back in the afternoon", () => {
    expect(commuteAt(teacher, 7.4)).toBe(0);
    expect(commuteAt(teacher, 7.7)).toBeCloseTo(0.5, 5);
    expect(commuteAt(teacher, 10)).toBeNull();
    expect(commuteAt(teacher, 15.5)).toBe(1);
    expect(commuteAt(admin, 17.375)).toBeCloseTo(0.5, 5);
    expect(commuteAt(teacher, 20)).toBeNull();
  });

  it("[P2-M2-02] the late glow belongs only to people whose facts say they mark after 9 pm", () => {
    const late = src.listPeople().filter((p) => p.role !== "student" && residentOf(src, p.id).late).map((p) => p.id).sort();
    // from the seed's authored facts: marks_after_9pm = yes
    expect(late).toEqual(["callum", "dana", "ines", "marco", "priya"]);
  });

  it("[P2-M2-02] a late worker's evidence is the words in their profile with the source", () => {
    expect(lateEvidence(src, "dana")).toEqual({ text: "14 of the last 20 nights", source: "usage log", confidence: 3 });
    expect(lateEvidence(src, "hale")).toBeUndefined();
  });

  it("[P2-M2-02] night darkens after 5 pm and lifts by morning; labels read like a clock", () => {
    expect(nightAt(12)).toBe(0);
    expect(nightAt(21.7)).toBeGreaterThan(0.4);
    expect(nightAt(19)).toBeLessThan(nightAt(21));
    expect(clockLabel(15.5)).toBe("3:30 pm");
    expect(clockLabel(21.7)).toBe("9:40 pm");
    expect(clockLabel(6)).toBe("6:00 am");
    expect(clockLabel(12)).toBe("12:00 pm");
  });
});
