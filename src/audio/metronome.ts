/**
 * Präzises Metronom mit Web Audio API (Look-ahead-Scheduler).
 * Die Klicks werden im Voraus auf der Audio-Uhr geplant, die UI bekommt passende Callbacks.
 */
import { getAudioContext } from './context';

export interface Tick {
  /** Laufender Schlag seit Start (inkl. Einzähler). */
  beat: number;
  /** Schlag im Takt (0-basiert). */
  beatInBar: number;
  /** Takt seit Ende des Einzählers (negativ während des Einzählers). */
  bar: number;
  /** Unterteilung innerhalb des Schlags (0-basiert). */
  sub: number;
  /** Laufende Unterteilung seit Ende des Einzählers (negativ im Einzähler). */
  slot: number;
  countIn: boolean;
}

export interface MetronomeOptions {
  bpm: number;
  beatsPerBar: number;
  /** Unterteilungen pro Schlag für Muster-Anzeigen (z. B. 2 für Achtel). */
  subdivisions?: number;
  /** Einzähler in Takten. */
  countInBars?: number;
  /** Klick hörbar? */
  audible?: boolean;
  volume?: number;
  onTick?: (t: Tick) => void;
}

export class Metronome {
  private opts: Required<Omit<MetronomeOptions, 'onTick'>> & { onTick?: (t: Tick) => void };
  private timer: number | null = null;
  private nextTime = 0;
  private counter = 0; // in Unterteilungen
  private uiTimeouts: number[] = [];
  private gain: GainNode | null = null;
  running = false;

  constructor(options: MetronomeOptions) {
    this.opts = {
      subdivisions: 1,
      countInBars: 1,
      audible: true,
      volume: 0.8,
      ...options,
    };
  }

  setBpm(bpm: number) {
    this.opts.bpm = Math.max(30, Math.min(240, bpm));
  }

  setAudible(audible: boolean) {
    this.opts.audible = audible;
  }

  start() {
    const ctx = getAudioContext();
    this.gain = ctx.createGain();
    this.gain.gain.value = this.opts.volume;
    this.gain.connect(ctx.destination);
    this.counter = 0;
    this.nextTime = ctx.currentTime + 0.1;
    this.running = true;
    this.schedule();
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stop() {
    this.running = false;
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.uiTimeouts.forEach((t) => window.clearTimeout(t));
    this.uiTimeouts = [];
    this.gain?.disconnect();
    this.gain = null;
  }

  private schedule() {
    const ctx = getAudioContext();
    const { bpm, subdivisions, beatsPerBar, countInBars } = this.opts;
    const subDur = 60 / bpm / subdivisions;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const sub = this.counter % subdivisions;
      const beat = Math.floor(this.counter / subdivisions);
      const beatInBar = beat % beatsPerBar;
      const countInBeats = countInBars * beatsPerBar;
      const tick: Tick = {
        beat,
        beatInBar,
        bar: Math.floor((beat - countInBeats) / beatsPerBar),
        sub,
        slot: this.counter - countInBeats * subdivisions,
        countIn: beat < countInBeats,
      };
      if (sub === 0 && this.opts.audible) this.click(this.nextTime, beatInBar === 0, tick.countIn);
      const delay = Math.max(0, (this.nextTime - ctx.currentTime) * 1000);
      const id = window.setTimeout(() => {
        this.uiTimeouts = this.uiTimeouts.filter((t) => t !== id);
        if (this.running) this.opts.onTick?.(tick);
      }, delay);
      this.uiTimeouts.push(id);
      this.nextTime += subDur;
      this.counter++;
    }
  }

  private click(time: number, accent: boolean, countIn: boolean) {
    const ctx = getAudioContext();
    if (!this.gain) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = accent ? (countIn ? 1760 : 1568) : 1046;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(accent ? 1 : 0.6, time + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    osc.connect(env).connect(this.gain);
    osc.start(time);
    osc.stop(time + 0.06);
  }
}
