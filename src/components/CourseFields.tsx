import { COURSE_STATUS, EXAM_TYPES, formatGrade, toDateInput } from "@/lib/uni";
import { input, muted } from "@/lib/ui";

type Course = {
  name: string;
  ects: number | null;
  color: string;
  examDate: Date | null;
  examTime: string | null;
  examRoom: string | null;
  examType: string | null;
  retakeDate: Date | null;
  retakeTime: string | null;
  retakeRoom: string | null;
  status: string;
  grade: number | null;
  matchText: string | null;
};

/** Formularfelder für ein Fach – genutzt beim Anlegen und Bearbeiten. */
export default function CourseFields({ course }: { course?: Course }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm sm:col-span-2">
        Name
        <input name="name" required defaultValue={course?.name} placeholder="Analysis 1" className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        ECTS
        <input name="ects" type="number" min={0} max={30} defaultValue={course?.ects ?? ""} className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Farbe
        <input name="color" type="color" defaultValue={course?.color ?? "#2563eb"} className={`${input} h-9 w-full p-1`} />
      </label>

      <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-[1fr_1fr_8rem_1fr]">
        <legend className="mb-1 text-sm font-medium">Prüfung</legend>
        <label className="grid gap-1 text-sm">
          Art
          <select name="examType" defaultValue={course?.examType ?? "written"} className={input}>
            {Object.entries(EXAM_TYPES).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Datum
          <input name="examDate" type="date" defaultValue={toDateInput(course?.examDate)} className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          Uhrzeit
          <input name="examTime" type="time" defaultValue={course?.examTime ?? ""} className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          Raum
          <input name="examRoom" defaultValue={course?.examRoom ?? ""} placeholder="MI HS1" className={input} />
        </label>
      </fieldset>

      <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-[1fr_8rem_1fr]">
        <legend className="mb-1 text-sm font-medium">Wiederholungstermin <span className={`font-normal ${muted}`}>(optional)</span></legend>
        <label className="grid gap-1 text-sm">
          Datum
          <input name="retakeDate" type="date" defaultValue={toDateInput(course?.retakeDate)} className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          Uhrzeit
          <input name="retakeTime" type="time" defaultValue={course?.retakeTime ?? ""} className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          Raum
          <input name="retakeRoom" defaultValue={course?.retakeRoom ?? ""} placeholder="MW 1801" className={input} />
        </label>
      </fieldset>

      <label className="grid gap-1 text-sm">
        Status
        <select name="status" defaultValue={course?.status ?? "OPEN"} className={input}>
          {Object.entries(COURSE_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Note <span className={`text-xs ${muted}`}>(optional, z. B. 2,3)</span>
        <input name="grade" inputMode="decimal" pattern="[1-5]([,.][0-9])?" defaultValue={formatGrade(course?.grade)} className={input} />
      </label>

      <label className="grid gap-1 text-sm sm:col-span-2">
        Erkennung im TUMonline-Kalender
        <input name="matchText" defaultValue={course?.matchText ?? ""} placeholder="z. B. MA0001 oder „Analysis 1“" className={input} />
        <span className="text-xs text-black/50 dark:text-white/50">
          Termine, deren Titel diesen Text enthalten, werden diesem Fach zugeordnet und in seiner Farbe angezeigt.
        </span>
      </label>
    </div>
  );
}
