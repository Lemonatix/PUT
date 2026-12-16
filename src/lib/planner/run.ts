import { db } from "../db";
import { examSlots } from "../exams";
import { EXAM_MINUTES } from "../uni";
import { eachDay, todayYmd } from "../leisure";
import { plan, type Interval, type PlanDay, type PlanSettings } from "./core";
import { parseHm, toInstant, toLocal } from "./time";

export async function getSettings() {
  return db.plannerSettings.upsert({ where: { id: "default" }, create: { id: "default" }, update: {} });
}

/**
 * Plant ab jetzt neu: löscht alle zukünftigen automatisch geplanten Blöcke
 * und legt Lern- und Übungsblöcke in die freien Zeiten der nächsten Tage.
 */
export async function runPlanner(now = new Date()) {
  const cfg = await getSettings();
  const settings: PlanSettings = {
    dayStart: parseHm(cfg.dayStart),
    dayEnd: parseHm(cfg.dayEnd),
    maxStudyMinutes: cfg.maxStudyMinutes,
    studyBlockMinutes: cfg.studyBlockMinutes,
    breakMinutes: cfg.breakMinutes,
    bufferMinutes: cfg.bufferMinutes,
    hoursPerLevel: cfg.hoursPerLevel,
    studyFreeWeekdays: cfg.studyFreeWeekdays.split(",").map(Number).filter(Boolean),
  };

  const today = todayYmd();
  const endDay = new Date(Date.parse(today) + cfg.horizonDays * 86_400_000).toISOString().slice(0, 10);
  const nowLocal = toLocal(now);
  const days: PlanDay[] = eachDay(today, endDay).map((d) => ({
    ...d,
    busy: [],
    // heute erst ab der nächsten Viertelstunde planen
    earliest: d.date === today ? Math.ceil((nowLocal.minutes + 1) / 15) * 15 : undefined,
  }));
  const byDate = new Map(days.map((d) => [d.date, d]));

  // Alte Planung ab jetzt verwerfen
  await db.event.deleteMany({ where: { planned: true, start: { gte: now } } });

  // ----- belegte Zeiten -----
  const rangeStart = toInstant(today, 0);
  const rangeEnd = toInstant(endDay, 0);
  const events = await db.event.findMany({
    where: { allDay: false, hidden: false, start: { lt: rangeEnd }, end: { gt: rangeStart } },
    select: { start: true, end: true },
  });
  for (const e of events) {
    const a = toLocal(e.start);
    const b = toLocal(e.end);
    // Termine über Mitternacht auf die einzelnen Tage aufteilen
    for (const d of eachDay(a.date, new Date(Date.parse(b.date) + 86_400_000).toISOString().slice(0, 10))) {
      const day = byDate.get(d.date);
      if (!day) continue;
      const from = d.date === a.date ? a.minutes : 0;
      const to = d.date === b.date ? b.minutes : 24 * 60;
      if (to > from) day.busy.push([from, to] as Interval);
    }
  }
  // Prüfungen mit Uhrzeit blockieren ihre Zeit
  const examCourses = await db.course.findMany({
    where: {
      OR: [
        { examDate: { gte: rangeStart, lt: rangeEnd }, examTime: { not: null } },
        { retakeDate: { gte: rangeStart, lt: rangeEnd }, retakeTime: { not: null } },
      ],
    },
  });
  for (const slot of examCourses.flatMap(examSlots)) {
    const day = byDate.get(slot.date);
    if (day && slot.time) day.busy.push([parseHm(slot.time), parseHm(slot.time) + EXAM_MINUTES]);
  }
  const schedules = await db.hobbySchedule.findMany();
  for (const day of days) {
    for (const s of schedules.filter((s) => s.weekday === day.weekday)) {
      day.busy.push([parseHm(s.startTime), parseHm(s.endTime)]);
    }
  }

  // ----- Fächer und Hobbys -----
  const current = await db.semester.findFirst({ where: { isCurrent: true } });
  const courses = await db.course.findMany({
    where: {
      ...(current ? { semesterId: current.id } : { examDate: { gte: rangeStart } }),
      // bestandene und angerechnete Fächer brauchen keine Lernzeit mehr
      status: { notIn: ["PASSED", "CREDITED"] },
    },
    include: { topics: true, semester: true },
  });
  const hobbies = await db.hobby.findMany();

  const result = plan({
    days,
    settings,
    courses: courses.map((c) => ({
      id: c.id,
      name: c.name,
      ects: c.ects,
      hasExam: !!c.examDate,
      // ohne Prüfungstermin bis Semesterende verteilen
      deadline: (c.examDate ?? c.semester.endDate).toISOString().slice(0, 10),
      topics: c.topics,
    })),
    hobbies: hobbies.map((h) => ({
      id: h.id,
      name: h.name,
      kind: h.kind,
      milestone: h.milestone,
      weeklyMinutes: h.weeklyMinutes,
      sessionMinutes: h.sessionMinutes,
    })),
  });

  await db.event.createMany({
    data: result.blocks.map((b) => ({
      title: b.title,
      description: b.description || null,
      start: toInstant(b.date, b.start),
      end: toInstant(b.date, b.end),
      category: b.kind,
      planned: true,
      courseId: b.courseId ?? null,
      topicId: b.topicId ?? null,
      hobbyId: b.hobbyId ?? null,
    })),
  });

  return { ...result, from: today, to: endDay };
}
