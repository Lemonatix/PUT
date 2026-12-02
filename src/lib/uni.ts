import { db } from "./db";

type Matchable = { id: string; matchText: string | null };

/** Findet das Fach, dessen Suchtext (z. B. "MA0001" oder "Analysis 1") im Termintitel vorkommt. */
export function matchCourse(title: string, courses: Matchable[]): string | null {
  const t = title.toLowerCase();
  return courses.find((c) => c.matchText && t.includes(c.matchText.trim().toLowerCase()))?.id ?? null;
}

/** Ordnet alle importierten Termine neu den Fächern zu – nach dem Anlegen/Ändern eines Fachs. */
export async function reassignImportedEvents() {
  const courses = await db.course.findMany({ where: { matchText: { not: null } }, select: { id: true, matchText: true } });
  const events = await db.event.findMany({ where: { sourceId: { not: null } }, select: { id: true, title: true, courseId: true } });
  for (const e of events) {
    const courseId = matchCourse(e.title, courses);
    if (courseId !== e.courseId) await db.event.update({ where: { id: e.id }, data: { courseId } });
  }
}

export const MASTERY_LEVELS = [
  { value: 1, label: "Keine Ahnung", short: "neu" },
  { value: 2, label: "Grob gehört", short: "grob" },
  { value: 3, label: "Verstanden, aber unsicher", short: "unsicher" },
  { value: 4, label: "Kann ich anwenden", short: "sicher" },
  { value: 5, label: "Sitzt perfekt", short: "perfekt" },
] as const;

/** Wie man ein Thema bei diesem Stand am sinnvollsten lernt. */
export function studyMethod(mastery: number): { phase: string; how: string } {
  if (mastery <= 2)
    return { phase: "Verstehen", how: "Skript bzw. Vorlesung durcharbeiten, eigene Zusammenfassung schreiben, Beispiele nachrechnen." };
  if (mastery === 3)
    return { phase: "Üben", how: "Übungsblätter und Tutoraufgaben selbst lösen, erst danach die Lösung anschauen." };
  if (mastery === 4)
    return { phase: "Festigen", how: "Altklausur-Aufgaben unter Zeitdruck, Fehler gezielt nacharbeiten." };
  return { phase: "Wiederholen", how: "Kurz mit Karteikarten / Active Recall auffrischen, sonst Zeit für schwächere Themen nutzen." };
}

type TopicLike = { mastery: number; weight: number };

/** Gewichteter Fortschritt 0–100 %: Stufe 1 = 0 %, Stufe 5 = 100 %. */
export function courseProgress(topics: TopicLike[]): number | null {
  const total = topics.reduce((s, t) => s + t.weight, 0);
  if (total === 0) return null;
  const score = topics.reduce((s, t) => s + t.weight * ((t.mastery - 1) / 4), 0);
  return Math.round((score / total) * 100);
}

export const formatDate = (d: Date | null | undefined) =>
  d ? d.toLocaleDateString("de-DE", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" }) : "–";

/** Wert für <input type="date"> */
export const toDateInput = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

export const EXAM_TYPES: Record<string, string> = {
  written: "Klausur",
  oral: "Mündlich",
  project: "Projekt/Abgabe",
  none: "Keine Prüfung",
};
