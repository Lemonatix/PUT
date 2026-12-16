// Hilfsfunktionen für Hobbys und Geburtstage.
// Datumsrechnung läuft über "YYYY-MM-DD"-Strings in UTC, damit es keine Zeitzonen-Verschiebungen gibt.

export const LEVELS = [
  { max: 2, label: "Anfänger" },
  { max: 4, label: "Grundlagen" },
  { max: 6, label: "Fortgeschritten" },
  { max: 8, label: "Sehr gut" },
  { max: 10, label: "Profi" },
];
export const levelLabel = (l: number) => LEVELS.find((x) => l <= x.max)?.label ?? "Profi";

export const WEEKDAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

export const HOBBY_KINDS: Record<string, { label: string; hint: string }> = {
  PRACTICE: { label: "Üben", hint: "Flexible Übungszeit, die PUT in freie Lücken legt (z. B. Instrument, Sprache)." },
  FIXED: { label: "Feste Termine", hint: "Training an festen Tagen (z. B. Verein). Zusätzliche Übungszeit optional." },
  PROJECT: {
    label: "Projekt",
    hint: "Eigenes Projekt ohne Niveau (z. B. Software, Bastelei). Mit nächstem Meilenstein und „zuletzt dran gearbeitet“.",
  },
};

export const isProject = (kind: string) => kind === "PROJECT";

/** „heute“, „gestern“, „vor 5 Tagen“, „vor 3 Wochen“ – oder null, wenn unbekannt. */
export function sinceLabel(d: Date | null, today = todayYmd()) {
  if (!d) return null;
  const days = daysBetween(d.toISOString().slice(0, 10), today);
  if (days <= 0) return "heute";
  if (days === 1) return "gestern";
  if (days < 14) return `vor ${days} Tagen`;
  if (days < 60) return `vor ${Math.round(days / 7)} Wochen`;
  return `vor ${Math.round(days / 30)} Monaten`;
}

/**
 * Empfohlene flexible Übungszeit pro Woche.
 * Grundidee: 60 min halten das Niveau, jede Stufe bis zum Ziel braucht ~30 min mehr pro Woche.
 * Bei festen Terminen zählt das Training schon mit – dann nur die Differenz.
 */
export function suggestedWeeklyMinutes(current: number, target: number, fixedMinutes = 0) {
  const gap = Math.max(0, target - current);
  const total = Math.min(600, 60 + gap * 30);
  return Math.max(0, Math.round((total - fixedMinutes) / 15) * 15);
}

/** Dauer eines festen Termins in Minuten ("18:00"–"19:30" → 90). */
export function scheduleMinutes(s: { startTime: string; endTime: string }) {
  const toMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  return Math.max(0, toMin(s.endTime) - toMin(s.startTime));
}

export const formatMinutes = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
};

// ---------- Datum-Hilfen ----------

const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Heutiges Datum als "YYYY-MM-DD" in deutscher Ortszeit. */
export const todayYmd = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** Alle Tage im Bereich [start, end) als "YYYY-MM-DD" samt ISO-Wochentag (1 = Mo). */
export function eachDay(start: string, end: string) {
  const days: { date: string; weekday: number }[] = [];
  for (let t = Date.parse(start); t < Date.parse(end); t += 86_400_000) {
    const d = new Date(t);
    days.push({ date: d.toISOString().slice(0, 10), weekday: d.getUTCDay() || 7 });
  }
  return days;
}

// ---------- Geburtstage ----------

type Birthday = { birthDay: number | null; birthMonth: number | null; birthYear: number | null };

/** Geburtstag in einem bestimmten Jahr (29.02. → 28.02. in Nicht-Schaltjahren). */
export function birthdayIn(p: Birthday, year: number): string | null {
  if (!p.birthDay || !p.birthMonth) return null;
  const day = p.birthMonth === 2 && p.birthDay === 29 && !isLeap(year) ? 28 : p.birthDay;
  return ymd(year, p.birthMonth, day);
}

/** Nächster Geburtstag ab heute: Datum, Tage bis dahin und neues Alter (falls Jahr bekannt). */
export function nextBirthday(p: Birthday, today = todayYmd()) {
  const year = Number(today.slice(0, 4));
  let date = birthdayIn(p, year);
  if (!date) return null;
  if (date < today) date = birthdayIn(p, year + 1)!;
  const turns = p.birthYear ? Number(date.slice(0, 4)) - p.birthYear : null;
  return { date, inDays: daysBetween(today, date), turns };
}

export const formatYmd = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
