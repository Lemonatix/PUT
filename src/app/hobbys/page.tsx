import SubmitButton from "@/components/SubmitButton";
import { db } from "@/lib/db";
import {
  formatMinutes,
  HOBBY_KINDS,
  isProject,
  levelLabel,
  sinceLabel,
  scheduleMinutes,
  suggestedWeeklyMinutes,
  WEEKDAYS,
} from "@/lib/leisure";
import { card, input, muted } from "@/lib/ui";
import ConfirmButton from "@/components/ConfirmButton";
import HobbyFields from "@/components/HobbyFields";
import { addSchedule, createHobby, deleteHobby, deleteSchedule, markWorkedToday, updateHobby } from "./actions";

export const dynamic = "force-dynamic";

export default async function HobbysPage() {
  const hobbies = await db.hobby.findMany({
    orderBy: { createdAt: "asc" },
    include: { schedules: { orderBy: [{ weekday: "asc" }, { startTime: "asc" }] } },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Hobbys</h1>
        <p className={`text-sm ${muted}`}>
          Gib an, wie gut du bist und wie gut du werden willst – daraus ergibt sich eine Empfehlung für die Übungszeit.
          Feste Trainings erscheinen automatisch im Kalender. Eigene Projekte haben statt eines Niveaus einen nächsten Meilenstein.
        </p>
      </div>

      {hobbies.length === 0 && <p className={muted}>Noch keine Hobbys eingetragen.</p>}

      <ul className="grid gap-4 lg:grid-cols-2">
        {hobbies.map((h) => {
          const fixed = h.schedules.reduce((s, x) => s + scheduleMinutes(x), 0);
          const suggestion = suggestedWeeklyMinutes(h.currentLevel, h.targetLevel, fixed);
          const sessions = h.sessionMinutes > 0 ? Math.ceil(h.weeklyMinutes / h.sessionMinutes) : 0;
          const project = isProject(h.kind);
          const since = sinceLabel(h.lastWorkedAt);
          return (
            <li key={h.id} className={`${card} space-y-4 p-4`}>
              <div className="flex items-center gap-2">
                <span className="size-3 rounded-full" style={{ background: h.color }} />
                <h2 className="font-semibold">{h.name}</h2>
                <span className={`ml-auto text-xs ${muted}`}>{HOBBY_KINDS[h.kind]?.label}</span>
              </div>

              {project ? (
                <div className="space-y-2 text-sm">
                  <p>
                    <span className={`text-xs ${muted}`}>Nächster Meilenstein</span>
                    <span className="block">{h.milestone ?? <span className={muted}>– noch keiner (unter „Bearbeiten“ eintragen)</span>}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <p>
                      <span className={`text-xs ${muted}`}>Zuletzt dran gearbeitet</span>
                      <span className="block">{since ?? "–"}</span>
                    </p>
                    {since !== "heute" && (
                      <form action={markWorkedToday.bind(null, h.id)} className="ml-auto">
                        <button className="rounded border border-black/20 px-3 py-1.5 text-sm active:scale-95 dark:border-white/20">
                          ✓ Heute dran gearbeitet
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              ) : (
              <div className="space-y-1">
                <div className="relative h-2 rounded-full bg-black/10 dark:bg-white/10">
                  <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${h.currentLevel * 10}%`, background: h.color }} />
                  <div className="absolute -top-1 h-4 w-0.5 bg-current" style={{ left: `calc(${h.targetLevel * 10}% - 1px)` }} title="Ziel" />
                </div>
                <p className={`text-xs ${muted}`}>
                  Jetzt {h.currentLevel}/10 ({levelLabel(h.currentLevel)}) → Ziel {h.targetLevel}/10 ({levelLabel(h.targetLevel)})
                </p>
              </div>
              )}

              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className={`text-xs ${muted}`}>Feste Termine</dt>
                  <dd>{fixed ? `${formatMinutes(fixed)} / Woche` : "–"}</dd>
                </div>
                <div>
                  <dt className={`text-xs ${muted}`}>{project ? "Eingeplante Zeit" : "Übungszeit"}</dt>
                  <dd>
                    {h.weeklyMinutes ? `${formatMinutes(h.weeklyMinutes)} / Woche` : project ? "gelegentlich" : "–"}
                    {sessions > 0 && <span className={muted}> · {sessions} × {h.sessionMinutes} min</span>}
                  </dd>
                  {!project && suggestion !== h.weeklyMinutes && (
                    <dd className={`text-xs ${muted}`}>Empfehlung: {formatMinutes(suggestion)}</dd>
                  )}
                </div>
              </dl>

              <div className="space-y-2">
                <p className="text-sm font-medium">Feste Termine</p>
                {h.schedules.length > 0 && (
                  <ul className="space-y-1 text-sm">
                    {h.schedules.map((s) => (
                      <li key={s.id} className="flex items-center gap-2">
                        <span className="w-24">{WEEKDAYS[s.weekday - 1]}</span>
                        <span className="tabular-nums">{s.startTime}–{s.endTime}</span>
                        {s.location && <span className={muted}>· {s.location}</span>}
                        <form action={deleteSchedule.bind(null, s.id)} className="ml-auto">
                          <button className="text-red-600" aria-label="Termin entfernen">✕</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
                <form action={addSchedule.bind(null, h.id)} className="flex flex-wrap gap-2">
                  <select name="weekday" className={input} aria-label="Wochentag">
                    {WEEKDAYS.map((d, i) => (
                      <option key={d} value={i + 1}>{d}</option>
                    ))}
                  </select>
                  <input name="startTime" type="time" required defaultValue="18:00" className={input} aria-label="Beginn" />
                  <input name="endTime" type="time" required defaultValue="19:30" className={input} aria-label="Ende" />
                  <input name="location" placeholder="Ort (optional)" className={`${input} min-w-32 flex-1`} />
                  <button className="rounded border border-black/20 px-3 py-1.5 text-sm dark:border-white/20">+ Termin</button>
                </form>
              </div>

              <details>
                <summary className="cursor-pointer text-sm">Bearbeiten</summary>
                <form action={updateHobby.bind(null, h.id)} className="mt-3 space-y-3">
                  <HobbyFields hobby={h} />
                  <div className="flex items-center gap-4">
                    <SubmitButton>Speichern</SubmitButton>
                    <ConfirmButton action={deleteHobby.bind(null, h.id)} question={`Hobby „${h.name}“ löschen?`}>
                      Löschen
                    </ConfirmButton>
                  </div>
                </form>
              </details>
            </li>
          );
        })}
      </ul>

      <details className={`${card} p-4`} open={hobbies.length === 0}>
        <summary className="cursor-pointer text-sm font-medium">+ Hobby hinzufügen</summary>
        <form action={createHobby} className="mt-4 space-y-4">
          <HobbyFields />
          <SubmitButton>Hobby anlegen</SubmitButton>
        </form>
      </details>
    </div>
  );
}
