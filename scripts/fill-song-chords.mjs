// Berechnet das Feld "chords" jedes Songs aus seinen Abschnitten und schreibt es zurück.
// Aufruf: npm run songs:chords
// Optionale Abschnitte und "N.C." (kein Akkord) zählen nicht mit.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../src/content/songs.json', import.meta.url));
const raw = readFileSync(file, 'utf8');
const songs = JSON.parse(raw);

function chordsOf(song) {
  const seen = [];
  for (const key of song.form) {
    const section = song.sections[key];
    if (!section || section.optional) continue;
    for (const line of section.lines) {
      for (const token of line.split(/[|\s]+/)) {
        const t = token.trim();
        if (!t || t === 'N.C.' || t === '%' || t === '/') continue;
        if (!seen.includes(t)) seen.push(t);
      }
    }
  }
  return seen;
}

let i = 0;
const out = raw.replace(/"chords": \[[^\]]*\]/g, () => {
  const song = songs[i++];
  return `"chords": ${JSON.stringify(chordsOf(song)).replace(/,/g, ', ')}`;
});

if (i !== songs.length) {
  console.error(`Erwartet ${songs.length} chords-Felder, gefunden ${i}.`);
  process.exit(1);
}
writeFileSync(file, out);
console.log(`Akkordlisten für ${songs.length} Songs aktualisiert.`);
