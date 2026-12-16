import SubmitButton from "@/components/SubmitButton";
import { getSettings } from "@/lib/planner/run";
import { WEEKDAYS } from "@/lib/leisure";
import { card, input, muted } from "@/lib/ui";
import PlanButton from "@/components/PlanButton";
import { saveSettings } from "./actions";

export const dynamic = "force-dynamic";

export default async function PlanungPage() {
  const s = await getSettings();
  const free = s.studyFreeWeekdays.split(",");

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Automatische Planung</h1>
        <p className={`max-w-3xl text-sm ${muted}`}>
          PUT verteilt Lernblöcke und Übungszeit auf die freien Lücken in deinem Kalender – um Vorlesungen, Trainings
          und Termine herum. Der Lernaufwand pro Fach ergibt sich aus deinen Themen: Je schlechter du ein Thema
          einschätzt und je wichtiger es ist, desto mehr Zeit. Fächer mit naher Prüfung haben Vorrang, und jeder Block
          bekommt das Thema und die passende Lernmethode. Nach Änderungen einfach neu planen.
        </p>
      </div>

      <PlanButton />

      <details className={`${card} p-4`}>
        <summary className="cursor-pointer text-sm font-medium">Einstellungen</summary>
        <form action={saveSettings} className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-sm">
            Tag beginnt frühestens
            <input name="dayStart" type="time" defaultValue={s.dayStart} className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Tag endet spätestens
            <input name="dayEnd" type="time" defaultValue={s.dayEnd} className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Lernzeit pro Tag höchstens (min)
            <input name="maxStudyMinutes" type="number" min={30} step={15} defaultValue={s.maxStudyMinutes} className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Länge eines Lernblocks (min)
            <input name="studyBlockMinutes" type="number" min={30} step={15} defaultValue={s.studyBlockMinutes} className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Pause nach einem Block (min)
            <input name="breakMinutes" type="number" min={0} step={5} defaultValue={s.breakMinutes} className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Puffer um Termine (min)
            <input name="bufferMinutes" type="number" min={0} step={5} defaultValue={s.bufferMinutes} className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Lernstunden pro Stufe
            <input name="hoursPerLevel" type="number" min={0.5} step={0.5} defaultValue={s.hoursPerLevel} className={input} />
            <span className={`text-xs ${muted}`}>Thema mit Stand 1 und Gewicht 1 = 4 Stufen × diesen Wert</span>
          </label>
          <label className="grid gap-1 text-sm">
            So viele Tage im Voraus planen
            <input name="horizonDays" type="number" min={1} max={60} defaultValue={s.horizonDays} className={input} />
          </label>
          <fieldset className="grid gap-1 text-sm">
            <legend>Lernfreie Tage</legend>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {WEEKDAYS.map((d, i) => (
                <label key={d} className="flex items-center gap-1">
                  <input type="checkbox" name="studyFreeWeekdays" value={i + 1} defaultChecked={free.includes(String(i + 1))} />
                  {d.slice(0, 2)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="sm:col-span-3">
            <SubmitButton>Einstellungen speichern</SubmitButton>
          </div>
        </form>
      </details>
    </div>
  );
}
