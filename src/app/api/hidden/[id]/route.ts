import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Ausgeblendete Reihe wieder einblenden
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await db.hiddenSeries.findUnique({ where: { id } });
  if (!s) return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });
  await db.hiddenSeries.delete({ where: { id } });
  const { count } = await db.event.updateMany({ where: { sourceId: s.sourceId, title: s.title }, data: { hidden: false } });
  return NextResponse.json({ ok: true, shown: count });
}
