import Calendar from "@/components/Calendar";
import { db } from "@/lib/db";
import { formatYmd, nextBirthday } from "@/lib/leisure";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Geburtstage, an die gerade erinnert werden soll
  const upcoming = (await db.person.findMany())
    .map((p) => ({ name: p.name, reminderDays: p.reminderDays, next: nextBirthday(p) }))
    .filter((p) => p.next && p.next.inDays <= p.reminderDays)
    .sort((a, b) => a.next!.inDays - b.next!.inDays);

  return (
    <div className="space-y-4">
      {upcoming.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-sm">
          {upcoming.map((p) => (
            <li key={p.name} className="rounded-full bg-orange-500/15 px-3 py-1 text-orange-700 dark:text-orange-300">
              🎂 {p.name}{" "}
              {p.next!.inDays === 0 ? "hat heute Geburtstag!" : p.next!.inDays === 1 ? "hat morgen Geburtstag" : `am ${formatYmd(p.next!.date).slice(0, 6)} (in ${p.next!.inDays} Tagen)`}
              {p.next!.turns ? ` – wird ${p.next!.turns}` : ""}
            </li>
          ))}
        </ul>
      )}
      <Calendar />
    </div>
  );
}
