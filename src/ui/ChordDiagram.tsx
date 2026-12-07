/**
 * Akkorddiagramme als SVG, erzeugt aus den Daten in chords.json:
 * Griffbrett für Gitarre/Ukulele, Tastatur fürs Klavier.
 */
import { chordData } from '../content';
import type { InstrumentId } from '../content/types';
import { displayChord, midiToName, parseFrets, pianoVoicing } from '../domain/music';
import { useSettings } from '../state/store';

type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, number> = { sm: 74, md: 112, lg: 190 };

export function ChordDiagram({
  chord,
  instrument,
  size = 'md',
  inversion = 0,
  showName = true,
  dim = false,
}: {
  chord: string;
  instrument: InstrumentId;
  size?: Size;
  inversion?: number;
  showName?: boolean;
  dim?: boolean;
}) {
  const { notation } = useSettings();
  return (
    <div className="chord-diagram" style={{ opacity: dim ? 0.45 : 1 }}>
      {instrument === 'piano' ? (
        <PianoDiagram chord={chord} width={SIZES[size] * (size === 'lg' ? 1.6 : 1.5)} inversion={inversion} showFingers={size !== 'sm'} />
      ) : (
        <FrettedDiagram chord={chord} instrument={instrument} width={SIZES[size]} showFingers={size !== 'sm'} />
      )}
      {showName && <span className="chord-diagram__name" style={{ fontSize: size === 'lg' ? 26 : size === 'sm' ? 15 : 18 }}>{displayChord(chord, notation)}</span>}
    </div>
  );
}

function FrettedDiagram({
  chord,
  instrument,
  width,
  showFingers,
}: {
  chord: string;
  instrument: 'guitar' | 'ukulele';
  width: number;
  showFingers: boolean;
}) {
  const shape = chordData[instrument][chord] ?? chordData[instrument][chord.split('/')[0]];
  const strings = chordData.tunings[instrument].length;
  const padX = width * 0.14;
  const top = width * 0.22;
  const fretH = width * 0.22;
  const frets = 4;
  const gridW = width - padX * 2;
  const stringGap = gridW / (strings - 1);
  const height = top + fretH * frets + width * 0.08;
  const dotR = Math.min(stringGap * 0.38, fretH * 0.36);

  if (!shape) {
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <rect x={padX} y={top} width={gridW} height={fretH * frets} rx="6" fill="var(--surface-2)" />
        <text x={width / 2} y={top + fretH * 2} textAnchor="middle" fontSize={width * 0.1} fill="var(--ink-3)">
          Griff folgt
        </text>
      </svg>
    );
  }

  const values = parseFrets(shape.frets);
  const fingers = shape.fingers.split('');
  const fretted = values.filter((v): v is number => v !== null && v > 0);
  const maxFret = fretted.length ? Math.max(...fretted) : 0;
  const base = maxFret > 4 ? Math.min(...fretted) : 1;
  const xOf = (i: number) => padX + i * stringGap;
  const yOf = (f: number) => top + (f - base + 0.5) * fretH;

  let barre: { from: number; to: number; fret: number } | null = null;
  if (shape.barre) {
    const idx = values.map((v, i) => (v === shape.barre && fingers[i] === '1' ? i : -1)).filter((i) => i >= 0);
    if (idx.length >= 2) barre = { from: Math.min(...idx), to: Math.max(...idx), fret: shape.barre };
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Griffbild ${chord}`}>
      {/* Bundstäbchen */}
      {Array.from({ length: frets + 1 }, (_, i) => (
        <line
          key={`f${i}`}
          x1={padX}
          x2={width - padX}
          y1={top + i * fretH}
          y2={top + i * fretH}
          stroke={i === 0 && base === 1 ? 'var(--ink)' : 'var(--line-strong)'}
          strokeWidth={i === 0 && base === 1 ? width * 0.04 : 1.6}
          strokeLinecap="round"
        />
      ))}
      {/* Saiten */}
      {Array.from({ length: strings }, (_, i) => (
        <line
          key={`s${i}`}
          x1={xOf(i)}
          x2={xOf(i)}
          y1={top}
          y2={top + frets * fretH}
          stroke="var(--ink-2)"
          strokeWidth={instrument === 'guitar' ? 1.2 + (strings - 1 - i) * 0.25 : 1.5}
        />
      ))}
      {base > 1 && (
        <text x={padX - width * 0.06} y={top + fretH * 0.62} textAnchor="end" fontSize={width * 0.11} fontWeight="700" fill="var(--ink-2)">
          {base}
        </text>
      )}
      {/* Leer / stumm */}
      {values.map((v, i) =>
        v === null ? (
          <g key={`m${i}`} stroke="var(--ink-3)" strokeWidth={width * 0.022} strokeLinecap="round">
            <line x1={xOf(i) - dotR * 0.55} x2={xOf(i) + dotR * 0.55} y1={top - width * 0.11 - dotR * 0.55} y2={top - width * 0.11 + dotR * 0.55} />
            <line x1={xOf(i) + dotR * 0.55} x2={xOf(i) - dotR * 0.55} y1={top - width * 0.11 - dotR * 0.55} y2={top - width * 0.11 + dotR * 0.55} />
          </g>
        ) : v === 0 ? (
          <circle key={`o${i}`} cx={xOf(i)} cy={top - width * 0.11} r={dotR * 0.6} fill="none" stroke="var(--ink-2)" strokeWidth={width * 0.02} />
        ) : null,
      )}
      {barre && (
        <rect
          x={xOf(barre.from) - dotR}
          y={yOf(barre.fret) - dotR}
          width={xOf(barre.to) - xOf(barre.from) + dotR * 2}
          height={dotR * 2}
          rx={dotR}
          fill="var(--accent)"
        />
      )}
      {values.map((v, i) =>
        v && v > 0 && !(barre && v === barre.fret && i >= barre.from && i <= barre.to && fingers[i] === '1') ? (
          <g key={`d${i}`}>
            <circle cx={xOf(i)} cy={yOf(v)} r={dotR} fill="var(--accent)" />
            {showFingers && fingers[i] !== '0' && (
              <text x={xOf(i)} y={yOf(v) + dotR * 0.38} textAnchor="middle" fontSize={dotR * 1.1} fontWeight="800" fill="#fff">
                {fingers[i]}
              </text>
            )}
          </g>
        ) : null,
      )}
      {barre && showFingers && (
        <text x={xOf(barre.from)} y={yOf(barre.fret) + dotR * 0.38} textAnchor="middle" fontSize={dotR * 1.1} fontWeight="800" fill="#fff">
          1
        </text>
      )}
    </svg>
  );
}

const BLACK = new Set([1, 3, 6, 8, 10]);

function PianoDiagram({
  chord,
  width,
  inversion,
  showFingers,
}: {
  chord: string;
  width: number;
  inversion: number;
  showFingers: boolean;
}) {
  const v = pianoVoicing(chord, chordData, inversion);
  if (!v) return null;
  const startMidi = Math.floor(Math.min(...v.right) / 12) * 12;
  const span = Math.max(...v.right) - startMidi >= 12 ? 24 : 12;
  const whites: number[] = [];
  for (let m = startMidi; m < startMidi + span; m++) if (!BLACK.has(m % 12)) whites.push(m);
  const ww = width / whites.length;
  const wh = ww * (span === 24 ? 4.2 : 3.6);
  const bw = ww * 0.62;
  const bh = wh * 0.6;
  const height = wh + (showFingers ? ww * 0.9 : 4);
  const pressed = new Map(v.right.map((m, i) => [m, v.fingers[i]]));
  const whiteX = (m: number) => whites.indexOf(m) * ww;
  const blackX = (m: number) => whiteX(m - 1) + ww - bw / 2;

  return (
    <div className="stack gap-4" style={{ alignItems: 'center' }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Tastatur ${chord}`}>
        {whites.map((m) => (
          <g key={m}>
            <rect
              x={whiteX(m) + 1}
              y={1}
              width={ww - 2}
              height={wh - 2}
              rx={ww * 0.16}
              fill={pressed.has(m) ? 'var(--accent)' : 'var(--surface)'}
              stroke="var(--line-strong)"
              strokeWidth="1.5"
            />
            {m % 12 === 0 && !pressed.has(m) && (
              <text x={whiteX(m) + ww / 2} y={wh - ww * 0.3} textAnchor="middle" fontSize={ww * 0.36} fontWeight="700" fill="var(--ink-3)">
                C
              </text>
            )}
            {showFingers && pressed.has(m) && (
              <text x={whiteX(m) + ww / 2} y={wh + ww * 0.7} textAnchor="middle" fontSize={ww * 0.5} fontWeight="800" fill="var(--accent)">
                {pressed.get(m)}
              </text>
            )}
          </g>
        ))}
        {Array.from({ length: span }, (_, k) => startMidi + k)
          .filter((m) => BLACK.has(m % 12))
          .map((m) => (
            <g key={m}>
              <rect
                x={blackX(m)}
                y={0}
                width={bw}
                height={bh}
                rx={bw * 0.18}
                fill={pressed.has(m) ? 'var(--accent-press)' : 'var(--ink)'}
              />
              {showFingers && pressed.has(m) && (
                <text x={blackX(m) + bw / 2} y={wh + ww * 0.7} textAnchor="middle" fontSize={ww * 0.5} fontWeight="800" fill="var(--accent)">
                  {pressed.get(m)}
                </text>
              )}
            </g>
          ))}
      </svg>
      {showFingers && (
        <span className="tiny muted">
          Links: tiefes {midiToName(v.left).replace('#', '♯')} · rechts: {v.right.map(midiToName).join(' – ').replace(/#/g, '♯')}
        </span>
      )}
    </div>
  );
}
