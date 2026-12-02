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

  // Prüfungstermine der Fächer als ganztägige Einträge
  const exams = await db.course.findMany({
    where: { examDate: { gte: start, lt: end } },
    select: { id: true, name: true, color: true, examDate: true },
  });

  return NextResponse.json([
    ...exams.map((c) => ({
      id: `exam-${c.id}`,
      title: `Prüfung: ${c.name}`,
      start: c.examDate!.toISOString().slice(0, 10),
      allDay: true,
      color: c.color,
      url: `/uni/${c.id}`,
      extendedProps: { category: "UNI", course: c.name },
    })),
    ...events.map((e) => ({
      id: e.id,
      title: e.title,
      start: e.start,
      end: e.end,
      allDay: e.allDay,
      color: e.course?.color ?? e.hobby?.color ?? undefined,
      extendedProps: { category: e.category, location: e.location, course: e.course?.name },
    })),
  ]);
}
