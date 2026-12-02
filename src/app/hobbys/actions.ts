"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { num, str } from "@/lib/form";
import { scheduleMinutes, suggestedWeeklyMinutes } from "@/lib/leisure";


function refresh() {
  revalidatePath("/hobbys");
  revalidatePath("/");
}

async function hobbyData(f: FormData, hobbyId?: string) {
  const currentLevel = num(f, "currentLevel") ?? 1;
  const targetLevel = num(f, "targetLevel") ?? 5;
  let weeklyMinutes = num(f, "weeklyMinutes");
  // Leer gelassen → Empfehlung übernehmen (feste Termine werden angerechnet)
  if (weeklyMinutes === null) {
    const schedules = hobbyId ? await db.hobbySchedule.findMany({ where: { hobbyId } }) : [];
    weeklyMinutes = suggestedWeeklyMinutes(
      currentLevel,
      targetLevel,
      schedules.reduce((s, x) => s + scheduleMinutes(x), 0),
    );
  }
  return {
    name: str(f, "name")!,
    kind: str(f, "kind") ?? "PRACTICE",
    color: str(f, "color") ?? "#16a34a",
    currentLevel,
    targetLevel,
    weeklyMinutes,
    sessionMinutes: num(f, "sessionMinutes") ?? 30,
  };
}

export async function createHobby(f: FormData) {
  await db.hobby.create({ data: await hobbyData(f) });
  refresh();
}

export async function updateHobby(id: string, f: FormData) {
  await db.hobby.update({ where: { id }, data: await hobbyData(f, id) });
  refresh();
}

export async function deleteHobby(id: string) {
  await db.hobby.delete({ where: { id } });
  refresh();
}

export async function addSchedule(hobbyId: string, f: FormData) {
  await db.hobbySchedule.create({
    data: {
      hobbyId,
      weekday: num(f, "weekday") ?? 1,
      startTime: str(f, "startTime")!,
      endTime: str(f, "endTime")!,
      location: str(f, "location"),
    },
  });
  refresh();
}

export async function deleteSchedule(id: string) {
  await db.hobbySchedule.delete({ where: { id } });
  refresh();
}
