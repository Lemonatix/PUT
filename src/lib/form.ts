// Kleine Helfer zum Auslesen von FormData in Server Actions

export const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};

export const num = (f: FormData, k: string) => {
  const v = str(f, k);
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** "YYYY-MM-DD" → Date (UTC-Mitternacht) */
export const date = (f: FormData, k: string) => {
  const v = str(f, k);
  return v === null ? null : new Date(v);
};
