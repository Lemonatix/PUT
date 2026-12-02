"use client";

import { useEffect, useState } from "react";
import { card, muted } from "@/lib/ui";

type Hidden = { series: { id: string; title: string; source: string; events: number }[]; singles: number };

/** Liste der ausgeblendeten Terminreihen mit Möglichkeit, sie wieder einzublenden. */
export default function HiddenEvents() {
  const [data, setData] = useState<Hidden | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const load = () =>
    fetch("/api/hidden")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Hidden) => {
        setData(d);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  useEffect(() => {
    load();
  }, []);

  async function show(key: string, url: string) {
    setBusy(key);
    await fetch(url, { method: "DELETE" });
    await load();
    setBusy(null);
  }

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">Ausgeblendete Termine</h2>
        <p className={`text-sm ${muted}`}>
          Im Kalender auf einen importierten Termin klicken, um ihn oder die ganze Reihe (z. B. eine Übung, zu der du
          nicht gehst) auszublenden. Ausgeblendete Zeit gilt bei der Planung als frei.
        </p>
      </div>
      <ul className={`${card} divide-y divide-black/10 text-sm dark:divide-white/10`}>
        {!data && <li className={`p-4 ${muted}`}>{failed ? "Konnte nicht geladen werden." : "Lade…"}</li>}
        {data && data.series.length === 0 && data.singles === 0 && <li className={`p-4 ${muted}`}>Nichts ausgeblendet.</li>}
        {data?.series.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-48 flex-1">
              <p className="font-medium">{s.title}</p>
              <p className={muted}>Ganze Reihe · {s.events} Termine · {s.source}</p>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => show(s.id, `/api/hidden/${s.id}`)}
              className="rounded border border-black/20 px-2 py-1 transition active:scale-95 disabled:opacity-50 dark:border-white/20"
            >
              {busy === s.id ? "…" : "Einblenden"}
            </button>
          </li>
        ))}
        {data && data.singles > 0 && (
          <li className="flex flex-wrap items-center gap-3 p-4">
            <p className="min-w-48 flex-1">{data.singles} einzeln ausgeblendete Termine</p>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => show("singles", "/api/hidden")}
              className="rounded border border-black/20 px-2 py-1 transition active:scale-95 disabled:opacity-50 dark:border-white/20"
            >
              {busy === "singles" ? "…" : "Alle einblenden"}
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}
