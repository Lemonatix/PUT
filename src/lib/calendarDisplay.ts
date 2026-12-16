// Aufbereitung der Termine für die Kalenderansicht – reine Funktionen, damit sie leicht testbar sind.

/**
 * Kürzt Titel aus TUMonline für die enge Wochenansicht:
 * "Biochemie, Übung (CH4117) UE, Standardgruppe" → "Biochemie Übung",
 * "Quantenmechanik (CH4108) VO, Standardgruppe" → "Quantenmechanik".
 * Der volle Titel bleibt im Tooltip und im Termin-Dialog sichtbar.
 */
export function shortTitle(title: string): string {
  let t = title
    .replace(/\s*\([A-Z]{2,4}\d{3,6}\)/g, "") // Modulnummer
    .replace(/,\s*Standardgruppe\b/gi, "")
    .trim();
  const type = t.match(/\s+(VO|UE|VI|PR|SE|VU|PS|TT|KO)$/);
  if (type) {
    t = t.slice(0, type.index).trim();
    if (type[1] === "UE" && !/übung/i.test(t)) t += " Übung";
  }
  return t.replace(/,\s*(Übung|Praktikum|Seminar|Tutorium)\b/g, " $1").trim() || title;
}

type Mergeable = {
  id?: string;
  title?: string;
  start?: unknown;
  end?: unknown;
  extendedProps?: { kind?: string; location?: string | null; [k: string]: unknown };
};

/**
 * Fasst importierte Termine mit gleichem Titel und gleicher Zeit zusammen (z. B. dieselbe
 * Vorlesung in zwei Räumen oder online + vor Ort). Die Orte werden zusammengeführt.
 */
export function mergeDuplicates<T extends Mergeable>(events: T[]): T[] {
  const seen = new Map<string, T>();
  const out: T[] = [];
  for (const e of events) {
    if (e.extendedProps?.kind !== "import") {
      out.push(e);
      continue;
    }
    const key = `${e.title}|${String(e.start)}|${String(e.end)}`;
    const first = seen.get(key);
    if (!first) {
      const copy = { ...e, extendedProps: { ...e.extendedProps } };
      seen.set(key, copy);
      out.push(copy);
      continue;
    }
    const locs = [first.extendedProps!.location, e.extendedProps.location].filter(Boolean) as string[];
    first.extendedProps!.location = [...new Set(locs)].join(" · ") || null;
  }
  return out;
}
