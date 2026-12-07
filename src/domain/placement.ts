/**
 * Einstufung: Welche Einheiten darf jemand überspringen, der schon Akkorde kann?
 * Regel: Eine Einheit mit Akkorden wird übersprungen, wenn alle ihre Akkorde bekannt sind.
 * Übungs-Einheiten ohne neue Akkorde werden übersprungen, wenn der Abschnitt für diese Erfahrung
 * überspringbar ist und alle Akkord-Einheiten des Abschnitts bekannt sind.
 */
import { paths } from '../content';
import type { Experience, InstrumentId } from '../content/types';

export function unitsToSkip(instrument: InstrumentId, known: Set<string>, experience: Experience): string[] {
  const skip: string[] = [];
  for (const section of paths[instrument].sections) {
    const teaching = section.units.filter((u) => u.teaches.length > 0);
    const allKnown = teaching.every((u) => u.teaches.every((c) => known.has(c)));
    const sectionSkippable = section.skippableFor.includes(experience) && allKnown;
    for (const unit of section.units) {
      if (unit.teaches.length > 0 && unit.teaches.every((c) => known.has(c))) skip.push(unit.id);
      else if (unit.teaches.length === 0 && sectionSkippable) skip.push(unit.id);
    }
  }
  return skip;
}

/** Alle Einheiten vor einem Abschnitt (für „Abschnitt überspringen“ im Pfad). */
export function unitsBeforeSection(instrument: InstrumentId, sectionId: string): string[] {
  const out: string[] = [];
  for (const section of paths[instrument].sections) {
    if (section.id === sectionId) break;
    section.units.forEach((u) => out.push(u.id));
  }
  return out;
}
