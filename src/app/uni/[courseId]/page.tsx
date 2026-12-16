import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { differenceInCalendarDays } from "date-fns";
import { db } from "@/lib/db";
import { COURSE_STATUS, courseProgress, examLabel, formatDate, formatGrade, MASTERY_LEVELS, studyMethod } from "@/lib/uni";
import { card, input, muted } from "@/lib/ui";
import ProgressBar from "@/components/ProgressBar";
import TopicRow from "@/components/TopicRow";
import CourseFields from "@/components/CourseFields";
import ConfirmButton from "@/components/ConfirmButton";
import { createTopic, deleteCourse, importTopics, updateCourse } from "../actions";

export const dynamic = "force-dynamic";

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const course = await db.course.findUnique({
    where: { id: courseId },
    include: {
      semester: true,
      topics: { orderBy: [{ mastery: "asc" }, { weight: "desc" }, { name: "asc" }] },
      _count: { select: { events: true } },
    },
  });
  if (!course) notFound();

  const progress = courseProgress(course.topics);
  // Nach einer nicht bestandenen oder schon vergangenen Prüfung zählt der Wiederholungstermin – falls es einen gibt
  const examPast = course.examDate ? differenceInCalendarDays(course.examDate, new Date()) < 0 : false;
  const nextExam = course.retakeDate && (course.status === "FAILED" || examPast) ? course.retakeDate : course.examDate;
  const daysLeft = nextExam ? differenceInCalendarDays(nextExam, new Date()) : null;
  const status = COURSE_STATUS[course.status] ?? COURSE_STATUS.OPEN;
  // Schwächste Themen mit hohem Gewicht zuerst: Lücke × Gewicht
  const focus = [...course.topics]
    .filter((t) => t.mastery < 5)
    .sort((a, b) => (5 - b.mastery) * b.weight - (5 - a.mastery) * a.weight)
    .slice(0, 3);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <Link href="/uni" className={`text-sm ${muted} hover:underline`}>← {course.semester.name}</Link>
        <h1 className="flex items-center gap-3 text-2xl font-semibold">
          <span className="size-4 rounded-full" style={{ background: course.color }} />
          {course.name}
        </h1>
        <p className={`text-sm ${muted}`}>
          {course.ects !== null && `${course.ects} ECTS · `}
          {examLabel(course.examType, course.examDate, course.examTime, course.examRoom)}
          {course.retakeDate &&
            ` · Wiederholung am ${formatDate(course.retakeDate)}${course.retakeTime ? `, ${course.retakeTime}` : ""}${course.retakeRoom ? ` · ${course.retakeRoom}` : ""}`}
          {` · ${course._count.events} Termine aus dem Kalender`}
        </p>
        <p className="flex items-center gap-2 text-sm">
          <span className={`rounded-full px-2 py-0.5 text-xs ${status.className}`}>{status.label}</span>
          {course.grade != null && <span>Note {formatGrade(course.grade)}</span>}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className={`${card} space-y-2 p-4`}>
          <p className={`text-sm ${muted}`}>Fortschritt</p>
          <ProgressBar value={progress} color={course.color} />
        </div>
        <div className={`${card} p-4`}>
          <p className={`text-sm ${muted}`}>{nextExam && nextExam === course.retakeDate ? "Bis zur Wiederholung" : "Bis zur Prüfung"}</p>
          <p className="text-2xl font-semibold tabular-nums">
            {course.status === "PASSED" || course.status === "CREDITED"
              ? "geschafft 🎉"
              : daysLeft === null
                ? "–"
                : daysLeft < 0
                  ? "vorbei"
                  : daysLeft === 0
                    ? "heute"
                    : `${daysLeft} Tage`}
          </p>
        </div>
        <div className={`${card} p-4`}>
          <p className={`text-sm ${muted}`}>Als Nächstes lernen</p>
          {focus.length === 0 ? (
            <p className="text-sm">{course.topics.length ? "Alles sitzt 🎉" : "Noch keine Themen"}</p>
          ) : (
            <ol className="list-decimal pl-4 text-sm">
              {focus.map((t) => (
                <li key={t.id}>
                  {t.name} <span className={muted}>({studyMethod(t.mastery).phase})</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Themen</h2>
          <p className={`text-sm ${muted}`}>
            Schätz dich pro Thema ein:{" "}
            {MASTERY_LEVELS.map((l) => `${l.value} = ${l.label}`).join(", ")}. Daraus ergibt sich, wie du das Thema
            am besten lernst.
          </p>
        </div>
        <ul className={`${card} divide-y divide-black/10 dark:divide-white/10`}>
          {course.topics.length === 0 && <li className={`p-4 text-sm ${muted}`}>Noch keine Themen eingetragen.</li>}
          {course.topics.map((t) => (
            <TopicRow key={t.id} topic={t} />
          ))}
        </ul>
        <form action={createTopic.bind(null, course.id)} className="flex flex-wrap gap-2">
          <input name="name" required placeholder="Neues Thema, z. B. Folgen und Reihen" className={`${input} min-w-0 flex-1`} />
          <select name="mastery" defaultValue="1" className={input} aria-label="Stand">
            {MASTERY_LEVELS.map((l) => (
              <option key={l.value} value={l.value}>{l.value} – {l.label}</option>
            ))}
          </select>
          <SubmitButton>Hinzufügen</SubmitButton>
        </form>
        <details className={`${card} p-4`} open={course.topics.length === 0}>
          <summary className="cursor-pointer text-sm font-medium">Mehrere Themen als Liste einfügen</summary>
          <form action={importTopics.bind(null, course.id)} className="mt-3 space-y-3">
            <label className="grid gap-1 text-sm">
              Ein Thema pro Zeile
              <textarea
                name="list"
                required
                rows={6}
                className={`${input} font-mono`}
                placeholder={"NMR-Spektroskopie; 2\nIR-Spektroskopie; 3\nMassenspektrometrie\n- Aufzählungen aus Obsidian gehen auch"}
              />
              <span className={`text-xs ${muted}`}>
                Optional nach einem „;“ den Stand (1–5) und danach das Gewicht (1–5), z. B. „Glykolyse; 3; 2“. Aufzählungszeichen
                werden entfernt, Themen, die es schon gibt, übersprungen.
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                Stand ohne Angabe
                <select name="mastery" defaultValue="1" className={input}>
                  {MASTERY_LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>{l.value} – {l.label}</option>
                  ))}
                </select>
              </label>
              <SubmitButton>Themen hinzufügen</SubmitButton>
            </div>
          </form>
        </details>
      </section>

      <details className={`${card} p-4`}>
        <summary className="cursor-pointer text-sm font-medium">Fach bearbeiten</summary>
        <form action={updateCourse.bind(null, course.id)} className="mt-4 space-y-4">
          <CourseFields course={course} />
          <div className="flex items-center gap-4">
            <SubmitButton>Speichern</SubmitButton>
            <ConfirmButton action={deleteCourse.bind(null, course.id)} question={`Fach „${course.name}“ mit allen Themen löschen?`}>
              Fach löschen
            </ConfirmButton>
          </div>
        </form>
      </details>
    </div>
  );
}
