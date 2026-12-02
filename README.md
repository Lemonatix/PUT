# PUT – Plan ur time

Persönlicher Planer für Uni, Hobbys und Freunde – alles in einem Kalender.

## Stand

- Wochen-/Monats-/Tagesansicht mit Farben pro Kategorie (Uni, Lernen, Hobby, Freunde, Sonstiges)
- TUMonline-Kalender (oder jeder andere ICS/webcal-Link) importieren und abgleichen
- Datenmodell für Semester, Fächer, Themen (Selbsteinschätzung), Hobbys und Geburtstage

## Lokal starten

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev
```

Dann <http://localhost:3000> öffnen.

## TUMonline-Kalender verbinden

1. In TUMonline: *Mein Kalender → Exportieren* → Abo-Link kopieren
2. In PUT: *Einstellungen → Kalender verbinden* → Link einfügen → *Hinzufügen*

## Technik

Next.js (App Router, TypeScript), Tailwind CSS, Prisma (lokal SQLite), FullCalendar, ical.js.
