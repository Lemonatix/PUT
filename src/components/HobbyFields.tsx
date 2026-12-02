import { HOBBY_KINDS, levelLabel } from "@/lib/leisure";
import { input } from "@/lib/ui";

type Hobby = {
  name: string;
  kind: string;
  color: string;
  currentLevel: number;
  targetLevel: number;
  weeklyMinutes: number;
  sessionMinutes: number;
};

const levels = Array.from({ length: 10 }, (_, i) => i + 1);

/** Formularfelder für ein Hobby – beim Anlegen und Bearbeiten. */
export default function HobbyFields({ hobby }: { hobby?: Hobby }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">
        Name
        <input name="name" required defaultValue={hobby?.name} placeholder="Klavier, Fußball, …" className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Art
        <select name="kind" defaultValue={hobby?.kind ?? "PRACTICE"} className={input}>
          {Object.entries(HOBBY_KINDS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <span className="text-xs text-black/50 dark:text-white/50">
          {Object.values(HOBBY_KINDS).map((v) => (
            <span key={v.label} className="block">
              <span className="font-medium">{v.label}:</span> {v.hint}
            </span>
          ))}
        </span>
      </label>
      <label className="grid gap-1 text-sm">
        Wie gut bist du jetzt?
        <select name="currentLevel" defaultValue={hobby?.currentLevel ?? 1} className={input}>
          {levels.map((l) => (
            <option key={l} value={l}>{l} – {levelLabel(l)}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Wie gut willst du werden?
        <select name="targetLevel" defaultValue={hobby?.targetLevel ?? 5} className={input}>
          {levels.map((l) => (
            <option key={l} value={l}>{l} – {levelLabel(l)}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Übungszeit pro Woche (min)
        <input name="weeklyMinutes" type="number" min={0} step={15} defaultValue={hobby?.weeklyMinutes} placeholder="leer = Empfehlung" className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Länge einer Übungseinheit (min)
        <input name="sessionMinutes" type="number" min={5} step={5} defaultValue={hobby?.sessionMinutes ?? 30} className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Farbe
        <input name="color" type="color" defaultValue={hobby?.color ?? "#16a34a"} className={`${input} h-9 w-full p-1`} />
      </label>
    </div>
  );
}
