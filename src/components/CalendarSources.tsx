"use client";

import { useEffect, useState } from "react";
import { CATEGORIES } from "@/lib/categories";

type Source = {
  id: string;
  name: string;
  url: string;
  category: string;
  lastSyncedAt: string | null;
  _count: { events: number };
};

export default function CalendarSources() {
  const [sources, setSources] = useState<Source[]>([]);
  const [name, setName] = useState("TUMonline");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("UNI");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = () => fetch("/api/sources").then((r) => r.json()).then(setSources);
  useEffect(() => {
    load();
  }, []);

  async function run(key: string, action: () => Promise<Response>, success: (d: { imported: number; removed: number }) => string) {
    setBusy(key);
    setMessage(null);
    try {
      const res = await action();
      const data = await res.json();
      setMessage(res.ok ? { ok: true, text: success(data) } : { ok: false, text: data.error });
      await load();
      return res.ok;
    } finally {
      setBusy(null);
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(
      "add",
      () => fetch("/api/sources", { method: "POST", body: JSON.stringify({ name, url, category }) }),
      (d) => `${d.imported} Termine importiert.`,
    );
    if (ok) setUrl("");
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Kalender verbinden</h2>
        <p className="text-sm text-black/60 dark:text-white/60">
          In TUMonline unter <em>Mein Kalender → Exportieren</em> den Abo-Link (iCal/webcal) kopieren und hier einfügen.
          Andere Kalender mit ICS-Link funktionieren genauso.
        </p>
      </div>

      <form onSubmit={add} className="grid gap-3 rounded-lg border border-black/10 p-4 sm:grid-cols-[1fr_2fr_auto_auto] dark:border-white/10">
        <input className="rounded border border-black/20 bg-transparent px-2 py-1.5 text-sm dark:border-white/20" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="rounded border border-black/20 bg-transparent px-2 py-1.5 text-sm dark:border-white/20" placeholder="https://campus.tum.de/…/calendar.ics" value={url} onChange={(e) => setUrl(e.target.value)} required />
        <select className="rounded border border-black/20 bg-transparent px-2 py-1.5 text-sm dark:border-white/20" value={category} onChange={(e) => setCategory(e.target.value)}>
          {Object.entries(CATEGORIES).map(([k, c]) => (
            <option key={k} value={k}>{c.label}</option>
          ))}
        </select>
        <button disabled={busy !== null} className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          {busy === "add" ? "Importiere…" : "Hinzufügen"}
        </button>
      </form>

      {message && <p className={`text-sm ${message.ok ? "text-green-600" : "text-red-600"}`}>{message.text}</p>}

      <ul className="divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/10">
        {sources.length === 0 && <li className="p-4 text-sm text-black/50 dark:text-white/50">Noch keine Kalender verbunden.</li>}
        {sources.map((s) => (
          <li key={s.id} className="flex items-center gap-3 p-4 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{s.name}</p>
              <p className="text-black/50 dark:text-white/50">
                {s._count.events} Termine · {CATEGORIES[s.category as keyof typeof CATEGORIES]?.label} · zuletzt{" "}
                {s.lastSyncedAt ? new Date(s.lastSyncedAt).toLocaleString("de-DE") : "nie"} aktualisiert
              </p>
            </div>
            <button
              disabled={busy !== null}
              onClick={() => run(s.id, () => fetch(`/api/sources/${s.id}/sync`, { method: "POST" }), (d) => `${d.imported} Termine abgeglichen, ${d.removed} entfernt.`)}
              className="rounded border border-black/20 px-2 py-1 disabled:opacity-50 dark:border-white/20"
            >
              {busy === s.id ? "…" : "Aktualisieren"}
            </button>
            <button
              disabled={busy !== null}
              onClick={async () => {
                if (!confirm(`„${s.name}“ und alle importierten Termine entfernen?`)) return;
                await fetch(`/api/sources/${s.id}`, { method: "DELETE" });
                load();
              }}
              className="rounded px-2 py-1 text-red-600 disabled:opacity-50"
            >
              Entfernen
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
