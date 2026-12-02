"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import deLocale from "@fullcalendar/core/locales/de";
import type { EventInput, EventSourceFuncArg } from "@fullcalendar/core";
import { CATEGORIES, categoryColor } from "@/lib/categories";

export default function Calendar() {
  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap items-center gap-4 text-xs">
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
      <FullCalendar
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
    </div>
  );
}
