import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { birthdayIn, eachDay } from "@/lib/leisure";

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

  // Wiederkehrendes wird nicht gespeichert, sondern für den angefragten Zeitraum erzeugt.
  // Ohne Zeitzonen-Angabe interpretiert FullCalendar die Zeiten als Ortszeit des Browsers.
  const startDay = (searchParams.get("start") ?? start.toISOString()).slice(0, 10);
  const endDay = (searchParams.get("end") ?? end.toISOString()).slice(0, 10);
  const days = eachDay(startDay, endDay);

  const hobbies = await db.hobby.findMany({ include: { schedules: true } });
  const trainings = days.flatMap((d) =>
    hobbies.flatMap((h) =>
      h.schedules
        .filter((s) => s.weekday === d.weekday)
        .map((s) => ({
          id: `hobby-${s.id}-${d.date}`,
          title: h.name,
          start: `${d.date}T${s.startTime}:00`,
          end: `${d.date}T${s.endTime}:00`,
          color: h.color,
          extendedProps: { category: "HOBBY", location: s.location },
        })),
    ),
  );

  const people = await db.person.findMany({ where: { birthDay: { not: null }, birthMonth: { not: null } } });
  const years = [...new Set([startDay, endDay].map((d) => Number(d.slice(0, 4))))];
  const birthdays = people.flatMap((p) =>
    years
      .map((y) => birthdayIn(p, y))
      .filter((d): d is string => !!d && d >= startDay && d < endDay)
      .map((d) => {
        const age = p.birthYear ? Number(d.slice(0, 4)) - p.birthYear : null;
        return {
          id: `bday-${p.id}-${d}`,
          title: `🎂 ${p.name}${age ? ` (${age})` : ""}`,
          start: d,
          allDay: true,
          extendedProps: { category: "SOCIAL" },
        };
      }),
  );

  return NextResponse.json([
    ...birthdays,
    ...trainings,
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
      extendedProps: {
        category: e.category,
        location: e.location,
        course: e.course?.name,
        planned: e.planned,
        description: e.description,
      },
    })),
  ]);
}
