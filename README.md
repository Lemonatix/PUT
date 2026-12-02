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

Voraussetzung: eine Postgres-Datenbank, z. B. ein eigener `dev`-Branch bei [Neon](https://neon.tech).

```bash
npm install
cp .env.example .env   # DATABASE_URL, APP_PASSWORD und SESSION_SECRET eintragen
npx prisma migrate dev
npm run dev
```

Dann <http://localhost:3000> öffnen und mit `APP_PASSWORD` anmelden.

## Online stellen (Vercel + IONOS-Subdomain)

PUT läuft auf Vercel; die Subdomain `put.mika-riesterer.de` bei IONOS zeigt per DNS dorthin.
IONOS Webhosting kann selbst kein Node.js ausführen.

1. **Vercel:** Auf <https://vercel.com> mit GitHub anmelden → *Add New → Project* → Repository `PUT` importieren.
2. **Datenbank:** Im Vercel-Projekt *Storage → Create Database → Neon (Postgres)* → mit dem Projekt verbinden.
   Vercel setzt `DATABASE_URL` dann automatisch.
3. **Umgebungsvariablen** (*Settings → Environment Variables*):
   - `APP_PASSWORD` – dein Login-Passwort
   - `SESSION_SECRET` – zufälliger Schlüssel, z. B. Ausgabe von `openssl rand -base64 32`
4. **Deploy** auslösen. Der Build führt `prisma migrate deploy` aus und legt die Tabellen an.
5. **Domain:** Vercel-Projekt → *Settings → Domains* → `put.mika-riesterer.de` hinzufügen.
6. **DNS bei IONOS:** *Domains & SSL → mika-riesterer.de → DNS* → Eintrag für `put`:
   Typ **CNAME**, Wert **den Wert, den Vercel unter Domains anzeigt** (meist `cname.vercel-dns.com`).
   Falls IONOS die Subdomain auf Webspace zeigen lässt, diese Zuordnung vorher lösen.
7. Nach ein paar Minuten ist PUT unter <https://put.mika-riesterer.de> erreichbar (HTTPS macht Vercel).

Auf dem iPhone: Seite in Safari öffnen → Teilen → *Zum Home-Bildschirm*.

## TUMonline-Kalender verbinden

1. In TUMonline: *Mein Kalender → Exportieren* → Abo-Link kopieren
2. In PUT: *Einstellungen → Kalender verbinden* → Link einfügen → *Hinzufügen*

## Technik

Next.js (App Router, TypeScript), Tailwind CSS, Prisma + Postgres, FullCalendar, ical.js.
Zugriff ist per Passwort geschützt (signiertes Cookie, 90 Tage gültig).
