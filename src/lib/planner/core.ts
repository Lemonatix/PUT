// Kern der automatischen Planung – reine Funktion ohne Datenbank, damit sie leicht testbar ist.
// Alle Uhrzeiten sind Minuten seit Mitternacht (Ortszeit), Tage sind "YYYY-MM-DD".

import { studyMethod } from "../uni";

export type Interval = [number, number];

export type PlanDay = { date: string; weekday: number; busy: Interval[]; earliest?: number };

export type PlanTopic = { id: string; name: string; mastery: number; weight: number };
export type PlanCourse = {
  id: string;
  name: string;
  ects: number | null;
  deadline: string | null; // Prüfungstag (an dem Tag wird nicht mehr gelernt) oder Semesterende
  hasExam: boolean;
  topics: PlanTopic[];
};
export type PlanHobby = { id: string; name: string; weeklyMinutes: number; sessionMinutes: number; kind?: string; milestone?: string | null };

export type PlanSettings = {
  dayStart: number;
  dayEnd: number;
  maxStudyMinutes: number;
  studyBlockMinutes: number;
  breakMinutes: number;
  bufferMinutes: number;
  hoursPerLevel: number;
  studyFreeWeekdays: number[];
};

export type PlannedBlock = {
  date: string;
  start: number;
  end: number;
  kind: "STUDY" | "HOBBY";
  title: string;
  description: string;
  courseId?: string;
  topicId?: string;
  hobbyId?: string;
};

export type CourseSummary = {
  courseId: string;
  name: string;
  deadline: string | null;
  hasExam: boolean;
  totalMinutes: number; // geschätzter Lernaufwand insgesamt
  plannedMinutes: number; // davon im Planungszeitraum eingeplant
  perStudyDay: number; // nötige Minuten pro Lerntag bis zur Prüfung
  warning?: string;
};

export type HobbySummary = { hobbyId: string; name: string; weeklyMinutes: number; plannedMinutes: number; days: number };

const MIN_BLOCK = 30;
// Prüfungen innerhalb so vieler Tage haben beim Lernen Vorrang
const URGENT_DAYS = 14;
const roundUp15 = (m: number) => Math.ceil(m / 15) * 15;

// ---------- freie Zeit verwalten ----------

/** Freie Intervalle eines Tages: Tagesrahmen minus belegte Zeiten (inkl. Puffer). */
export function freeSlots(day: PlanDay, s: PlanSettings): Interval[] {
  const start = Math.max(s.dayStart, day.earliest ?? 0);
  let free: Interval[] = start < s.dayEnd ? [[start, s.dayEnd]] : [];
  for (const [b0, b1] of day.busy) free = subtract(free, [b0 - s.bufferMinutes, b1 + s.bufferMinutes]);
  return free;
}

function subtract(free: Interval[], [b0, b1]: Interval): Interval[] {
  return free.flatMap(([f0, f1]): Interval[] => {
    if (b1 <= f0 || b0 >= f1) return [[f0, f1]];
    const out: Interval[] = [];
    if (b0 > f0) out.push([f0, b0]);
    if (b1 < f1) out.push([b1, f1]);
    return out;
  });
}

/** Sucht ein freies Fenster für `want` Minuten (mind. MIN_BLOCK). Liefert evtl. ein kürzeres Fenster. */
function findSlot(free: Interval[], want: number, fromEnd = false): Interval | null {
  const list = fromEnd ? [...free].reverse() : free;
  // Erst ein Fenster suchen, in das der ganze Block passt …
  for (const [a, b] of list) if (b - a >= want) return fromEnd ? [b - want, b] : [a, a + want];
  // … sonst das größte Fenster, das wenigstens MIN_BLOCK lang ist.
  const best = [...free].sort((x, y) => y[1] - y[0] - (x[1] - x[0]))[0];
  if (best && best[1] - best[0] >= MIN_BLOCK) return best;
  return null;
}

// ---------- Planung ----------

export function plan(input: {
  days: PlanDay[];
  courses: PlanCourse[];
  hobbies: PlanHobby[];
  settings: PlanSettings;
}) {
  const { days, courses, hobbies, settings: s } = input;
  const blocks: PlannedBlock[] = [];
  const isStudyDay = (weekday: number) => !s.studyFreeWeekdays.includes(weekday);

  // Restaufwand je Thema: Lücke bis "sitzt perfekt" × Gewicht × Stunden pro Stufe
  const topicLeft = new Map<string, number>();
  const courseTotal = new Map<string, number>();
  for (const c of courses) {
    let total = 0;
    for (const t of c.topics) {
      const m = Math.round((5 - t.mastery) * t.weight * s.hoursPerLevel * 60);
      topicLeft.set(t.id, m);
      total += m;
    }
    courseTotal.set(c.id, total);
  }
  const courseLeft = (c: PlanCourse) => c.topics.reduce((sum, t) => sum + (topicLeft.get(t.id) ?? 0), 0);

  // Lerntage von `from` (inkl.) bis `deadline` (exkl.) – auch über den Planungszeitraum hinaus
  const studyDaysUntil = (from: string, deadline: string) => {
    let n = 0;
    for (let t = Date.parse(from); t < Date.parse(deadline); t += 86_400_000) {
      if (isStudyDay(new Date(t).getUTCDay() || 7)) n++;
    }
    return n;
  };
  const studyDaysPerWeek = 7 - s.studyFreeWeekdays.length || 1;

  const hobbyCredit = new Map(hobbies.map((h) => [h.id, 0]));
  const courseCredit = new Map<string, number>();
  const firstDay = days[0]?.date;
  const perStudyDayAtStart = new Map<string, number>();

  for (const day of days) {
    const free = freeSlots(day, s);
    const take = ([a, b]: Interval) => {
      const next = subtract(free, [a, b + s.breakMinutes]);
      free.splice(0, free.length, ...next);
    };

    // ----- Lernen -----
    if (isStudyDay(day.weekday)) {
      type Need = { course: PlanCourse; quota: number; deadline: string };
      const needs: Need[] = [];
      for (const c of courses) {
        // Tagesbedarf sammelt sich als Guthaben an; erst ab MIN_BLOCK wird ein Block eingeplant.
        // So bekommt ein Fach mit 5 min/Tag Bedarf nicht täglich einen 30-min-Block.
        let daily: number;
        let left = Infinity;
        if (c.topics.length > 0) {
          left = courseLeft(c);
          if (!c.deadline || c.deadline <= day.date || left <= 0) continue;
          const daysLeft = Math.max(1, studyDaysUntil(day.date, c.deadline));
          daily = left / daysLeft;
          if (day.date === firstDay) perStudyDayAtStart.set(c.id, Math.round(daily));
        } else {
          if (c.deadline !== null && c.deadline <= day.date) continue;
          // Ohne Themen: regelmäßige Nachbereitung, ca. 20 min pro ECTS und Woche
          daily = ((c.ects ?? 3) * 20) / studyDaysPerWeek;
        }
        const credit = Math.min(s.maxStudyMinutes * 2, (courseCredit.get(c.id) ?? 0) + daily);
        courseCredit.set(c.id, credit);
        const quota = Math.min(left, credit);
        if (quota >= MIN_BLOCK || (left < MIN_BLOCK && quota >= left)) {
          needs.push({ course: c, quota, deadline: c.topics.length ? c.deadline! : "9999" });
        }
      }
      // Erst die Fächer mit Prüfung in den nächsten zwei Wochen, dann der Rest.
      // Innerhalb einer Gruppe werden Blöcke reihum vergeben, damit sich Fächer abwechseln.
      needs.sort((a, b) => a.deadline.localeCompare(b.deadline));
      const soon = new Date(Date.parse(day.date) + URGENT_DAYS * 86_400_000).toISOString().slice(0, 10);
      const groups = [needs.filter((n) => n.deadline <= soon), needs.filter((n) => n.deadline > soon)];
      let capacity = s.maxStudyMinutes;
      for (const group of groups) {
        let progress = true;
        while (progress && capacity >= MIN_BLOCK) {
          progress = false;
          for (const n of group) {
            if (n.quota < 15 || capacity < MIN_BLOCK) continue;
            const c = n.course;
            const topic = [...c.topics]
              .filter((t) => (topicLeft.get(t.id) ?? 0) > 0)
              .sort((a, b) => topicLeft.get(b.id)! - topicLeft.get(a.id)! || a.name.localeCompare(b.name))[0];
            const want = Math.max(
              MIN_BLOCK,
              Math.min(s.studyBlockMinutes, roundUp15(n.quota), capacity, topic ? roundUp15(topicLeft.get(topic.id)!) : Infinity),
            );
            const slot = findSlot(free, want);
            if (!slot) continue;
            const [a, b] = slot[1] - slot[0] > want ? [slot[0], slot[0] + want] : slot;
            const len = b - a;
            take([a, b]);
            capacity -= len;
            n.quota -= len;
            courseCredit.set(c.id, Math.max(0, (courseCredit.get(c.id) ?? 0) - len));
            progress = true;
            if (topic) {
              topicLeft.set(topic.id, Math.max(0, topicLeft.get(topic.id)! - len));
              const m = studyMethod(topic.mastery);
              blocks.push({
                date: day.date, start: a, end: b, kind: "STUDY", courseId: c.id, topicId: topic.id,
                title: `${c.name}: ${topic.name}`,
                description: `${m.phase} – ${m.how}`,
              });
            } else {
              blocks.push({
                date: day.date, start: a, end: b, kind: "STUDY", courseId: c.id,
                title: `${c.name}: Nachbereitung`,
                description: "Vorlesung nacharbeiten, Übungsblatt bearbeiten.",
              });
            }
          }
        }
      }
    }

    // ----- Hobbys üben (abends, also vom Tagesende her) -----
    for (const h of hobbies) {
      if (h.weeklyMinutes <= 0 || h.sessionMinutes <= 0) continue;
      const credit = Math.min(h.sessionMinutes * 2, hobbyCredit.get(h.id)! + h.weeklyMinutes / 7);
      hobbyCredit.set(h.id, credit);
      if (credit + 0.01 < h.sessionMinutes) continue;
      const slot = findSlot(free, h.sessionMinutes, true);
      if (!slot || slot[1] - slot[0] < Math.min(h.sessionMinutes, MIN_BLOCK)) continue;
      const [a, b] = slot[1] - slot[0] > h.sessionMinutes ? [slot[1] - h.sessionMinutes, slot[1]] : slot;
      take([a, b]);
      hobbyCredit.set(h.id, credit - (b - a));
      const project = h.kind === "PROJECT";
      blocks.push({
        date: day.date, start: a, end: b, kind: "HOBBY", hobbyId: h.id,
        title: project ? `${h.name}: weiterarbeiten` : `${h.name} üben`,
        description: project && h.milestone ? `Nächster Meilenstein: ${h.milestone}` : "",
      });
    }
  }

  // ----- Zusammenfassung -----
  const lastDay = days.at(-1)?.date ?? "";
  const courseSummary: CourseSummary[] = courses.map((c) => {
    const planned = blocks.filter((b) => b.courseId === c.id).reduce((s, b) => s + b.end - b.start, 0);
    const total = courseTotal.get(c.id) ?? 0;
    const perStudyDay = perStudyDayAtStart.get(c.id) ?? 0;
    let warning: string | undefined;
    if (c.topics.length > 0 && c.deadline && c.deadline <= lastDay && courseLeft(c) > 0) {
      warning = `Bis zur Prüfung passen ${fmtH(courseLeft(c))} nicht mehr in den Plan.`;
    } else if (perStudyDay > s.maxStudyMinutes) {
      warning = `Bräuchte ${fmtH(perStudyDay)} pro Lerntag – mehr als dein Tageslimit.`;
    }
    return { courseId: c.id, name: c.name, deadline: c.deadline, hasExam: c.hasExam, totalMinutes: total, plannedMinutes: planned, perStudyDay, warning };
  });
  const hobbySummary: HobbySummary[] = hobbies.filter((h) => h.weeklyMinutes > 0).map((h) => ({
    hobbyId: h.id,
    name: h.name,
    weeklyMinutes: h.weeklyMinutes,
    plannedMinutes: blocks.filter((b) => b.hobbyId === h.id).reduce((s, b) => s + b.end - b.start, 0),
    days: days.length,
  }));

  return { blocks, courseSummary, hobbySummary };
}

const fmtH = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
};
