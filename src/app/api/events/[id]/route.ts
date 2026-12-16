import { NextResponse } from "next/server";
import { db } from "@/lib/db";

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

// Termin ändern – derzeit nur „vorläufig“ an/aus (z. B. wenn die Abfahrtszeit feststeht)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (typeof body.tentative !== "boolean") {
    return NextResponse.json({ error: "Nur „tentative“ (true/false) kann geändert werden." }, { status: 400 });
  }
  const event = await db.event.findUnique({ where: { id }, select: { sourceId: true, planned: true } });
  if (!event) return NextResponse.json({ error: "Termin nicht gefunden." }, { status: 404 });
  if (event.sourceId || event.planned) {
    return NextResponse.json({ error: "Nur selbst eingetragene Termine können vorläufig sein." }, { status: 400 });
  }
  await db.event.update({ where: { id }, data: { tentative: body.tentative } });
  return NextResponse.json({ ok: true });
}
