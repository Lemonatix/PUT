import { addMonths, subMonths } from "date-fns";
import { db } from "./db";
import { parseIcs } from "./ics";
import { matchCourse } from "./uni";

/** Quellen aus einer hochgeladenen Datei haben statt einer URL "upload:<Dateiname>". */
export const UPLOAD_PREFIX = "upload:";

/**
 * Lädt eine Kalenderquelle (ICS-URL) neu und gleicht die Termine ab.
 */
export async function syncSource(sourceId: string) {
  const source = await db.calendarSource.findUniqueOrThrow({ where: { id: sourceId } });
  if (source.url.startsWith(UPLOAD_PREFIX)) {
    throw new Error("Dieser Kalender wurde als Datei hochgeladen – bitte die neue ICS-Datei hochladen.");
  }

  // TUMonline liefert webcal://-Links – für fetch auf https umstellen
  const url = source.url.replace(/^webcal:\/\//i, "https://");
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Kalender konnte nicht geladen werden (HTTP ${res.status})`);
  return importIcs(sourceId, await res.text());
}

/**
 * Gleicht die Termine einer Quelle mit dem Inhalt einer ICS-Datei ab:
 * neue werden angelegt, geänderte aktualisiert, entfallene gelöscht.
 */
export async function importIcs(sourceId: string, text: string) {
  const source = await db.calendarSource.findUniqueOrThrow({ where: { id: sourceId } });
  if (!text.includes("BEGIN:VCALENDAR")) throw new Error("Das ist keine gültige ICS-Kalenderdatei.");

  const now = new Date();
  const events = parseIcs(text, subMonths(now, 6), addMonths(now, 12));

  // Fächer, deren Suchtext im Titel vorkommt, automatisch zuordnen
  const courses = await db.course.findMany({ where: { matchText: { not: null } }, select: { id: true, matchText: true } });

  // Ausgeblendete Reihen: neu importierte Termine mit diesem Titel gleich ausblenden
  const hiddenTitles = new Set(
    (await db.hiddenSeries.findMany({ where: { sourceId }, select: { title: true } })).map((h) => h.title),
  );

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
      courseId: matchCourse(e.title, courses),
    };
    await db.event.upsert({
      where: { sourceId_externalId: { sourceId, externalId: e.externalId } },
      create: { ...data, sourceId, externalId: e.externalId, hidden: hiddenTitles.has(e.title) },
      update: data,
    });
  }

  const removed = await db.event.deleteMany({
    where: { sourceId, externalId: { notIn: [...seen] } },
  });

  await db.calendarSource.update({ where: { id: sourceId }, data: { lastSyncedAt: now } });
  return { imported: events.length, removed: removed.count };
}
