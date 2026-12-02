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
      <ul className="flex flex-wrap gap-4 text-xs">
        {Object.entries(CATEGORIES).map(([key, c]) => (
          <li key={key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: c.color }} />
            {c.label}
          </li>
        ))}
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
          const events: (EventInput & { extendedProps: { category: string } })[] = await res.json();
          return events.map((e) => ({ ...e, color: e.color ?? categoryColor(e.extendedProps.category) }));
        }}
        eventDidMount={({ event, el }) => {
          const loc = event.extendedProps.location;
          if (loc) el.title = `${event.title}\n${loc}`;
        }}
      />
    </div>
  );
}
