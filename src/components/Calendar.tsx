"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import deLocale from "@fullcalendar/core/locales/de";
import type { EventInput, EventSourceFuncArg } from "@fullcalendar/core";
import { useRef, useState } from "react";
import { CATEGORIES, categoryColor } from "@/lib/categories";
import { button } from "@/lib/ui";
import { EventDetailsDialog, NewEventDialog, type EventDetails, type NewEventDraft } from "./EventDialogs";

export default function Calendar() {
  const calendar = useRef<FullCalendar>(null);
  const [draft, setDraft] = useState<NewEventDraft | null>(null);
  const [details, setDetails] = useState<EventDetails | null>(null);

  const refresh = () => calendar.current?.getApi().refetchEvents();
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
            title: e.title,
            start: e.start,
            end: e.end,
            allDay: e.allDay,
            kind: e.extendedProps.kind ?? "manual",
            location: e.extendedProps.location ?? undefined,
            description: e.extendedProps.description ?? undefined,
            link: e.extendedProps.link,
          });
        }}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        locale={deLocale}
        initialView="timeGridWeek"
        headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,timeGridWeek,timeGridDay" }}
        firstDay={1}
        nowIndicator
        slotMinTime="07:00:00"
        slotMaxTime="23:00:00"
        height="auto"
        events={async (info: EventSourceFuncArg) => {
          const qs = new URLSearchParams({ start: info.startStr, end: info.endStr });
          const res = await fetch(`/api/events?${qs}`);
          const events: (EventInput & { extendedProps: { category: string; planned?: boolean } })[] = await res.json();
          return events.map((e) => {
            const color = (e.color as string | undefined) ?? categoryColor(e.extendedProps.category);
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
        }}
        eventClassNames={({ event }) => (event.extendedProps.planned ? ["put-planned"] : [])}
        eventDidMount={({ event, el }) => {
          const { location, description } = event.extendedProps;
          el.title = [event.title, location, description].filter(Boolean).join("\n");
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
