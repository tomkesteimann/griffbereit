/**
 * Übe-Nachweis per Mikrofon: erkennt nur, OB gespielt wird (Lautstärke), nicht WAS.
 * Das Audio wird ausschließlich hier im Browser ausgewertet, nichts wird gespeichert oder hochgeladen.
 */
import { MIC } from '../config/app';
import { getAudioContext, setAudioSessionType } from './context';

export type MicErrorKind = 'denied' | 'unsupported' | 'insecure' | 'unknown';

export class MicError extends Error {
  kind: MicErrorKind;
  constructor(kind: MicErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

export function rmsToDb(rms: number) {
  return rms > 0 ? Math.max(-100, 20 * Math.log10(rms)) : -100;
}

export class MicActivityDetector {
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private buf: Float32Array<ArrayBuffer> | null = null;
  private timer: number | null = null;
  private window: boolean[] = [];
  private lastActiveAt = 0;

  /** Aktuelle Lautstärke in dBFS. */
  levelDb = -100;
  active = false;
  activeMs = 0;
  counting = false;
  threshold: number;
  onFrame?: (d: { db: number; active: boolean; activeMs: number }) => void;

  constructor(thresholdDb: number = MIC.defaultThresholdDb) {
    this.threshold = thresholdDb;
  }

  static isSupported() {
    return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  }

  async start() {
    if (!window.isSecureContext) throw new MicError('insecure', 'Mikrofon geht nur über HTTPS.');
    if (!MicActivityDetector.isSupported()) throw new MicError('unsupported', 'Dieser Browser unterstützt kein Mikrofon.');
    setAudioSessionType('play-and-record');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          // Echo-Unterdrückung filtert das eigene Metronom heraus.
          echoCancellation: true,
          // Rauschunterdrückung würde gehaltene Töne „wegputzen“, darum aus.
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } catch (e) {
      setAudioSessionType('auto');
      const name = (e as DOMException)?.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        throw new MicError('denied', 'Mikrofon-Zugriff wurde nicht erlaubt.');
      }
      throw new MicError('unknown', (e as Error)?.message ?? 'Mikrofon-Fehler');
    }
    const ctx = getAudioContext();
    if (ctx.state !== 'running') await ctx.resume().catch(() => undefined);
    this.source = ctx.createMediaStreamSource(this.stream);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.buf = new Float32Array(new ArrayBuffer(this.analyser.fftSize * 4));
    this.source.connect(this.analyser);
    this.timer = window.setInterval(() => this.frame(), MIC.frameMs);
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.source?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.source = null;
    this.analyser = null;
    setAudioSessionType('auto');
  }

  private frame() {
    if (!this.analyser || !this.buf) return;
    this.analyser.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i];
    const db = rmsToDb(Math.sqrt(sum / this.buf.length));
    this.levelDb = db;

    this.window.push(db > this.threshold);
    if (this.window.length > MIC.framesPerWindow) this.window.shift();
    const loudFrames = this.window.filter(Boolean).length;
    const t = performance.now();
    if (loudFrames >= MIC.minActiveFramesPerWindow) this.lastActiveAt = t;
    this.active = t - this.lastActiveAt <= MIC.hangoverMs && this.lastActiveAt > 0;
    if (this.active && this.counting) this.activeMs += MIC.frameMs;
    this.onFrame?.({ db, active: this.active, activeMs: this.activeMs });
  }

  /** Misst für eine Weile die Lautstärke (für die Kalibrierung). */
  measure(durationMs: number, onProgress?: (ratio: number, db: number) => void): Promise<number[]> {
    return new Promise((resolve) => {
      const values: number[] = [];
      const started = performance.now();
      const prev = this.onFrame;
      this.onFrame = (d) => {
        values.push(d.db);
        const ratio = Math.min(1, (performance.now() - started) / durationMs);
        onProgress?.(ratio, d.db);
        if (ratio >= 1) {
          this.onFrame = prev;
          resolve(values);
        }
      };
    });
  }
}

function percentile(values: number[], p: number) {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
}

/**
 * Schwelle aus Stille und Spielen ableiten:
 * deutlich über dem Grundrauschen, aber unter dem typischen Spielpegel.
 */
export function deriveThreshold(silence: number[], playing: number[]) {
  const noise = percentile(silence, 0.9);
  const play = percentile(playing, 0.5);
  const gap = play - noise;
  const threshold = noise + Math.max(6, gap * 0.35);
  return {
    noise,
    play,
    threshold: Math.min(threshold, play - 3),
    /** Zu wenig Abstand = Kalibrierung unsicher (zu leise gespielt oder zu laute Umgebung). */
    reliable: gap >= 10,
  };
}
