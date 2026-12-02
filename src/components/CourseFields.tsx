import { EXAM_TYPES, toDateInput } from "@/lib/uni";
import { input } from "@/lib/ui";

type Course = {
  name: string;
  ects: number | null;
  color: string;
  examDate: Date | null;
  examType: string | null;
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
        <input name="color" type="color" defaultValue={course?.color ?? "#3b82f6"} className={`${input} h-9 w-full p-1`} />
      </label>
      <label className="grid gap-1 text-sm">
        Prüfungsdatum
        <input name="examDate" type="date" defaultValue={toDateInput(course?.examDate)} className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Prüfungsart
        <select name="examType" defaultValue={course?.examType ?? "written"} className={input}>
          {Object.entries(EXAM_TYPES).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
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
