"use client";

import { useState } from "react";
import { HOBBY_KINDS, isProject, levelLabel } from "@/lib/leisure";
import { input } from "@/lib/ui";

type Hobby = {
  name: string;
  kind: string;
  color: string;
  currentLevel: number;
  targetLevel: number;
  weeklyMinutes: number;
  sessionMinutes: number;
  milestone: string | null;
  lastWorkedAt: Date | null;
};

const levels = Array.from({ length: 10 }, (_, i) => i + 1);
const hint = "text-xs text-black/50 dark:text-white/50";

/** Formularfelder für ein Hobby – beim Anlegen und Bearbeiten. Je nach Art andere Felder. */
export default function HobbyFields({ hobby }: { hobby?: Hobby }) {
  const [kind, setKind] = useState(hobby?.kind ?? "PRACTICE");
  const project = isProject(kind);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">
        Name
        <input name="name" required defaultValue={hobby?.name} placeholder="Klavier, Fußball, lemOS, …" className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Art
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className={input}>
          {Object.entries(HOBBY_KINDS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <span className={hint}>{HOBBY_KINDS[kind]?.hint}</span>
      </label>

      {project ? (
        <>
          {/* Niveau bleibt erhalten, falls die Art später zurückgestellt wird */}
          <input type="hidden" name="currentLevel" value={hobby?.currentLevel ?? 1} />
          <input type="hidden" name="targetLevel" value={hobby?.targetLevel ?? 5} />
          <label className="grid gap-1 text-sm">
            Nächster Meilenstein
            <input name="milestone" defaultValue={hobby?.milestone ?? ""} placeholder="z. B. Bootloader läuft" className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Zuletzt dran gearbeitet
            <input
              name="lastWorkedAt"
              type="date"
              defaultValue={hobby?.lastWorkedAt ? hobby.lastWorkedAt.toISOString().slice(0, 10) : ""}
              className={input}
            />
          </label>
        </>
      ) : (
        <>
          <label className="grid gap-1 text-sm">
            Wie gut bist du jetzt?
            <select name="currentLevel" defaultValue={hobby?.currentLevel ?? 1} className={input}>
              {levels.map((l) => (
                <option key={l} value={l}>{l} – {levelLabel(l)}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Wie gut willst du werden?
            <select name="targetLevel" defaultValue={hobby?.targetLevel ?? 5} className={input}>
              {levels.map((l) => (
                <option key={l} value={l}>{l} – {levelLabel(l)}</option>
              ))}
            </select>
          </label>
        </>
      )}

      <label className="grid gap-1 text-sm">
        {project ? "Zeit pro Woche (min)" : "Übungszeit pro Woche (min)"}
        <input
          name="weeklyMinutes"
          type="number"
          min={0}
          step={15}
          defaultValue={hobby?.weeklyMinutes}
          placeholder={project ? "leer = nur wenn Zeit ist" : "leer = Empfehlung"}
          className={input}
        />
        {project && <span className={hint}>PUT plant diese Zeit in freie Lücken. 0 = gelegentlich, ohne feste Zeit.</span>}
      </label>
      <label className="grid gap-1 text-sm">
        {project ? "Länge einer Sitzung (min)" : "Länge einer Übungseinheit (min)"}
        <input name="sessionMinutes" type="number" min={5} step={5} defaultValue={hobby?.sessionMinutes ?? (project ? 90 : 30)} className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Farbe
        <input name="color" type="color" defaultValue={hobby?.color ?? "#16a34a"} className={`${input} h-9 w-full p-1`} />
      </label>
    </div>
  );
}
