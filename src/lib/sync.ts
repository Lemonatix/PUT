import { addMonths, subMonths } from "date-fns";
import { db } from "./db";
import { parseIcs } from "./ics";

/**
 * Lädt eine Kalenderquelle (ICS-URL) neu und gleicht die Termine ab:
 * neue werden angelegt, geänderte aktualisiert, entfallene gelöscht.
 */
export async function syncSource(sourceId: string) {
  const source = await db.calendarSource.findUniqueOrThrow({ where: { id: sourceId } });

  // TUMonline liefert webcal://-Links – für fetch auf https umstellen
  const url = source.url.replace(/^webcal:\/\//i, "https://");
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Kalender konnte nicht geladen werden (HTTP ${res.status})`);
  const text = await res.text();

  const now = new Date();
  const events = parseIcs(text, subMonths(now, 6), addMonths(now, 12));

  // Fächer, deren Suchtext im Titel vorkommt, automatisch zuordnen
  const courses = await db.course.findMany({ where: { matchText: { not: null } } });
  const courseFor = (title: string) =>
    courses.find((c) => c.matchText && title.toLowerCase().includes(c.matchText.toLowerCase()))?.id ?? null;

  const seen = new Set<string>();
  for (const e of events) {
    seen.add(e.externalId);
    const data = {
      title: e.title,
      start: e.start,
      end: e.end,
      allDay: e.allDay,
      location: e.location ?? null,
      description: e.description ?? null,
      category: source.category,
      courseId: courseFor(e.title),
    };
    await db.event.upsert({
      where: { sourceId_externalId: { sourceId, externalId: e.externalId } },
      create: { ...data, sourceId, externalId: e.externalId },
      update: data,
    });
  }

  const removed = await db.event.deleteMany({
    where: { sourceId, externalId: { notIn: [...seen] } },
  });

  await db.calendarSource.update({ where: { id: sourceId }, data: { lastSyncedAt: now } });
  return { imported: events.length, removed: removed.count };
}
