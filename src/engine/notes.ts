// spec: P2-M4-07
// Margin notes: what the player writes about a person in the week being played. They outlive the week's game,
// so they are kept for the whole term, by person and week.
export interface Note {
  readonly text: string;
  /** ISO time it was written */
  readonly at: string;
}
export type Notes = Readonly<Record<string, readonly Note[]>>;

export const NOTE_MAX = 280;
const keyOf = (personId: string, week: number) => `${personId}|${week}`;

export const notesFor = (notes: Notes, personId: string, week: number): readonly Note[] => notes[keyOf(personId, week)] ?? [];

export function addNote(notes: Notes, personId: string, week: number, text: string, at: Date = new Date()): Notes {
  const t = text.trim();
  if (!t) throw new Error("write something first");
  const k = keyOf(personId, week);
  return { ...notes, [k]: [...(notes[k] ?? []), { text: t.slice(0, NOTE_MAX), at: at.toISOString() }] };
}

/** Every note of one week, with its person, in the order written. */
export function notesOfWeek(notes: Notes, week: number): { personId: string; note: Note }[] {
  return Object.entries(notes)
    .filter(([k]) => Number(k.slice(k.lastIndexOf("|") + 1)) === week)
    .flatMap(([k, ns]) => ns.map((note) => ({ personId: k.slice(0, k.lastIndexOf("|")), note })))
    .sort((a, b) => a.note.at.localeCompare(b.note.at));
}
