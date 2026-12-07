# Griffbereit

Üben wie ein Spiel: kurze tägliche Einheiten für Gitarre, Ukulele und Klavier. Jeder neue Akkord schaltet echte Songs frei.
Web-App (PWA), läuft offline und lässt sich auf dem Homescreen installieren. Alle Daten bleiben auf dem Gerät.

Der Name ist ein Arbeitstitel und steht an einer einzigen Stelle: `src/config/app.ts` (`APP_NAME`). Dort stehen auch alle Spielregeln (XP, Streak-Minimum, Wiederholungsabstände).

## Lokal starten

Voraussetzung: Node.js 20 oder neuer.

```bash
npm install
```

```bash
npm run dev
```

Dann <http://localhost:5173> öffnen. Weitere Befehle:

| Befehl | Was passiert |
|---|---|
| `npm test` | Prüft Logik **und** Inhalte (Tippfehler in Songs, fehlende Griffe, Song-Karten ohne passenden Song) |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run preview` | Den Build lokal ansehen (inkl. Service Worker) |
| `npm run songs:chords` | Berechnet das Feld `chords` jedes Songs aus seinen Zeilen neu |
| `npm run songs:checklist` | Erzeugt `docs/akkorde-pruefen.md` |
| `npm run icons` | Erzeugt die App-Icons aus `public/icon-source.svg` |

## Auf dem iPhone testen

Das Mikrofon funktioniert in Safari nur über HTTPS. Zwei Wege:

1. **Im WLAN:** `npm run dev:https` starten, auf dem iPhone die angezeigte `https://192.168.…:5173`-Adresse öffnen und die Zertifikatswarnung bestätigen (Details › Website besuchen). Gut zum schnellen Testen, aber kein echter Offline-/Installationstest.
2. **Online (empfohlen):** veröffentlichen (siehe unten), dann in Safari öffnen › Teilen › „Zum Home-Bildschirm“.

Gut zu wissen für iOS:
- Als installierte App fragt iOS die Mikrofon-Erlaubnis oft bei jedem neuen Start erneut. Das ist normal.
- Safari löscht Daten von Websites, die 7 Tage nicht benutzt wurden. Installierte Homescreen-Apps sind davon ausgenommen – deshalb installieren und ab und zu ein Backup exportieren (Profil › Backup exportieren).
- Mikrofon-Erkennung und Metronom gleichzeitig: Die App nutzt Echo-Unterdrückung, damit der eigene Klick nicht als Spielen zählt. Falls das Metronom bei aktivem Mikrofon leiser klingt, ist das das iOS-Audioverhalten.

## Kostenlos online stellen

### Variante A: GitHub Pages (so ist es eingerichtet)

Die App läuft unter **<https://tomkesteimann.github.io/griffbereit/>**.

Neue Version veröffentlichen:

```bash
npm run deploy
```

Das führt die Tests aus, baut die App und schiebt den Ordner `dist` auf den Branch `gh-pages`. GitHub Pages liefert diesen Branch aus (Settings › Pages › Source: „Deploy from a branch“, `gh-pages`, `/`). Nach ein bis zwei Minuten ist die neue Version online; die installierte App holt sich das Update beim nächsten Öffnen.

GitHub Pages ist im kostenlosen Plan nur für **öffentliche** Repositories verfügbar. Liedtexte sind nicht enthalten, aber der Code und die Songdatenbank sind für alle sichtbar.

Später automatisch bei jedem Push veröffentlichen: Dafür braucht der GitHub-Login auf dem Rechner die Berechtigung für Workflows (`gh auth refresh -h github.com -s workflow`). Dann kann ein GitHub-Actions-Workflow das Deployment übernehmen.

### Variante B: Netlify

1. Auf <https://app.netlify.com> „Add new site › Import an existing project“ und das GitHub-Repository wählen (geht auch mit privaten Repos).
2. Build-Einstellungen kommen aus `netlify.toml` (`npm run build`, Ordner `dist`).
3. Ohne GitHub: `npm run build` und den Ordner `dist` per Drag & Drop auf <https://app.netlify.com/drop> ziehen.

## Inhalte bearbeiten

Alle Inhalte sind JSON-Dateien in `src/content/`:

- `songs.json` – Songdatenbank. Pro Song: Titel, Künstler*in, Jahr, Genres, Tonart, Kapo, Tempo, Schlagmuster, Chart-Flag, optional Spotify-/YouTube-Link, Abschnitte und Ablauf (`form`).
  Eine Zeile in einem Abschnitt entspricht einer Textzeile im Song: `"G | D | Em C"` = drei Takte, im dritten wechselt es mitten im Takt.
  **Keine Liedtexte eintragen.** Eigene Stichworte notiert man in der App unter einer Zeile – die bleiben lokal auf dem Gerät.
  `"incomplete": true` blendet einen Song als „in Arbeit“ ein, ohne ihn freizuschalten. `"optional": true` an einem Abschnitt nimmt dessen Akkorde aus den Voraussetzungen.
- `chords.json` – Griffbilder für Gitarre und Ukulele (Bünde tief → hoch, `x` = stumm), Akkordtypen fürs Klavier, Vereinfachungen (Em7 → Em) und Ersatzakkorde (F → Fmaj7).
- `paths/*.json` – Lernpfade pro Instrument: Abschnitte → Einheiten → Karten (`info`, `learnChord`, `changeDrill`, `changesPerMinute`, `pattern`, `songSection`).
- `patterns.json` – Schlag- und Begleitmuster.

Nach Änderungen: `npm run songs:chords` und `npm test`.

Offene Akkord-Prüfungen stehen in [docs/akkorde-pruefen.md](docs/akkorde-pruefen.md).

## Test-Modus

Im Profil 5× auf die Versionsnummer tippen. Das Entwicklerpanel kann Tage vorspulen, XP vergeben, Streaks simulieren, die nächste Einheit abschließen und alles zurücksetzen.

## Aufbau

```
src/
  config/app.ts        Name, Farben, Spielregeln
  content/             JSON-Inhalte + Typen + Inhaltstests
  domain/              Reine Logik mit Tests: XP, Level, Streak + Freezes, Wiederholungen,
                       Freischaltung, Einstufung, tägliche Session, Musiktheorie
  audio/               Metronom, Akkordklänge, Mikrofon-Erkennung (nur Lautstärke)
  data/                Speicher (IndexedDB) hinter einer austauschbaren Schnittstelle, Backup
  state/store.ts       App-Zustand
  features/            Screens: Onboarding, Heute, Pfad, Einheiten, Songbuch, Fortschritt, Profil, Dev
  ui/                  Design-Bausteine, Maskottchen, Akkorddiagramme
```

Alles, was passiert, wird als Ereignis gespeichert (geübt, Einheit fertig, Song bewertet …). XP, Level, Streak und Freischaltungen werden daraus berechnet. Das macht späteren Sync einfach und den Test-Modus zuverlässig.

## Vorbereitet für später

- **Login & Sync:** `src/data/repository.ts` ist eine Schnittstelle; ein Supabase-Adapter kann die Ereignisliste synchronisieren. Profile haben bereits eine UUID.
- **Weitere Instrumente:** Instrumente sind eine Liste mit eigenem Pfad (`src/content/paths`). Bass oder Melodieinstrumente bekommen eigene Kartentypen.
- **Eigene Songs:** Songs sind reine Daten; eigene Songs können später im gleichen Format lokal gespeichert werden.
- **Stimmgerät, Push-Erinnerungen, Freund*innen & Ligen:** Mikrofon-Pipeline und Ereignis-Log sind die Grundlage dafür.

## Datenschutz

Kein Login, kein Tracking, keine Server. Das Mikrofon wird nur im Browser ausgewertet (Lautstärke, keine Aufnahme, kein Upload). Daten liegen in IndexedDB auf dem Gerät und lassen sich als JSON exportieren.
