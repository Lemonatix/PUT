import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Übersicht über Ausgeblendetes: ganze Reihen und einzeln ausgeblendete Termine
export async function GET() {
  const series = await db.hiddenSeries.findMany({
    orderBy: { title: "asc" },
    include: { source: { select: { name: true } } },
  });
  const seriesKeys = new Set(series.map((s) => `${s.sourceId}\u0000${s.title}`));
  const hiddenEvents = await db.event.findMany({
    where: { hidden: true },
    select: { sourceId: true, title: true },
  });
  const singles = hiddenEvents.filter((e) => !seriesKeys.has(`${e.sourceId}\u0000${e.title}`)).length;
  const counts = new Map<string, number>();
  for (const e of hiddenEvents) {
    const k = `${e.sourceId}\u0000${e.title}`;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return NextResponse.json({
    series: series.map((s) => ({
      id: s.id,
      title: s.title,
      source: s.source.name,
      events: counts.get(`${s.sourceId}\u0000${s.title}`) ?? 0,
    })),
    singles,
  });
}

// Alle einzeln ausgeblendeten Termine wieder einblenden (Reihen bleiben ausgeblendet)
export async function DELETE() {
  const series = await db.hiddenSeries.findMany({ select: { sourceId: true, title: true } });
  const { count } = await db.event.updateMany({
    where: series.length
      ? { hidden: true, NOT: series.map((s) => ({ sourceId: s.sourceId, title: s.title })) }
      : { hidden: true },
    data: { hidden: false },
  });
  return NextResponse.json({ ok: true, shown: count });
}
