"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { button, input } from "@/lib/ui";

const pad = (n: number) => String(n).padStart(2, "0");
/** Date → "YYYY-MM-DD" in Ortszeit des Browsers */
const toDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Date → "YYYY-MM-DDTHH:mm" für <input type="datetime-local"> */
const toDateTime = (d: Date) => `${toDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Gemeinsames Grundgerüst: natives <dialog>, öffnet/schließt sich über `open`. */
function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()} // Klick auf den Hintergrund schließt
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-black/10 bg-[var(--background)] p-0 text-[var(--foreground)] backdrop:bg-black/40 dark:border-white/10"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <h2 className="flex-1 text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Schließen" className="text-black/50 dark:text-white/50">✕</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

// ---------- Neuer Termin ----------

export type NewEventDraft = { start: Date; end: Date; allDay: boolean };

export function NewEventDialog({ draft, onClose, onSaved }: { draft: NewEventDraft | null; onClose: () => void; onSaved: () => void }) {
  const [allDay, setAllDay] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (draft) {
      setAllDay(draft.allDay);
      setError(null);
    }
  }, [draft]);

  if (!draft) return <Dialog open={false} onClose={onClose} title="">{null}</Dialog>;

  // Ganztägig: FullCalendar liefert das Ende exklusiv, im Formular zeigen wir den letzten Tag
  const startDefault = draft.allDay ? toDate(draft.start) : toDateTime(draft.start);
  const endDefault = draft.allDay ? toDate(addDays(draft.end, -1)) : toDateTime(draft.end);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const startStr = String(f.get("start"));
    const endStr = String(f.get("end"));
    // Datumswerte in Ortszeit interpretieren und als ISO-Zeitpunkt senden
    const start = allDay ? new Date(`${startStr.slice(0, 10)}T00:00`) : new Date(startStr);
    const end = allDay ? addDays(new Date(`${endStr.slice(0, 10)}T00:00`), 1) : new Date(endStr);
    setSaving(true);
    setError(null);
    const res = await fetch("/api/events", {
      method: "POST",
      body: JSON.stringify({
        title: f.get("title"),
        category: f.get("category"),
        location: f.get("location"),
        description: f.get("description"),
        allDay,
        start: start.toISOString(),
        end: end.toISOString(),
      }),
    });
    setSaving(false);
    if (!res.ok) return setError((await res.json()).error ?? "Speichern fehlgeschlagen.");
    onSaved();
  }

  return (
    <Dialog open onClose={onClose} title="Neuer Termin">
      {/* key: Formular bei jedem neuen Entwurf / Umschalten von "ganztägig" neu aufbauen */}
      <form key={`${startDefault}-${allDay}`} onSubmit={submit} className="grid gap-3">
        <label className="grid gap-1 text-sm">
          Titel
          <input name="title" required autoFocus className={input} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
          Ganztägig
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">
            Beginn
            <input name="start" required type={allDay ? "date" : "datetime-local"} defaultValue={allDay ? startDefault.slice(0, 10) : startDefault.length === 10 ? `${startDefault}T09:00` : startDefault} className={input} />
          </label>
          <label className="grid gap-1 text-sm">
            Ende
            <input name="end" required type={allDay ? "date" : "datetime-local"} defaultValue={allDay ? endDefault.slice(0, 10) : endDefault.length === 10 ? `${endDefault}T10:00` : endDefault} className={input} />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          Kategorie
          <select name="category" defaultValue="OTHER" className={input}>
            {Object.entries(CATEGORIES).map(([k, c]) => (
              <option key={k} value={k}>{c.label}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Ort (optional)
          <input name="location" className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          Notiz (optional)
          <textarea name="description" rows={2} className={input} />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="text-sm hover:underline">Abbrechen</button>
          <button disabled={saving} className={button}>{saving ? "Speichere…" : "Speichern"}</button>
        </div>
      </form>
    </Dialog>
  );
}

// ---------- Termin ansehen / löschen ----------

export type EventDetails = {
  id: string;
  title: string;
  start: Date | null;
  end: Date | null;
  allDay: boolean;
  kind: string; // manual | import | planned | training | birthday | exam
  location?: string;
  description?: string;
  link?: string;
};

const fmt = (d: Date, allDay: boolean) =>
  d.toLocaleString("de-DE", allDay ? { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" } : { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const KIND_INFO: Record<string, string> = {
  manual: "Selbst eingetragen",
  import: "Aus deinem Kalender-Abo (z. B. TUMonline). Gelöscht wird er nur in PUT ausgeblendet und kommt beim Abgleich nicht wieder.",
  planned: "Automatisch geplant. Beim nächsten „Jetzt planen“ wird neu verteilt.",
  training: "Fester Hobby-Termin – wiederholt sich jede Woche. Ändern oder löschen unter Hobbys.",
  birthday: "Geburtstag – ändern oder löschen unter Freunde.",
  exam: "Prüfungstermin des Fachs – ändern unter Uni.",
};

export function EventDetailsDialog({ event, onClose, onDeleted }: { event: EventDetails | null; onClose: () => void; onDeleted: () => void }) {
  const [busy, setBusy] = useState(false);
  if (!event) return <Dialog open={false} onClose={onClose} title="">{null}</Dialog>;
  const deletable = ["manual", "import", "planned"].includes(event.kind);

  async function remove() {
    if (!event || !confirm(`„${event.title}“ löschen?`)) return;
    setBusy(true);
    const res = await fetch(`/api/events/${event.id}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) onDeleted();
    else alert("Löschen fehlgeschlagen.");
  }

  return (
    <Dialog open onClose={onClose} title={event.title}>
      <dl className="space-y-1 text-sm">
        {event.start && (
          <div>
            <dt className="sr-only">Zeit</dt>
            <dd>
              {fmt(event.start, event.allDay)}
              {event.end && !event.allDay && ` – ${event.end.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`}
            </dd>
          </div>
        )}
        {event.location && <dd>📍 {event.location}</dd>}
        {event.description && <dd className="whitespace-pre-line text-black/70 dark:text-white/70">{event.description}</dd>}
      </dl>
      <p className="text-xs text-black/50 dark:text-white/50">{KIND_INFO[event.kind]}</p>
      <div className="flex items-center justify-end gap-3">
        {event.link && (
          <Link href={event.link} className="text-sm text-blue-600 hover:underline">Öffnen →</Link>
        )}
        {deletable && (
          <button type="button" disabled={busy} onClick={remove} className="rounded border border-red-600 px-3 py-1.5 text-sm text-red-600 disabled:opacity-50">
            {busy ? "Lösche…" : "Löschen"}
          </button>
        )}
      </div>
    </Dialog>
  );
}
