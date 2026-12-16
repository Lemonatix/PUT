"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import deLocale from "@fullcalendar/core/locales/de";
import type { EventInput, EventSourceFuncArg } from "@fullcalendar/core";
import { useRef, useState } from "react";
import { CATEGORIES, categoryColor } from "@/lib/categories";
import { mergeDuplicates, shortTitle } from "@/lib/calendarDisplay";
import { button } from "@/lib/ui";
import { EventDetailsDialog, NewEventDialog, type EventDetails, type NewEventDraft } from "./EventDialogs";

// Termin-Zwischenspeicher über Seitenwechsel hinweg (lebt, solange der Tab offen ist)
type CacheEntry = { events: EventInput[]; json: string; at: number };
const cache = new Map<string, CacheEntry>();
const FRESH_MS = 2000;
// Zuletzt angezeigte Ansicht und Woche merken, damit man beim Zurückkommen dort weitermacht
let lastView = "timeGridWeek";
let lastDate: Date | undefined;

async function loadEvents(info: EventSourceFuncArg): Promise<CacheEntry> {
  const qs = new URLSearchParams({ start: info.startStr, end: info.endStr });
  const res = await fetch(`/api/events?${qs}`);
  if (!res.ok) throw new Error("Termine konnten nicht geladen werden.");
  const raw: (EventInput & { extendedProps: { category: string; planned?: boolean; kind?: string } })[] = await res.json();
  const events = mergeDuplicates(raw).map((e) => {
    const color = (e.color as string | undefined) ?? categoryColor(e.extendedProps.category);
    // Lange TUMonline-Titel kürzen; der volle Titel bleibt für Tooltip und Dialog erhalten
    const full = e.title ?? "";
    e = { ...e, title: e.extendedProps.kind === "import" ? shortTitle(full) : full, extendedProps: { ...e.extendedProps, fullTitle: full } };
    // Geplante Blöcke hell hinterlegt, damit feste Termine hervorstechen
    return e.extendedProps.planned
      ? {
          ...e,
          borderColor: color,
          backgroundColor: `color-mix(in srgb, ${color} 22%, var(--background))`,
          textColor: "var(--foreground)",
        }
      : { ...e, color };
  });
  const entry = { events, json: JSON.stringify(raw), at: Date.now() };
  cache.set(`${info.startStr}|${info.endStr}`, entry);
  return entry;
}

export default function Calendar() {
  const calendar = useRef<FullCalendar>(null);
  const [draft, setDraft] = useState<NewEventDraft | null>(null);
  const [details, setDetails] = useState<EventDetails | null>(null);

  // Nach Änderungen: Zwischenspeicher leeren und neu laden
  const refresh = () => {
    cache.clear();
    calendar.current?.getApi().refetchEvents();
  };
  const newEventNow = () => {
    // Nächste volle Stunde, 1 Stunde lang
    const start = new Date();
    start.setHours(start.getHours() + 1, 0, 0, 0);
    setDraft({ start, end: new Date(start.getTime() + 3_600_000), allDay: false });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
      <ul className="flex flex-1 flex-wrap items-center gap-4 text-xs">
        {Object.entries(CATEGORIES).map(([key, c]) => (
          <li key={key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: c.color }} />
            {c.label}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="put-planned-swatch h-2.5 w-4 rounded-sm" />
          automatisch geplant
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm border border-dashed border-current" />
          vorläufig
        </li>
      </ul>
        <button type="button" onClick={newEventNow} className={button}>+ Termin</button>
      </div>
      <p className="text-xs text-black/50 dark:text-white/50">
        Tipp: Im Kalender einen Zeitraum ziehen, um dort einen Termin anzulegen. Auf einen Termin klicken, um ihn anzusehen oder zu löschen.
      </p>
      <FullCalendar
        ref={calendar}
        selectable
        selectMirror
        select={(info) => {
          setDraft({ start: info.start, end: info.end, allDay: info.allDay });
          info.view.calendar.unselect();
        }}
        eventClick={(info) => {
          info.jsEvent.preventDefault();
          const e = info.event;
          setDetails({
            id: e.id,
            title: e.extendedProps.fullTitle ?? e.title,
            start: e.start,
            end: e.end,
            allDay: e.allDay,
            kind: e.extendedProps.kind ?? "manual",
            location: e.extendedProps.location ?? undefined,
            description: e.extendedProps.description ?? undefined,
            link: e.extendedProps.link,
            tentative: e.extendedProps.tentative,
          });
        }}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        locale={deLocale}
        initialView={lastView}
        initialDate={lastDate}
        datesSet={(info) => {
          lastView = info.view.type;
          lastDate = info.view.currentStart;
        }}
        headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,timeGridWeek,timeGridDay" }}
        firstDay={1}
        nowIndicator
        slotMinTime="07:00:00"
        slotMaxTime="23:00:00"
        // Gleichzeitige Termine nebeneinander statt übereinander; ab 4 parallelen ein „+ mehr“
        slotEventOverlap={false}
        eventMaxStack={3}
        moreLinkContent={(arg) => `+${arg.num}`}
        eventMinHeight={22}
        // Zeit und Titel untereinander, damit schmale Spalten lesbar bleiben
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", meridiem: false }}
        height="auto"
        events={(info: EventSourceFuncArg, success: (events: EventInput[]) => void, failure: (e: Error) => void) => {
          const key = `${info.startStr}|${info.endStr}`;
          const hit = cache.get(key);
          if (hit) {
            // Sofort die zwischengespeicherten Termine zeigen – kein leerer Kalender beim Zurückkommen.
            success(hit.events);
            // Im Hintergrund aktualisieren und nur bei Änderungen neu zeichnen.
            if (Date.now() - hit.at > FRESH_MS) {
              loadEvents(info).then((fresh) => {
                if (fresh.json !== hit.json) calendar.current?.getApi().refetchEvents();
              }, () => {});
            }
            return;
          }
          loadEvents(info).then((r) => success(r.events), failure);
        }}
        eventClassNames={({ event }) => [
          ...(event.extendedProps.planned ? ["put-planned"] : []),
          ...(event.extendedProps.tentative ? ["put-tentative"] : []),
        ]}
        eventDidMount={({ event, el }) => {
          const { location, description } = event.extendedProps;
          const title = event.extendedProps.fullTitle ?? event.title;
          el.title = [event.extendedProps.tentative ? `${title} (vorläufig)` : title, location, description]
            .filter(Boolean)
            .join("\n");
        }}
      />
      <NewEventDialog
        draft={draft}
        onClose={() => setDraft(null)}
        onSaved={() => {
          setDraft(null);
          refresh();
        }}
      />
      <EventDetailsDialog
        event={details}
        onClose={() => setDetails(null)}
        onDeleted={() => {
          setDetails(null);
          refresh();
        }}
      />
    </div>
  );
}
