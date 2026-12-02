"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { num, str } from "@/lib/form";
import { runPlanner } from "@/lib/planner/run";
import type { CourseSummary, HobbySummary } from "@/lib/planner/core";

export type PlanResult = {
  from: string;
  to: string;
  studyBlocks: number;
  hobbyBlocks: number;
  courseSummary: CourseSummary[];
  hobbySummary: HobbySummary[];
};

export async function planNow(): Promise<PlanResult> {
  const r = await runPlanner();
  revalidatePath("/");
  return {
    from: r.from,
    to: r.to,
    studyBlocks: r.blocks.filter((b) => b.kind === "STUDY").length,
    hobbyBlocks: r.blocks.filter((b) => b.kind === "HOBBY").length,
    courseSummary: r.courseSummary,
    hobbySummary: r.hobbySummary,
  };
}

export async function saveSettings(f: FormData) {
  const free = f.getAll("studyFreeWeekdays").map(String).join(",");
  await db.plannerSettings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {
      dayStart: str(f, "dayStart") ?? "08:00",
      dayEnd: str(f, "dayEnd") ?? "22:00",
      maxStudyMinutes: num(f, "maxStudyMinutes") ?? 240,
      studyBlockMinutes: num(f, "studyBlockMinutes") ?? 90,
      breakMinutes: num(f, "breakMinutes") ?? 15,
      bufferMinutes: num(f, "bufferMinutes") ?? 15,
      hoursPerLevel: num(f, "hoursPerLevel") ?? 2,
      studyFreeWeekdays: free,
      horizonDays: num(f, "horizonDays") ?? 14,
    },
  });
  revalidatePath("/planung");
}

export async function clearPlan() {
  await db.event.deleteMany({ where: { planned: true, start: { gte: new Date() } } });
  revalidatePath("/");
}
