import { db } from "./db";
import { examSlots } from "./exams";
import { eachDay } from "./leisure";
import { parseHm, toInstant, toLocal } from "./planner/time";

export type Conflict = { title: string; start: string; end: string; kind: string };

/** Überschneiden sich [a0, a1) und [b0, b1)? Berührende Termine (10–12 und 12–14) zählen nicht. */
export const overlaps = (a0: Date, a1: Date, b0: Date, b1: Date) => a0 < b1 && b0 < a1;

/**
 * Feste Termine, die mit dem Zeitraum kollidieren: eigene und importierte Termine, Hobby-Trainings
 * und Prüfungen mit Uhrzeit. Automatisch geplante Blöcke zählen nicht – die verschiebt „Jetzt planen“.
 */
export async function findConflicts(start: Date, end: Date, excludeId?: string): Promise<Conflict[]> {
  const out: Conflict[] = [];
  const iso = (d: Date) => d.toISOString();

  const events = await db.event.findMany({
    where: {
      start: { lt: end },
      end: { gt: start },
      hidden: false,
      planned: false,
      allDay: false,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { title: true, start: true, end: true, sourceId: true },
    orderBy: { start: "asc" },
  });
  for (const e of events) out.push({ title: e.title, start: iso(e.start), end: iso(e.end), kind: e.sourceId ? "import" : "manual" });

  // Wöchentliche Hobby-Termine an den betroffenen Tagen (Ortszeit)
  const from = toLocal(start).date;
  const to = new Date(Date.parse(toLocal(end).date) + 86_400_000).toISOString().slice(0, 10);
  const days = eachDay(from, to);
  const schedules = await db.hobbySchedule.findMany({ include: { hobby: { select: { name: true } } } });
  for (const d of days) {
    for (const s of schedules.filter((x) => x.weekday === d.weekday)) {
      const a = toInstant(d.date, parseHm(s.startTime));
      const b = toInstant(d.date, parseHm(s.endTime));
      if (overlaps(start, end, a, b)) out.push({ title: s.hobby.name, start: iso(a), end: iso(b), kind: "training" });
    }
  }

  // Prüfungen mit Uhrzeit
  const dayStart = new Date(`${from}T00:00:00Z`);
  const dayEnd = new Date(`${to}T00:00:00Z`);
  const courses = await db.course.findMany({
    where: {
      OR: [
        { examDate: { gte: new Date(dayStart.getTime() - 86_400_000), lt: dayEnd }, examTime: { not: null } },
        { retakeDate: { gte: new Date(dayStart.getTime() - 86_400_000), lt: dayEnd }, retakeTime: { not: null } },
      ],
    },
  });
  for (const slot of courses.flatMap(examSlots)) {
    if (slot.start && slot.end && overlaps(start, end, slot.start, slot.end)) {
      out.push({ title: slot.title, start: iso(slot.start), end: iso(slot.end), kind: "exam" });
    }
  }

  return out.sort((a, b) => a.start.localeCompare(b.start));
}
