"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { reassignImportedEvents } from "@/lib/uni";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};
const num = (f: FormData, k: string) => {
  const v = str(f, k);
  return v === null ? null : Number(v);
};
const date = (f: FormData, k: string) => {
  const v = str(f, k);
  return v === null ? null : new Date(v); // "YYYY-MM-DD" → UTC-Mitternacht
};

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

function courseData(f: FormData) {
  return {
    name: str(f, "name")!,
    ects: num(f, "ects"),
    color: str(f, "color") ?? "#3b82f6",
    examDate: date(f, "examDate"),
    examType: str(f, "examType"),
    matchText: str(f, "matchText"),
  };
}

export async function createCourse(semesterId: string, f: FormData) {
  const course = await db.course.create({ data: { ...courseData(f), semesterId } });
  await reassignImportedEvents();
  refresh();
  redirect(`/uni/${course.id}`);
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

export async function updateTopic(id: string, data: { mastery?: number; weight?: number; name?: string }) {
  const topic = await db.topic.update({ where: { id }, data });
  refresh(topic.courseId);
}

export async function deleteTopic(id: string) {
  const topic = await db.topic.delete({ where: { id } });
  refresh(topic.courseId);
}
