import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { birthdayIn, eachDay } from "@/lib/leisure";

// Liefert alle Termine im angefragten Zeitraum im Format, das FullCalendar erwartet.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const start = new Date(searchParams.get("start") ?? Date.now());
  const end = new Date(searchParams.get("end") ?? Date.now());

  const events = await db.event.findMany({
    where: { start: { lt: end }, end: { gt: start }, hidden: false },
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
          extendedProps: { category: "HOBBY", location: s.location, kind: "training", link: "/hobbys" },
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
          extendedProps: { category: "SOCIAL", kind: "birthday", link: "/freunde" },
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
      extendedProps: { category: "UNI", course: c.name, kind: "exam", link: `/uni/${c.id}` },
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
        // manual = selbst eingetragen, import = aus einem Kalender-Abo, planned = automatisch geplant
        kind: e.planned ? "planned" : e.sourceId ? "import" : "manual",
      },
    })),
  ]);
}

const CATEGORY_KEYS = ["UNI", "STUDY", "HOBBY", "SOCIAL", "OTHER"];

// Termin von Hand anlegen
export async function POST(req: Request) {
  const body = await req.json();
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const start = new Date(body.start);
  const end = new Date(body.end);
  if (!title || isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    return NextResponse.json({ error: "Titel, Beginn und ein Ende nach dem Beginn sind Pflicht." }, { status: 400 });
  }
  const event = await db.event.create({
    data: {
      title,
      start,
      end,
      allDay: !!body.allDay,
      category: CATEGORY_KEYS.includes(body.category) ? body.category : "OTHER",
      location: typeof body.location === "string" && body.location.trim() ? body.location.trim() : null,
      description: typeof body.description === "string" && body.description.trim() ? body.description.trim() : null,
    },
  });
  return NextResponse.json(event, { status: 201 });
}
