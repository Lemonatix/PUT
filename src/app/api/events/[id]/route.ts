import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Termin löschen. Importierte Termine werden nur ausgeblendet –
// sonst würde der nächste Kalender-Abgleich sie wieder anlegen.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await db.event.findUnique({ where: { id }, select: { sourceId: true } });
  if (!event) return NextResponse.json({ error: "Termin nicht gefunden." }, { status: 404 });

  if (event.sourceId) await db.event.update({ where: { id }, data: { hidden: true } });
  else await db.event.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
