// Erzeugt docs/akkorde-pruefen.md: alle Songs mit ungeprüften Akkorden, unsicherste zuerst.
// Aufruf: npm run songs:checklist
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const songs = JSON.parse(readFileSync(fileURLToPath(new URL('../src/content/songs.json', import.meta.url)), 'utf8'));
const order = { niedrig: 0, mittel: 1, hoch: 2 };
const open = songs
  .filter((s) => !s.verified)
  .sort((a, b) => (a.incomplete === b.incomplete ? 0 : a.incomplete ? -1 : 1) || order[a.confidence] - order[b.confidence] || a.title.localeCompare(b.title, 'de'));

const lines = [
  '# Akkorde prüfen',
  '',
  'Alle Akkordangaben sind ungeprüft. Wenn ein Song stimmt, setz in `src/content/songs.json` bei ihm `"verified": true`.',
  'Falsche Zeilen korrigierst du direkt im Abschnitt (eine Zeile = eine Textzeile, Takte mit `|` trennen).',
  'Danach `npm run songs:chords` (aktualisiert die Akkordlisten) und `npm test` (prüft auf Tippfehler).',
  '',
  `Offen: ${open.length} von ${songs.length} Songs. Reihenfolge: fehlende Akkordblätter, dann unsicher → sicher.`,
  '',
  '| | Song | Künstler*in | Sicherheit | Kapo | Akkorde | Hinweis |',
  '|---|---|---|---|---|---|---|',
];
for (const s of open) {
  const mark = s.incomplete ? '✏️ fehlt' : '☐';
  const note = (s.note ?? '').replace(/\|/g, '/');
  lines.push(`| ${mark} | ${s.title} | ${s.artist} | ${s.confidence} | ${s.capo || '–'} | ${s.chords.join(' ') || '–'} | ${note} |`);
}
lines.push('', '## Quellen der recherchierten Songs', '');
for (const s of open.filter((x) => x.sources?.length)) {
  lines.push(`- **${s.title}**: ${s.sources.join(' · ')}`);
}
writeFileSync(fileURLToPath(new URL('../docs/akkorde-pruefen.md', import.meta.url)), lines.join('\n') + '\n');
console.log(`docs/akkorde-pruefen.md mit ${open.length} Songs geschrieben.`);
