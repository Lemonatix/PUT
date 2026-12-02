"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { clearPlan, planNow, type PlanResult } from "@/app/planung/actions";
import { formatMinutes, formatYmd } from "@/lib/leisure";
import { button, card, muted } from "@/lib/ui";

export default function PlanButton() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<PlanResult | null>(null);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          className={button}
          disabled={pending}
          onClick={() =>
            start(async () => {
              setCleared(false);
              setResult(await planNow());
            })
          }
        >
          {pending ? "Plane…" : "Jetzt planen"}
        </button>
        <button
          className="text-sm text-red-600 hover:underline disabled:opacity-50"
          disabled={pending}
          onClick={() =>
            confirm("Alle zukünftigen automatisch geplanten Blöcke entfernen?") &&
            start(async () => {
              await clearPlan();
              setResult(null);
              setCleared(true);
            })
          }
        >
          Planung entfernen
        </button>
        {cleared && <span className={`text-sm ${muted}`}>Geplante Blöcke entfernt.</span>}
      </div>

      {result && (
        <div className={`${card} space-y-4 p-4`}>
          <p className="text-sm">
            Geplant vom {formatYmd(result.from)} bis {formatYmd(result.to)}: {result.studyBlocks} Lernblöcke und{" "}
            {result.hobbyBlocks} Übungseinheiten. <Link href="/" className="text-blue-600 hover:underline">Im Kalender ansehen →</Link>
          </p>

          {result.courseSummary.length > 0 && (
            <table className="w-full text-left text-sm">
              <thead className={muted}>
                <tr>
                  <th className="py-1 font-normal">Fach</th>
                  <th className="py-1 font-normal">Aufwand gesamt</th>
                  <th className="py-1 font-normal">Pro Lerntag</th>
                  <th className="py-1 font-normal">Jetzt eingeplant</th>
                </tr>
              </thead>
              <tbody>
                {result.courseSummary.map((c) => (
                  <tr key={c.courseId} className="border-t border-black/10 align-top dark:border-white/10">
                    <td className="py-1.5">
                      {c.name}
                      <div className={`text-xs ${muted}`}>
                        {c.hasExam && c.deadline ? `Prüfung ${formatYmd(c.deadline)}` : "keine Prüfung eingetragen"}
                      </div>
                      {c.warning && <div className="text-xs text-orange-600">⚠ {c.warning}</div>}
                    </td>
                    <td className="py-1.5">{c.totalMinutes ? formatMinutes(c.totalMinutes) : "– (keine Themen)"}</td>
                    <td className="py-1.5">{c.perStudyDay ? formatMinutes(c.perStudyDay) : "–"}</td>
                    <td className="py-1.5">{formatMinutes(c.plannedMinutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {result.hobbySummary.length > 0 && (
            <ul className="text-sm">
              {result.hobbySummary.map((h) => (
                <li key={h.hobbyId}>
                  {h.name}: {formatMinutes(h.plannedMinutes)} Übung in {h.days} Tagen
                  <span className={muted}> (Ziel {formatMinutes(Math.round((h.weeklyMinutes * h.days) / 7))})</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
