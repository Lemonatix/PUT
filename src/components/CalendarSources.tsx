"use client";

import { useEffect, useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import { input } from "@/lib/ui";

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
  const [mode, setMode] = useState<"file" | "link">("file");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0); // zum Zurücksetzen des Datei-Feldes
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
    if (mode === "link") {
      const ok = await run(
        "add",
        () => fetch("/api/sources", { method: "POST", body: JSON.stringify({ name, url, category }) }),
        (d) => `${d.imported} Termine importiert.`,
      );
      if (ok) setUrl("");
      return;
    }
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    form.set("name", name);
    form.set("category", category);
    const ok = await run("add", () => fetch("/api/sources/upload", { method: "POST", body: form }), (d) => `${d.imported} Termine importiert.`);
    if (ok) {
      setFile(null);
      setFileKey((k) => k + 1);
    }
  }

  function replaceFile(sourceId: string, f: File) {
    const form = new FormData();
    form.set("file", f);
    form.set("sourceId", sourceId);
    run(sourceId, () => fetch("/api/sources/upload", { method: "POST", body: form }), (d) => `${d.imported} Termine abgeglichen, ${d.removed} entfernt.`);
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Kalender verbinden</h2>
        <p className="text-sm text-black/60 dark:text-white/60">
          <strong>Datei:</strong> In TUMonline den Kalender als <em>ICS</em> herunterladen und hier hochladen. Bei
          Änderungen im Stundenplan einfach die neue Datei beim Kalender unten erneut hochladen.
          <br />
          <strong>Link:</strong> Falls dein Kalender einen Abo-Link (iCal/webcal) anbietet, aktualisiert sich PUT damit
          per Knopfdruck selbst.
        </p>
      </div>

      <div className="flex gap-1 text-sm" role="tablist">
        {(["file", "link"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded px-3 py-1 ${mode === m ? "bg-blue-600 text-white" : "bg-black/5 dark:bg-white/10"}`}
          >
            {m === "file" ? "ICS-Datei hochladen" : "Abo-Link"}
          </button>
        ))}
      </div>

      <form onSubmit={add} className="grid gap-3 rounded-lg border border-black/10 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto_auto] dark:border-white/10">
        <input className={input} placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        {mode === "link" ? (
          <input className={input} placeholder="https://campus.tum.de/…/calendar.ics" value={url} onChange={(e) => setUrl(e.target.value)} required />
        ) : (
          <input
            key={fileKey}
            type="file"
            accept=".ics,text/calendar"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className={`${input} file:mr-2 file:rounded file:border-0 file:bg-black/10 file:px-2 file:py-0.5 file:text-sm dark:file:bg-white/15`}
          />
        )}
        <select className={input} value={category} onChange={(e) => setCategory(e.target.value)}>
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
          <li key={s.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <div className="min-w-48 flex-1">
              <p className="font-medium">{s.name}</p>
              <p className="text-black/50 dark:text-white/50">
                {s._count.events} Termine · {s.url.startsWith("upload:") ? "Datei" : "Abo-Link"} · {CATEGORIES[s.category as keyof typeof CATEGORIES]?.label} · zuletzt{" "}
                {s.lastSyncedAt ? new Date(s.lastSyncedAt).toLocaleString("de-DE") : "nie"} aktualisiert
              </p>
            </div>
            {s.url.startsWith("upload:") ? (
              // Hochgeladene Datei: Aktualisieren = neue Datei hochladen
              <label className={`cursor-pointer rounded border border-black/20 px-2 py-1 dark:border-white/20 ${busy !== null ? "pointer-events-none opacity-50" : ""}`}>
                {busy === s.id ? "…" : "Neue Datei"}
                <input
                  type="file"
                  accept=".ics,text/calendar"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) replaceFile(s.id, f);
                    e.target.value = "";
                  }}
                />
              </label>
            ) : (
              <button
                disabled={busy !== null}
                onClick={() => run(s.id, () => fetch(`/api/sources/${s.id}/sync`, { method: "POST" }), (d) => `${d.imported} Termine abgeglichen, ${d.removed} entfernt.`)}
                className="rounded border border-black/20 px-2 py-1 disabled:opacity-50 dark:border-white/20"
              >
                {busy === s.id ? "…" : "Aktualisieren"}
              </button>
            )}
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
