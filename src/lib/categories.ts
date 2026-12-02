export const CATEGORIES = {
  UNI: { label: "Uni", color: "#2563eb" },
  STUDY: { label: "Lernen", color: "#7c3aed" },
  HOBBY: { label: "Hobby", color: "#16a34a" },
  SOCIAL: { label: "Freunde", color: "#ea580c" },
  OTHER: { label: "Sonstiges", color: "#64748b" },
} as const;

export type Category = keyof typeof CATEGORIES;

export const categoryColor = (c: string) => CATEGORIES[c as Category]?.color ?? CATEGORIES.OTHER.color;
