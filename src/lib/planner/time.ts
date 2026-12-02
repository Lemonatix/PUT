import { TZDate } from "@date-fns/tz";

// Geplant wird immer in deutscher Ortszeit – egal, in welcher Zeitzone der Server läuft.
export const TZ = "Europe/Berlin";

const pad = (n: number) => String(n).padStart(2, "0");

/** "18:30" → 1110 */
export const parseHm = (hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
};

/** Tag + Minuten (Ortszeit) → echter Zeitpunkt */
export function toInstant(date: string, minutes: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(new TZDate(y, m - 1, d, Math.floor(minutes / 60), minutes % 60, TZ).getTime());
}

/** Zeitpunkt → Tag und Minuten in Ortszeit */
export function toLocal(dt: Date) {
  const z = new TZDate(dt.getTime(), TZ);
  return {
    date: `${z.getFullYear()}-${pad(z.getMonth() + 1)}-${pad(z.getDate())}`,
    minutes: z.getHours() * 60 + z.getMinutes(),
  };
}
