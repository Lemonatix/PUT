"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { parseGrade, parseTopicList, reassignImportedEvents } from "@/lib/uni";
import { date, num, str } from "@/lib/form";

function refresh(courseId?: string) {
  revalidatePath("/uni");
  revalidatePath("/");
  if (courseId) revalidatePath(`/uni/${courseId}`);
}

// ---------- Semester ----------

export async function createSemester(f: FormData) {
  const isCurrent = f.get("isCurrent") === "on";
  if (isCurrent) await db.semester.updateMany({ data: { isCurrent: false } });
  await db.semester.create({
    data: { name: str(f, "name")!, startDate: date(f, "startDate")!, endDate: date(f, "endDate")!, isCurrent },
  });
  refresh();
}

export async function setCurrentSemester(id: string) {
  await db.$transaction([
    db.semester.updateMany({ data: { isCurrent: false } }),
    db.semester.update({ where: { id }, data: { isCurrent: true } }),
  ]);
  refresh();
}

export async function deleteSemester(id: string) {
  await db.semester.delete({ where: { id } });
  refresh();
}

// ---------- Fächer ----------

const STATUSES = ["OPEN", "PASSED", "FAILED", "CREDITED"];
const time = (f: FormData, k: string) => {
  const v = str(f, k);
  return v && /^\d{2}:\d{2}$/.test(v) ? v : null;
};

function courseData(f: FormData) {
  const status = str(f, "status");
  return {
    name: str(f, "name")!,
    ects: num(f, "ects"),
    color: str(f, "color") ?? "#3b82f6",
    examDate: date(f, "examDate"),
    examTime: time(f, "examTime"),
    examRoom: str(f, "examRoom"),
    examType: str(f, "examType"),
    retakeDate: date(f, "retakeDate"),
    retakeTime: time(f, "retakeTime"),
    retakeRoom: str(f, "retakeRoom"),
    status: status && STATUSES.includes(status) ? status : "OPEN",
    grade: parseGrade(str(f, "grade")),
    matchText: str(f, "matchText"),
  };
}

// Bleibt auf der Übersicht, damit man mehrere Fächer hintereinander anlegen kann
export async function createCourse(semesterId: string, f: FormData) {
  await db.course.create({ data: { ...courseData(f), semesterId } });
  await reassignImportedEvents();
  refresh();
}

export async function updateCourse(id: string, f: FormData) {
  await db.course.update({ where: { id }, data: courseData(f) });
  await reassignImportedEvents();
  refresh(id);
}

export async function deleteCourse(id: string) {
  await db.course.delete({ where: { id } });
  refresh();
  redirect("/uni");
}

// ---------- Themen ----------

export async function createTopic(courseId: string, f: FormData) {
  await db.topic.create({
    data: { courseId, name: str(f, "name")!, mastery: num(f, "mastery") ?? 1, weight: num(f, "weight") ?? 1 },
  });
  refresh(courseId);
}

/** Mehrere Themen auf einmal: ein Thema pro Zeile, optional „; Stand; Gewicht“. Vorhandene Namen werden übersprungen. */
export async function importTopics(courseId: string, f: FormData) {
  const parsed = parseTopicList(str(f, "list") ?? "", num(f, "mastery") ?? 1);
  const existing = new Set(
    (await db.topic.findMany({ where: { courseId }, select: { name: true } })).map((t) => t.name.toLowerCase()),
  );
  const fresh = parsed.filter((t) => !existing.has(t.name.toLowerCase()));
  if (fresh.length > 0) await db.topic.createMany({ data: fresh.map((t) => ({ ...t, courseId })) });
  refresh(courseId);
}

// ---------- ECTS-Einstellungen ----------

export async function updateStudySettings(f: FormData) {
  const data = {
    priorEcts: Math.max(0, num(f, "priorEcts") ?? 0),
    degreeEcts: Math.max(1, num(f, "degreeEcts") ?? 180),
    thesisEcts: Math.max(0, num(f, "thesisEcts") ?? 110),
    masterEcts: Math.max(0, num(f, "masterEcts") ?? 130),
  };
  await db.studySettings.upsert({ where: { id: "default" }, create: { id: "default", ...data }, update: data });
  refresh();
}

export async function updateTopic(id: string, data: { mastery?: number; weight?: number; name?: string }) {
  const topic = await db.topic.update({ where: { id }, data });
  refresh(topic.courseId);
}

export async function deleteTopic(id: string) {
  const topic = await db.topic.delete({ where: { id } });
  refresh(topic.courseId);
}
