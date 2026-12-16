import SubmitButton from "@/components/SubmitButton";
import { db } from "@/lib/db";
import { formatYmd, nextBirthday } from "@/lib/leisure";
import { card, muted } from "@/lib/ui";
import ConfirmButton from "@/components/ConfirmButton";
import PersonFields from "@/components/PersonFields";
import { createPerson, deletePerson, updatePerson } from "./actions";

export const dynamic = "force-dynamic";

export default async function FreundePage() {
  const people = (await db.person.findMany())
    .map((p) => ({ ...p, next: nextBirthday(p) }))
    // Nach nächstem Geburtstag sortieren, Personen ohne Geburtstag ans Ende
    .sort((a, b) => (a.next?.inDays ?? 999) - (b.next?.inDays ?? 999) || a.name.localeCompare(b.name));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Freunde &amp; Geburtstage</h1>
        <p className={`text-sm ${muted}`}>Geburtstage erscheinen jedes Jahr automatisch im Kalender.</p>
      </div>

      <ul className={`${card} divide-y divide-black/10 dark:divide-white/10`}>
        {people.length === 0 && <li className={`p-4 text-sm ${muted}`}>Noch niemand eingetragen.</li>}
        {people.map((p) => {
          const soon = p.next && p.next.inDays <= p.reminderDays;
          return (
            <li key={p.id} className="p-4">
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-3">
                  <span className="text-xl" aria-hidden>{p.next?.inDays === 0 ? "🎉" : "🎂"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{p.name}</p>
                    <p className={`text-xs ${muted}`}>
                      {p.next
                        ? `${formatYmd(p.next.date).slice(0, 6)}${p.next.turns ? ` · wird ${p.next.turns}` : ""}`
                        : "kein Geburtstag eingetragen"}
                      {p.notes && ` · ${p.notes}`}
                    </p>
                  </div>
                  {p.next && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${soon ? "bg-orange-500 text-white" : "bg-black/5 dark:bg-white/10"}`}
                    >
                      {p.next.inDays === 0 ? "heute!" : p.next.inDays === 1 ? "morgen" : `in ${p.next.inDays} Tagen`}
                    </span>
                  )}
                </summary>
                <form action={updatePerson.bind(null, p.id)} className="mt-4 space-y-3">
                  <PersonFields person={p} />
                  <div className="flex items-center gap-4">
                    <SubmitButton>Speichern</SubmitButton>
                    <ConfirmButton action={deletePerson.bind(null, p.id)} question={`„${p.name}“ löschen?`}>
                      Löschen
                    </ConfirmButton>
                  </div>
                </form>
              </details>
            </li>
          );
        })}
      </ul>

      <details className={`${card} p-4`} open={people.length === 0}>
        <summary className="cursor-pointer text-sm font-medium">+ Person hinzufügen</summary>
        <form action={createPerson} className="mt-4 space-y-4">
          <PersonFields />
          <SubmitButton>Speichern</SubmitButton>
        </form>
      </details>
    </div>
  );
}
