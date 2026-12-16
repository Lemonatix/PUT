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

// ---------- Prüfungsstatus und ECTS ----------

export const COURSE_STATUS: Record<string, { label: string; className: string }> = {
  OPEN: { label: "offen", className: "bg-black/10 dark:bg-white/15" },
  PASSED: { label: "bestanden", className: "bg-green-600 text-white" },
  CREDITED: { label: "angerechnet", className: "bg-teal-600 text-white" },
  FAILED: { label: "nicht bestanden", className: "bg-red-600 text-white" },
};

/** Zählt die Prüfung als erbracht? */
export const isDone = (status: string) => status === "PASSED" || status === "CREDITED";

/** Note im deutschen Format, z. B. 2.3 → "2,3" */
export const formatGrade = (g: number | null | undefined) => (g == null ? "" : g.toFixed(1).replace(".", ","));

/** "2,3" oder "2.3" → 2.3; ungültig → null */
export function parseGrade(v: string | null): number | null {
  if (!v) return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 1 && n <= 5 ? Math.round(n * 10) / 10 : null;
}

type EctsCourse = { ects: number | null; status: string };

/**
 * ECTS-Stand über alle Semester: erbracht (bestanden/angerechnet + außerhalb von PUT),
 * offen (noch zu schreiben, auch nicht bestandene mit Wiederholung) und das Ergebnis, wenn alles klappt.
 */
export function ectsSummary(courses: EctsCourse[], priorEcts: number) {
  const sum = (list: EctsCourse[]) => list.reduce((s, c) => s + (c.ects ?? 0), 0);
  const earned = priorEcts + sum(courses.filter((c) => isDone(c.status)));
  const open = sum(courses.filter((c) => !isDone(c.status)));
  return { earned, open, planned: earned + open };
}

/** Gewichteter Notenschnitt (nach ECTS) über bestandene Fächer mit Note. */
export function gradeAverage(courses: { ects: number | null; status: string; grade: number | null }[]) {
  const graded = courses.filter((c) => c.status === "PASSED" && c.grade != null && (c.ects ?? 0) > 0);
  const weight = graded.reduce((s, c) => s + c.ects!, 0);
  if (weight === 0) return null;
  return Math.floor((graded.reduce((s, c) => s + c.grade! * c.ects!, 0) / weight) * 10) / 10;
}

/** Wie lange ein Prüfungstermin mit Uhrzeit im Kalender und bei der Planung blockiert. */
export const EXAM_MINUTES = 120;

/** "Klausur am 08.02.2027, 14:00 · MI HS1" */
export function examLabel(type: string | null, date: Date | null, time?: string | null, room?: string | null) {
  if (!date) return "kein Prüfungstermin";
  return `${EXAM_TYPES[type ?? "written"] ?? "Prüfung"} am ${formatDate(date)}${time ? `, ${time}` : ""}${room ? ` · ${room}` : ""}`;
}

// ---------- Themen als Liste ----------

export type ParsedTopic = { name: string; mastery: number; weight: number };

/**
 * Liest eine eingefügte Themenliste: ein Thema pro Zeile, optional mit Stand und Gewicht,
 * getrennt durch ";" oder "|" – z. B. "NMR-Spektroskopie; 2" oder "Glykolyse | 3 | 2".
 * Aufzählungszeichen ("- ", "* ", "1. ", "[ ]") am Zeilenanfang werden entfernt, leere Zeilen und Doppelte übersprungen.
 */
export function parseTopicList(text: string, defaultMastery = 1): ParsedTopic[] {
  const seen = new Set<string>();
  const result: ParsedTopic[] = [];
  const clamp = (v: string | undefined, fallback: number) => {
    const n = Number(v?.trim());
    return Number.isInteger(n) && n >= 1 && n <= 5 ? n : fallback;
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\s*(?:[-*•+]\s+|\d+[.)]\s+|\[[ xX]?\]\s*)+/, "").trim();
    if (!line) continue;
    const [name, mastery, weight] = line.split(/\s*[;|]\s*/);
    const clean = name.replace(/\s+/g, " ").trim();
    if (!clean || seen.has(clean.toLowerCase())) continue;
    seen.add(clean.toLowerCase());
    result.push({ name: clean.slice(0, 200), mastery: clamp(mastery, defaultMastery), weight: clamp(weight, 1) });
  }
  return result;
}
