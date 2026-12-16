import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { findConflicts } from "@/lib/conflicts";

// Termin löschen. Importierte Termine werden nur ausgeblendet –
// sonst würde der nächste Kalender-Abgleich sie wieder anlegen.
// Mit ?series=1 wird die ganze Reihe (gleicher Titel, gleiche Quelle) ausgeblendet, auch künftige Termine.
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const series = new URL(req.url).searchParams.get("series") === "1";
  const event = await db.event.findUnique({ where: { id }, select: { sourceId: true, title: true } });
  if (!event) return NextResponse.json({ error: "Termin nicht gefunden." }, { status: 404 });

  if (event.sourceId && series) {
    const { sourceId, title } = event;
    await db.hiddenSeries.upsert({
      where: { sourceId_title: { sourceId, title } },
      create: { sourceId, title },
      update: {},
    });
    const { count } = await db.event.updateMany({ where: { sourceId, title }, data: { hidden: true } });
    return NextResponse.json({ ok: true, hidden: count });
  }

  if (event.sourceId) await db.event.update({ where: { id }, data: { hidden: true } });
  else await db.event.delete({ where: { id } });
  return NextResponse.json({ ok: true, hidden: 1 });
}

const CATEGORY_KEYS = ["UNI", "STUDY", "HOBBY", "SOCIAL", "OTHER"];
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/**
 * Termin ändern: Titel, Zeit, Kategorie, Ort, Notiz und „vorläufig“ – jedes Feld optional.
 * Geht für selbst eingetragene und automatisch geplante Termine. Ein geplanter Block wird dabei
 * zu einem festen Termin, damit „Jetzt planen“ ihn nicht wieder verschiebt.
 * Importierte Termine kommen aus dem Kalender-Abo; dort würde der nächste Abgleich Änderungen überschreiben.
 * Bei Überschneidungen kommt 409 mit der Liste zurück, bis mit `force` bewusst gespeichert wird.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const event = await db.event.findUnique({ where: { id } });
  if (!event) return NextResponse.json({ error: "Termin nicht gefunden." }, { status: 404 });
  if (event.sourceId) {
    return NextResponse.json(
      { error: "Importierte Termine werden beim nächsten Kalender-Abgleich überschrieben und lassen sich hier nicht ändern." },
      { status: 400 },
    );
  }

  const data: Record<string, unknown> = {};
  if ("title" in body) {
    const title = text(body.title);
    if (!title) return NextResponse.json({ error: "Der Titel darf nicht leer sein." }, { status: 400 });
    data.title = title;
  }
  if ("category" in body && CATEGORY_KEYS.includes(body.category)) data.category = body.category;
  if ("location" in body) data.location = text(body.location);
  if ("description" in body) data.description = text(body.description);
  if (typeof body.tentative === "boolean") data.tentative = body.tentative;
  if (typeof body.allDay === "boolean") data.allDay = body.allDay;

  const start = "start" in body ? new Date(body.start) : event.start;
  const end = "end" in body ? new Date(body.end) : event.end;
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    return NextResponse.json({ error: "Das Ende muss nach dem Beginn liegen." }, { status: 400 });
  }
  const timeChanged = start.getTime() !== event.start.getTime() || end.getTime() !== event.end.getTime();
  if (timeChanged) Object.assign(data, { start, end });

  const allDay = (data.allDay as boolean | undefined) ?? event.allDay;
  if (timeChanged && !allDay && !body.force) {
    const conflicts = await findConflicts(start, end, id);
    if (conflicts.length > 0) return NextResponse.json({ conflicts }, { status: 409 });
  }

  // Von Hand geändert → kein automatisch geplanter Block mehr
  if (event.planned && Object.keys(data).some((k) => k !== "tentative")) data.planned = false;

  const updated = await db.event.update({ where: { id }, data });
  return NextResponse.json(updated);
}
