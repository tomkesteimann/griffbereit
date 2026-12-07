/**
 * Kleine Klangerzeugung: Akkorde zum Anhören auf den Lernkarten und Erfolgsklänge.
 * Kein Sample-Download nötig, alles wird live erzeugt.
 */
import { chordData } from '../content';
import type { InstrumentId } from '../content/types';
import { midiToFreq, noteNameToMidi, parseFrets, pianoVoicing } from '../domain/music';
import { getAudioContext } from './context';

function pluck(ctx: AudioContext, out: AudioNode, freq: number, time: number, duration: number, bright = 1) {
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  osc.type = 'triangle';
  osc2.type = 'sawtooth';
  osc.frequency.value = freq;
  osc2.frequency.value = freq * 1.002;
  const g2 = ctx.createGain();
  g2.gain.value = 0.15 * bright;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(8000, freq * 8 * bright), time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.5), time + duration * 0.6);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.exponentialRampToValueAtTime(0.35, time + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  osc.connect(filter);
  osc2.connect(g2).connect(filter);
  filter.connect(env).connect(out);
  osc.start(time);
  osc2.start(time);
  osc.stop(time + duration + 0.05);
  osc2.stop(time + duration + 0.05);
}

function pianoNote(ctx: AudioContext, out: AudioNode, freq: number, time: number, duration: number) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.exponentialRampToValueAtTime(0.3, time + 0.006);
  env.gain.exponentialRampToValueAtTime(0.08, time + 0.4);
  env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  env.connect(out);
  [1, 2, 3].forEach((h, i) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * h;
    const g = ctx.createGain();
    g.gain.value = [1, 0.35, 0.12][i];
    o.connect(g).connect(env);
    o.start(time);
    o.stop(time + duration + 0.05);
  });
}

export function chordMidi(chord: string, instrument: InstrumentId, inversion = 0): number[] {
  if (instrument === 'piano') {
    const v = pianoVoicing(chord, chordData, inversion);
    return v ? [v.left, ...v.right] : [];
  }
  const shape = chordData[instrument][chord] ?? chordData[instrument][chord.split('/')[0]];
  if (!shape) return [];
  const tuning = chordData.tunings[instrument].map(noteNameToMidi);
  return parseFrets(shape.frets)
    .map((f, i) => (f === null ? null : tuning[i] + f))
    .filter((m): m is number => m !== null);
}

/** Spielt einen Akkord einmal an: Saiteninstrumente geschrummt, Klavier als Block. */
export function playChord(chord: string, instrument: InstrumentId, inversion = 0) {
  const ctx = getAudioContext();
  const out = ctx.createGain();
  out.gain.value = 0.7;
  out.connect(ctx.destination);
  const notes = chordMidi(chord, instrument, inversion);
  const t = ctx.currentTime + 0.02;
  notes.forEach((m, i) => {
    if (instrument === 'piano') pianoNote(ctx, out, midiToFreq(m), t + i * 0.008, 2.2);
    else pluck(ctx, out, midiToFreq(m), t + i * 0.028, 2.4, instrument === 'ukulele' ? 0.8 : 1);
  });
  window.setTimeout(() => out.disconnect(), 3000);
}

/** Kurzer, freundlicher Erfolgsklang. */
export function playSuccess(kind: 'small' | 'big' = 'small') {
  const ctx = getAudioContext();
  const out = ctx.createGain();
  out.gain.value = 0.45;
  out.connect(ctx.destination);
  const t = ctx.currentTime + 0.02;
  const seq = kind === 'big' ? [72, 76, 79, 84, 88] : [76, 83];
  seq.forEach((m, i) => pianoNote(ctx, out, midiToFreq(m), t + i * (kind === 'big' ? 0.09 : 0.08), 0.9));
  window.setTimeout(() => out.disconnect(), 2000);
}

export function playTap() {
  const ctx = getAudioContext();
  const out = ctx.createGain();
  out.gain.value = 0.25;
  out.connect(ctx.destination);
  pluck(ctx, out, 880, ctx.currentTime + 0.005, 0.12, 0.6);
  window.setTimeout(() => out.disconnect(), 400);
}
