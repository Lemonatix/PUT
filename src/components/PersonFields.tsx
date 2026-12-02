import { input } from "@/lib/ui";
import { ymd } from "@/lib/leisure";

type Person = {
  name: string;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  reminderDays: number;
  notes: string | null;
};

export default function PersonFields({ person }: { person?: Person }) {
  const birthday =
    person?.birthDay && person.birthMonth ? ymd(person.birthYear ?? 2000, person.birthMonth, person.birthDay) : "";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">
        Name
        <input name="name" required defaultValue={person?.name} className={input} />
      </label>
      <div className="grid gap-1 text-sm">
        <label htmlFor="birthday">Geburtstag</label>
        <div className="flex items-center gap-3">
          <input id="birthday" name="birthday" type="date" defaultValue={birthday} className={`${input} flex-1`} />
          <label className="flex items-center gap-1.5 text-xs">
            <input name="yearUnknown" type="checkbox" defaultChecked={!!person && !person.birthYear} />
            Jahr unbekannt
          </label>
        </div>
      </div>
      <label className="grid gap-1 text-sm">
        Erinnern (Tage vorher)
        <input name="reminderDays" type="number" min={0} max={60} defaultValue={person?.reminderDays ?? 7} className={input} />
      </label>
      <label className="grid gap-1 text-sm">
        Notizen
        <input name="notes" defaultValue={person?.notes ?? ""} placeholder="Geschenkideen, …" className={input} />
      </label>
    </div>
  );
}
