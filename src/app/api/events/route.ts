import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Liefert alle Termine im angefragten Zeitraum im Format, das FullCalendar erwartet.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const start = new Date(searchParams.get("start") ?? Date.now());
  const end = new Date(searchParams.get("end") ?? Date.now());

  const events = await db.event.findMany({
    where: { start: { lt: end }, end: { gt: start } },
    include: { course: { select: { name: true, color: true } }, hobby: { select: { color: true } } },
    orderBy: { start: "asc" },
  });

  return NextResponse.json(
    events.map((e) => ({
      id: e.id,
      title: e.title,
      start: e.start,
      end: e.end,
      allDay: e.allDay,
      color: e.course?.color ?? e.hobby?.color ?? undefined,
      extendedProps: { category: e.category, location: e.location, course: e.course?.name },
    })),
  );
}
