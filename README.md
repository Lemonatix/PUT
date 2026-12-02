# PUT – Plan ur time

Persönlicher Planer für Uni, Hobbys und Freunde – alles in einem Kalender.

## Stand

- Wochen-/Monats-/Tagesansicht mit Farben pro Kategorie (Uni, Lernen, Hobby, Freunde, Sonstiges)
- TUMonline-Kalender (oder jeder andere ICS/webcal-Link) importieren und abgleichen
- Uni: Semester und Fächer (ECTS, Farbe, Prüfungstermin) verwalten; Termine aus TUMonline werden über einen
  Suchtext (z. B. Modulnummer) automatisch dem Fach zugeordnet
- Themen pro Fach mit Selbsteinschätzung (1–5) und Gewicht → Fortschritt, Lernmethode pro Thema und
  „Als Nächstes lernen“; Prüfungen erscheinen im Kalender
- Hobbys: aktuelles Niveau und Ziel (1–10) → empfohlene Übungszeit pro Woche; feste Trainings
  (z. B. Verein) wiederholen sich wöchentlich im Kalender
- Automatische Planung: verteilt Lernblöcke (mit Thema und Lernmethode) und Übungszeit für Hobbys auf die freien
  Lücken der nächsten Tage – um Vorlesungen, Trainings und Termine herum; Fächer mit naher Prüfung haben Vorrang,
  Warnung, wenn die Zeit bis zur Prüfung nicht reicht. Tageslimit, Blocklänge, Pausen und lernfreie Tage einstellbar
- Freunde: Geburtstage (Jahr optional) erscheinen jährlich im Kalender, mit Erinnerung auf der Startseite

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
