"use client";

import { useEffect, useId, useRef, useState } from "react";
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
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-modal="true"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()} // Klick auf den Hintergrund schließt
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-black/10 bg-[var(--background)] p-0 text-[var(--foreground)] backdrop:bg-black/40 dark:border-white/10"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <h2 id={titleId} className="flex-1 text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Schließen" className="text-black/50 dark:text-white/50">✕</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

// ---------- Termin-Formular (Anlegen und Bearbeiten) ----------

export type NewEventDraft = { start: Date; end: Date; allDay: boolean };

type Conflict = { title: string; start: string; end: string; kind: string };

type EventValues = {
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  category: string;
  location: string;
  description: string;
  tentative: boolean;
};

const hm = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });

/** Liste der Überschneidungen, die der Server gemeldet hat. */
export function ConflictList({ conflicts }: { conflicts: Conflict[] }) {
  return (
    <div role="alert" className="rounded border border-amber-500/60 bg-amber-500/10 p-3 text-sm">
      <p className="font-medium">Überschneidet sich mit:</p>
      <ul className="mt-1 list-disc pl-5">
        {conflicts.map((c, i) => (
          <li key={i}>
            {c.title} <span className="text-black/55 dark:text-white/55">({dayLabel(c.start)}, {hm(c.start)}–{hm(c.end)})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Formular für einen Termin. Ohne `eventId` wird ein neuer Termin angelegt (POST),
 * mit `eventId` der bestehende geändert (PATCH).
 */
function EventForm({ initial, eventId, onCancel, onSaved }: { initial: EventValues; eventId?: string; onCancel: () => void; onSaved: () => void }) {
  const [allDay, setAllDay] = useState(initial.allDay);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Überschneidungen, die der Server gemeldet hat – nächster Klick speichert trotzdem
  const [conflicts, setConflicts] = useState<Conflict[] | null>(null);

  // Ganztägig: das Ende ist exklusiv, im Formular zeigen wir den letzten Tag
  const startDefault = allDay ? toDate(initial.start) : initial.allDay ? `${toDate(initial.start)}T09:00` : toDateTime(initial.start);
  const endDefault = allDay
    ? toDate(initial.allDay ? addDays(initial.end, -1) : initial.end)
    : initial.allDay
      ? `${toDate(addDays(initial.end, -1))}T10:00`
      : toDateTime(initial.end);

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
    const res = await fetch(eventId ? `/api/events/${eventId}` : "/api/events", {
      method: eventId ? "PATCH" : "POST",
      body: JSON.stringify({
        title: f.get("title"),
        category: f.get("category"),
        location: f.get("location"),
        description: f.get("description"),
        tentative: f.get("tentative") === "on",
        allDay,
        force: conflicts !== null,
        start: start.toISOString(),
        end: end.toISOString(),
      }),
    });
    setSaving(false);
    if (res.status === 409) return setConflicts((await res.json()).conflicts ?? []);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? "Speichern fehlgeschlagen.");
    onSaved();
  }

  return (
    // key: Zeitfelder beim Umschalten von "ganztägig" neu aufbauen
    <form
      key={String(allDay)}
      onSubmit={submit}
      // Zeit geändert → alte Warnung gilt nicht mehr
      onChange={(e) => {
        const name = (e.target as unknown as HTMLInputElement).name;
        if (name === "start" || name === "end") setConflicts(null);
      }}
      className="grid gap-3"
    >
      <label className="grid gap-1 text-sm">
        Titel
        <input name="title" required autoFocus={!eventId} defaultValue={initial.title} className={input} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
        Ganztägig
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm">
          Beginn
          <input name="start" required type={allDay ? "date" : "datetime-local"} defaultValue={startDefault} className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          Ende
          <input name="end" required type={allDay ? "date" : "datetime-local"} defaultValue={endDefault} className={input} />
        </label>
      </div>
      <label className="grid gap-1 text-sm">
        Kategorie
        <select name="category" defaultValue={initial.category} className={input}>
          {Object.entries(CATEGORIES).map(([k, c]) => (
            <option key={k} value={k}>{c.label}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Ort (optional)
        <input name="location" defaultValue={initial.location} className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Notiz (optional)
        <textarea name="description" rows={2} defaultValue={initial.description} className={input} />
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input name="tentative" type="checkbox" defaultChecked={initial.tentative} className="mt-1" />
        <span>
          Vorläufig
          <span className="block text-xs text-black/50 dark:text-white/50">
            Noch nicht sicher, z. B. „wahrscheinlich gegen 14:30“. Wird gestrichelt angezeigt.
          </span>
        </span>
      </label>
      {conflicts && <ConflictList conflicts={conflicts} />}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="text-sm hover:underline">Abbrechen</button>
        <button disabled={saving} className={button}>
          {saving ? "Speichere…" : conflicts ? "Trotzdem speichern" : "Speichern"}
        </button>
      </div>
    </form>
  );
}

// ---------- Neuer Termin ----------

export function NewEventDialog({ draft, onClose, onSaved }: { draft: NewEventDraft | null; onClose: () => void; onSaved: () => void }) {
  if (!draft) return <Dialog open={false} onClose={onClose} title="">{null}</Dialog>;
  return (
    <Dialog open onClose={onClose} title="Neuer Termin">
      {/* key: bei jedem neuen Entwurf ein frisches Formular */}
      <EventForm
        key={`${draft.start.getTime()}-${draft.end.getTime()}-${draft.allDay}`}
        initial={{ ...draft, title: "", category: "OTHER", location: "", description: "", tentative: false }}
        onCancel={onClose}
        onSaved={onSaved}
      />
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
  tentative?: boolean;
  category?: string;
};

const fmt = (d: Date, allDay: boolean) =>
  d.toLocaleString("de-DE", allDay ? { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" } : { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const KIND_INFO: Record<string, string> = {
  manual: "Selbst eingetragen.",
  import:
    "Aus deinem importierten Kalender (z. B. TUMonline) – ändern geht hier nicht, der nächste Abgleich würde es überschreiben. Ausblenden: Der Termin verschwindet aus PUT, die Zeit gilt bei der Planung als frei. „Ganze Reihe“ blendet alle Termine mit diesem Titel aus – auch nach neuem Import.",
  planned: "Automatisch geplant. Beim nächsten „Jetzt planen“ wird neu verteilt – außer du änderst den Block, dann bleibt er fest.",
  training: "Fester Hobby-Termin – wiederholt sich jede Woche. Ändern oder löschen unter Hobbys.",
  birthday: "Geburtstag – ändern oder löschen unter Freunde.",
  exam: "Prüfungstermin des Fachs – ändern unter Uni.",
};

export function EventDetailsDialog({ event, onClose, onDeleted }: { event: EventDetails | null; onClose: () => void; onDeleted: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  // Neuer Termin geöffnet → wieder in der Ansicht starten
  useEffect(() => setEditing(false), [event]);
  if (!event) return <Dialog open={false} onClose={onClose} title="">{null}</Dialog>;
  const editable = (event.kind === "manual" || event.kind === "planned") && event.start && event.end;

  if (editing && editable) {
    return (
      <Dialog open onClose={onClose} title="Termin bearbeiten">
        <EventForm
          eventId={event.id}
          initial={{
            title: event.title,
            start: event.start!,
            end: event.end!,
            allDay: event.allDay,
            category: event.category ?? "OTHER",
            location: event.location ?? "",
            description: event.description ?? "",
            tentative: !!event.tentative,
          }}
          onCancel={() => setEditing(false)}
          onSaved={onDeleted}
        />
      </Dialog>
    );
  }

  async function setTentative(tentative: boolean) {
    if (!event) return;
    setBusy("tentative");
    const res = await fetch(`/api/events/${event.id}`, { method: "PATCH", body: JSON.stringify({ tentative }) });
    setBusy(null);
    if (res.ok) onDeleted();
    else alert("Das hat nicht geklappt.");
  }
  const imported = event.kind === "import";
  const deletable = ["manual", "planned"].includes(event.kind);

  async function remove(series: boolean) {
    if (!event) return;
    const question = series
      ? `Alle Termine „${event.title}“ ausblenden – auch künftige? Unter Einstellungen kannst du sie wieder einblenden.`
      : imported
        ? `Diesen Termin „${event.title}“ ausblenden?`
        : `„${event.title}“ löschen?`;
    if (!confirm(question)) return;
    setBusy(series ? "series" : "one");
    const res = await fetch(`/api/events/${event.id}${series ? "?series=1" : ""}`, { method: "DELETE" });
    setBusy(null);
    if (res.ok) onDeleted();
    else alert("Das hat nicht geklappt.");
  }

  const secondary = "rounded border px-3 py-1.5 text-sm transition active:scale-95 disabled:opacity-50";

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
      {event.tentative && (
        <p className="w-fit rounded-full border border-dashed border-current px-2 py-0.5 text-xs">vorläufig – noch nicht sicher</p>
      )}
      <p className="text-xs text-black/50 dark:text-white/50">{KIND_INFO[event.kind]}</p>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {event.link && (
          <Link href={event.link} className="mr-auto text-sm text-blue-600 hover:underline">Öffnen →</Link>
        )}
        {imported && (
          <>
            <button type="button" disabled={busy !== null} onClick={() => remove(false)} className={`${secondary} border-black/20 dark:border-white/20`}>
              {busy === "one" ? "…" : "Nur diesen ausblenden"}
            </button>
            <button type="button" disabled={busy !== null} onClick={() => remove(true)} className={`${secondary} border-red-600 text-red-600`}>
              {busy === "series" ? "…" : "Ganze Reihe ausblenden"}
            </button>
          </>
        )}
        {event.kind === "manual" && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => setTentative(!event.tentative)}
            className={`${secondary} border-black/20 dark:border-white/20`}
          >
            {busy === "tentative" ? "…" : event.tentative ? "Steht fest" : "Als vorläufig markieren"}
          </button>
        )}
        {editable && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => setEditing(true)}
            className={`${secondary} border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400`}
          >
            Bearbeiten
          </button>
        )}
        {deletable && (
          <button type="button" disabled={busy !== null} onClick={() => remove(false)} className={`${secondary} border-red-600 text-red-600`}>
            {busy === "one" ? "Lösche…" : "Löschen"}
          </button>
        )}
      </div>
    </Dialog>
  );
}
