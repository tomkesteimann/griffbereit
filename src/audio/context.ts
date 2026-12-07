/**
 * Ein gemeinsamer AudioContext für Metronom, Klänge und Mikrofon.
 * iOS erlaubt Audio erst nach einer Berührung – deshalb rufen alle Start-Buttons unlockAudio() auf.
 */

let ctx: AudioContext | null = null;

type AudioSessionType = 'auto' | 'playback' | 'play-and-record' | 'ambient' | 'transient' | 'transient-solo';
interface NavigatorWithAudioSession extends Navigator {
  audioSession?: { type: AudioSessionType };
}

export function getAudioContext(): AudioContext {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor({ latencyHint: 'interactive' });
  }
  return ctx;
}

/** Muss direkt in einem Klick-/Touch-Handler aufgerufen werden. */
export async function unlockAudio(): Promise<AudioContext> {
  const c = getAudioContext();
  if (c.state !== 'running') {
    try {
      await c.resume();
    } catch {
      /* ignorieren, nächster Versuch beim nächsten Tippen */
    }
  }
  // iOS: ein stiller Puffer „weckt“ die Audio-Ausgabe zuverlässig.
  const buffer = c.createBuffer(1, 1, 22050);
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.connect(c.destination);
  src.start(0);
  return c;
}

/** Safari 17+: sagt dem System, ob gleichzeitig aufgenommen wird. */
export function setAudioSessionType(type: AudioSessionType) {
  const nav = navigator as NavigatorWithAudioSession;
  try {
    if (nav.audioSession) nav.audioSession.type = type;
  } catch {
    /* nicht unterstützt */
  }
}
