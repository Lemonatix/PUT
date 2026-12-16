import { parseHm, toInstant } from "./planner/time";
import { EXAM_MINUTES } from "./uni";

type ExamCourse = {
  id: string;
  name: string;
  examDate: Date | null;
  examTime: string | null;
  examRoom: string | null;
  retakeDate: Date | null;
  retakeTime: string | null;
  retakeRoom: string | null;
};

export type ExamSlot = {
  courseId: string;
  retake: boolean;
  title: string;
  date: string; // "YYYY-MM-DD"
  time: string | null; // "14:00" oder null = ganztägig
  room: string | null;
  /** nur mit Uhrzeit: echter Beginn und Ende */
  start: Date | null;
  end: Date | null;
};

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Hauptprüfung und Wiederholung eines Fachs als Termine. */
export function examSlots(c: ExamCourse): ExamSlot[] {
  const slots: ExamSlot[] = [];
  const add = (retake: boolean, date: Date | null, time: string | null, room: string | null) => {
    if (!date) return;
    const day = ymd(date);
    const start = time ? toInstant(day, parseHm(time)) : null;
    slots.push({
      courseId: c.id,
      retake,
      title: `${retake ? "Wiederholung" : "Prüfung"}: ${c.name}`,
      date: day,
      time,
      room,
      start,
      end: start ? new Date(start.getTime() + EXAM_MINUTES * 60_000) : null,
    });
  };
  add(false, c.examDate, c.examTime, c.examRoom);
  add(true, c.retakeDate, c.retakeTime, c.retakeRoom);
  return slots;
}
