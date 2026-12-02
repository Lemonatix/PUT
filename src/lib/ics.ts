import ICAL from "ical.js";

export type ParsedEvent = {
  externalId: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  location?: string;
  description?: string;
};

/**
 * Liest eine ICS-Datei (z. B. den TUMonline-Kalenderexport) und gibt alle
 * Termine im Zeitraum [from, to] zurück. Wiederkehrende Termine (RRULE)
 * werden in einzelne Vorkommen aufgelöst.
 */
export function parseIcs(text: string, from: Date, to: Date): ParsedEvent[] {
  const root = new ICAL.Component(ICAL.parse(text));
  const result: ParsedEvent[] = [];

  for (const vevent of root.getAllSubcomponents("vevent")) {
    const event = new ICAL.Event(vevent);
    // Ausnahmen (RECURRENCE-ID) werden über das Haupt-Event mit aufgelöst
    if (event.isRecurrenceException()) continue;

    const base = {
      title: (event.summary || "(ohne Titel)").trim(),
      location: event.location?.trim() || undefined,
      description: event.description?.trim() || undefined,
    };

    if (!event.isRecurring()) {
      const start = event.startDate.toJSDate();
      if (start < from || start > to) continue;
      result.push({
        ...base,
        externalId: `${event.uid}@${start.toISOString()}`,
        start,
        end: (event.endDate ?? event.startDate).toJSDate(),
        allDay: event.startDate.isDate,
      });
      continue;
    }

    const it = event.iterator();
    for (let next = it.next(); next; next = it.next()) {
      const start = next.toJSDate();
      if (start > to) break;
      if (start < from) continue;
      const details = event.getOccurrenceDetails(next);
      result.push({
        ...base,
        title: (details.item.summary || base.title).trim(),
        location: details.item.location?.trim() || base.location,
        externalId: `${event.uid}@${start.toISOString()}`,
        start: details.startDate.toJSDate(),
        end: details.endDate.toJSDate(),
        allDay: details.startDate.isDate,
      });
    }
  }
  return result;
}
