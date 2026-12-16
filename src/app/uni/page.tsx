import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { db } from "@/lib/db";
import { COURSE_STATUS, courseProgress, ectsSummary, examLabel, formatDate, formatGrade, gradeAverage, isDone } from "@/lib/uni";
import { card, input, muted } from "@/lib/ui";
import ProgressBar from "@/components/ProgressBar";
import ConfirmButton from "@/components/ConfirmButton";
import CourseFields from "@/components/CourseFields";
import { createCourse, createSemester, deleteSemester, setCurrentSemester, updateStudySettings } from "./actions";

export const dynamic = "force-dynamic";

export default async function UniPage() {
  const semesters = await db.semester.findMany({
    orderBy: { startDate: "desc" },
    include: { courses: { include: { topics: true }, orderBy: { name: "asc" } } },
  });
  const settings = await db.studySettings.upsert({ where: { id: "default" }, create: { id: "default" }, update: {} });
  const allCourses = semesters.flatMap((s) => s.courses);
  const ects = ectsSummary(allCourses, settings.priorEcts);
  const average = gradeAverage(allCourses);
  const max = Math.max(settings.degreeEcts, ects.planned);
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  const milestones = [
    { label: "Bachelorarbeit", value: settings.thesisEcts },
    { label: "Master-Bewerbung", value: settings.masterEcts },
    { label: "Abschluss", value: settings.degreeEcts },
  ].filter((m) => m.value > 0);

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-semibold">Uni</h1>

      {(allCourses.length > 0 || settings.priorEcts > 0) && (
        <section className={`${card} space-y-4 p-4`} aria-labelledby="ects-heading">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 id="ects-heading" className="font-semibold">ECTS-Stand</h2>
            <p className="text-sm">
              <span className="font-semibold tabular-nums">{ects.earned}</span> erbracht ·{" "}
              <span className="tabular-nums">{ects.open}</span> offen ·{" "}
              <span className="tabular-nums">{ects.planned}</span> / {settings.degreeEcts} wenn alles klappt
              {average !== null && <span className={muted}> · Schnitt {formatGrade(average)} (nur in PUT eingetragene Noten)</span>}
            </p>
          </div>
          <div className="relative h-3 rounded-full bg-black/10 dark:bg-white/10" role="img" aria-label={`${ects.earned} von ${settings.degreeEcts} ECTS erbracht, ${ects.planned} geplant`}>
            <div className="absolute inset-y-0 left-0 rounded-full bg-blue-600/30 transition-[width] duration-500" style={{ width: pct(ects.planned) }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-blue-600 transition-[width] duration-500" style={{ width: pct(ects.earned) }} />
            {milestones.map((m) => (
              <div key={m.label} className="absolute -top-1 h-5 w-0.5 bg-current" style={{ left: `calc(${pct(m.value)} - 1px)` }} title={`${m.label} ab ${m.value} ECTS`} />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            {milestones.map((m) => {
              const missing = m.value - ects.earned;
              const reachable = ects.planned >= m.value;
              return (
                <li key={m.label}>
                  {missing <= 0 ? "✅" : reachable ? "⏳" : "⚠️"} {m.label} ab {m.value}:{" "}
                  <span className={muted}>
                    {missing <= 0 ? "erreicht" : `noch ${missing} ECTS${reachable ? "" : ` – mit allen geplanten Fächern fehlen ${m.value - ects.planned}`}`}
                  </span>
                </li>
              );
            })}
          </ul>
          <details>
            <summary className={`cursor-pointer text-xs ${muted}`}>Anpassen</summary>
            <form action={updateStudySettings} className="mt-3 grid gap-3 sm:grid-cols-5">
              <label className="grid gap-1 text-sm sm:col-span-2">
                ECTS außerhalb von PUT
                <input name="priorEcts" type="number" min={0} defaultValue={settings.priorEcts} className={input} />
                <span className={`text-xs ${muted}`}>Bestandene Fächer aus Semestern, die hier nicht eingetragen sind.</span>
              </label>
              <label className="grid gap-1 self-start text-sm">
                Bachelorarbeit ab
                <input name="thesisEcts" type="number" min={0} defaultValue={settings.thesisEcts} className={input} />
              </label>
              <label className="grid gap-1 self-start text-sm">
                Master ab
                <input name="masterEcts" type="number" min={0} defaultValue={settings.masterEcts} className={input} />
              </label>
              <label className="grid gap-1 self-start text-sm">
                Abschluss
                <input name="degreeEcts" type="number" min={1} defaultValue={settings.degreeEcts} className={input} />
              </label>
              <div className="sm:col-span-5">
                <SubmitButton>Speichern</SubmitButton>
              </div>
            </form>
          </details>
        </section>
      )}

      {semesters.length === 0 && (
        <p className={muted}>Leg zuerst ein Semester an, danach kannst du deine Fächer eintragen.</p>
      )}

      {semesters.map((s) => {
        const ects = s.courses.reduce((sum, c) => sum + (c.ects ?? 0), 0);
        const done = s.courses.filter((c) => isDone(c.status)).reduce((sum, c) => sum + (c.ects ?? 0), 0);
        return (
          <section key={s.id} className="space-y-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-xl font-semibold">{s.name}</h2>
              {s.isCurrent && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">aktuell</span>}
              <span className={`text-sm ${muted}`}>
                {formatDate(s.startDate)} – {formatDate(s.endDate)} · {s.courses.length} Fächer · {ects} ECTS{done > 0 && ` (${done} erbracht)`}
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
                      {c.ects !== null && <span className={`ml-auto shrink-0 text-xs ${muted}`}>{c.ects} ECTS</span>}
                    </div>
                    <ProgressBar value={courseProgress(c.topics)} color={c.color} />
                    <p className={`text-xs ${muted}`}>
                      {c.topics.length} Themen · {examLabel(c.examType, c.examDate, c.examTime, c.examRoom)}
                      {c.retakeDate && ` · Wdh. ${formatDate(c.retakeDate)}`}
                    </p>
                    {c.status !== "OPEN" && (
                      <p className="flex items-center gap-2 text-xs">
                        <span className={`rounded-full px-2 py-0.5 ${COURSE_STATUS[c.status]?.className}`}>{COURSE_STATUS[c.status]?.label}</span>
                        {c.grade != null && <span>Note {formatGrade(c.grade)}</span>}
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            <details className={`${card} p-4`}>
              <summary className="cursor-pointer text-sm font-medium">+ Fach hinzufügen</summary>
              <form action={createCourse.bind(null, s.id)} className="mt-4 space-y-4">
                <CourseFields />
                <SubmitButton>Fach anlegen</SubmitButton>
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
            <SubmitButton>Semester anlegen</SubmitButton>
          </div>
        </form>
      </details>
    </div>
  );
}
