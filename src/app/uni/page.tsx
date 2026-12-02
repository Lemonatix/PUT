import Link from "next/link";
import { db } from "@/lib/db";
import { courseProgress, EXAM_TYPES, formatDate } from "@/lib/uni";
import { button, card, input, muted } from "@/lib/ui";
import ProgressBar from "@/components/ProgressBar";
import ConfirmButton from "@/components/ConfirmButton";
import CourseFields from "@/components/CourseFields";
import { createCourse, createSemester, deleteSemester, setCurrentSemester } from "./actions";

export const dynamic = "force-dynamic";

export default async function UniPage() {
  const semesters = await db.semester.findMany({
    orderBy: { startDate: "desc" },
    include: { courses: { include: { topics: true }, orderBy: { name: "asc" } } },
  });

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-semibold">Uni</h1>

      {semesters.length === 0 && (
        <p className={muted}>Leg zuerst ein Semester an, danach kannst du deine Fächer eintragen.</p>
      )}

      {semesters.map((s) => {
        const ects = s.courses.reduce((sum, c) => sum + (c.ects ?? 0), 0);
        return (
          <section key={s.id} className="space-y-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-xl font-semibold">{s.name}</h2>
              {s.isCurrent && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">aktuell</span>}
              <span className={`text-sm ${muted}`}>
                {formatDate(s.startDate)} – {formatDate(s.endDate)} · {s.courses.length} Fächer · {ects} ECTS
              </span>
              <div className="ml-auto flex gap-3 text-sm">
                {!s.isCurrent && (
                  <form action={setCurrentSemester.bind(null, s.id)}>
                    <button className="hover:underline">Als aktuell markieren</button>
                  </form>
                )}
                <ConfirmButton action={deleteSemester.bind(null, s.id)} question={`„${s.name}“ mit allen Fächern löschen?`}>
                  Löschen
                </ConfirmButton>
              </div>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {s.courses.map((c) => (
                <li key={c.id}>
                  <Link href={`/uni/${c.id}`} className={`${card} block space-y-2 p-4 hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-md`}>
                    <div className="flex items-center gap-2">
                      <span className="size-3 shrink-0 rounded-full" style={{ background: c.color }} />
                      <span className="font-medium">{c.name}</span>
                      {c.ects !== null && <span className={`ml-auto text-xs ${muted}`}>{c.ects} ECTS</span>}
                    </div>
                    <ProgressBar value={courseProgress(c.topics)} color={c.color} />
                    <p className={`text-xs ${muted}`}>
                      {c.topics.length} Themen ·{" "}
                      {c.examDate ? `${EXAM_TYPES[c.examType ?? "written"] ?? "Prüfung"} am ${formatDate(c.examDate)}` : "kein Prüfungstermin"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>

            <details className={`${card} p-4`}>
              <summary className="cursor-pointer text-sm font-medium">+ Fach hinzufügen</summary>
              <form action={createCourse.bind(null, s.id)} className="mt-4 space-y-4">
                <CourseFields />
                <button className={button}>Fach anlegen</button>
              </form>
            </details>
          </section>
        );
      })}

      <details className={`${card} p-4`} open={semesters.length === 0}>
        <summary className="cursor-pointer text-sm font-medium">+ Semester hinzufügen</summary>
        <form action={createSemester} className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-sm sm:col-span-3">
            Name
            <input name="name" required placeholder="WiSe 2026/27" className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Beginn
            <input name="startDate" type="date" required className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Ende
            <input name="endDate" type="date" required className={input} />
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input name="isCurrent" type="checkbox" defaultChecked /> aktuelles Semester
          </label>
          <div className="sm:col-span-3">
            <button className={button}>Semester anlegen</button>
          </div>
        </form>
      </details>
    </div>
  );
}
