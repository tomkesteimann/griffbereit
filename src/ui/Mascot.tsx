/**
 * Plek, das Plektrum-Maskottchen. Eigenes, schlichtes Design – taucht vor allem bei Erfolgen auf.
 */
import { useId } from 'react';

export type MascotMood = 'happy' | 'cheer' | 'calm' | 'think' | 'sleepy';

export function Mascot({ mood = 'happy', size = 96, wiggle = false }: { mood?: MascotMood; size?: number; wiggle?: boolean }) {
  const id = useId().replace(/:/g, '');
  const eyesClosed = mood === 'sleepy' || mood === 'calm';
  return (
    <svg
      width={size}
      height={size * 1.08}
      viewBox="-14 -10 148 140"
      role="img"
      aria-label="Plek, das Maskottchen"
      className={wiggle ? 'mascot-wiggle' : undefined}
    >
      <defs>
        <linearGradient id={`pick-${id}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#FF8A3D" />
          <stop offset="1" stopColor="#F2550B" />
        </linearGradient>
      </defs>

      {mood === 'cheer' && (
        <g stroke="#D9520C" strokeWidth="7" strokeLinecap="round" fill="none">
          <path d="M14 58 Q 0 40 2 22" />
          <path d="M106 58 Q 120 40 118 22" />
        </g>
      )}
      {mood !== 'cheer' && (
        <g stroke="#D9520C" strokeWidth="7" strokeLinecap="round" fill="none">
          <path d="M12 62 Q 2 72 6 84" />
          <path d="M108 62 Q 118 72 114 84" />
        </g>
      )}

      <path
        d="M60 6 C 92 6 114 17 114 42 C 114 75 82 112 60 123 C 38 112 6 75 6 42 C 6 17 28 6 60 6 Z"
        fill={`url(#pick-${id})`}
      />
      <path d="M60 6 C 92 6 114 17 114 42 C 114 46 113.6 50 112.8 54 C 104 30 84 20 60 20 C 36 20 16 30 7.2 54 C 6.4 50 6 46 6 42 C 6 17 28 6 60 6 Z" fill="#fff" opacity="0.18" />
      <ellipse cx="34" cy="26" rx="12" ry="6" fill="#fff" opacity="0.35" transform="rotate(-20 34 26)" />

      {/* Augen */}
      {eyesClosed ? (
        <g stroke="#2B1D14" strokeWidth="4.5" strokeLinecap="round" fill="none">
          <path d="M37 52 Q 44 58 51 52" />
          <path d="M69 52 Q 76 58 83 52" />
        </g>
      ) : (
        <g>
          <ellipse cx="44" cy="50" rx="10" ry="11.5" fill="#fff" />
          <ellipse cx="76" cy="50" rx="10" ry="11.5" fill="#fff" />
          <circle cx={mood === 'think' ? 47 : 45} cy={mood === 'think' ? 45 : 52} r="5.5" fill="#2B1D14" />
          <circle cx={mood === 'think' ? 79 : 77} cy={mood === 'think' ? 45 : 52} r="5.5" fill="#2B1D14" />
          <circle cx={mood === 'think' ? 49 : 47} cy={mood === 'think' ? 43 : 50} r="1.8" fill="#fff" />
          <circle cx={mood === 'think' ? 81 : 79} cy={mood === 'think' ? 43 : 50} r="1.8" fill="#fff" />
        </g>
      )}

      {/* Wangen */}
      <ellipse cx="31" cy="68" rx="7" ry="4.5" fill="#FFB4A0" opacity="0.8" />
      <ellipse cx="89" cy="68" rx="7" ry="4.5" fill="#FFB4A0" opacity="0.8" />

      {/* Mund */}
      {mood === 'cheer' ? (
        <g>
          <path d="M46 68 Q 60 92 74 68 Z" fill="#2B1D14" />
          <path d="M52 78 Q 60 86 68 78 Q 60 74 52 78 Z" fill="#FF6F6F" />
        </g>
      ) : mood === 'think' ? (
        <path d="M54 74 Q 61 71 67 75" stroke="#2B1D14" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      ) : mood === 'sleepy' ? (
        <ellipse cx="60" cy="74" rx="4" ry="3" fill="#2B1D14" />
      ) : (
        <path d="M48 69 Q 60 82 72 69" stroke="#2B1D14" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      )}

      {mood === 'cheer' && (
        <g fill="#FFC23D">
          <path d="M-4 2c.6 3.3 2 4.7 5.3 5.3-3.3.6-4.7 2-5.3 5.3-.6-3.3-2-4.7-5.3-5.3 3.3-.6 4.7-2 5.3-5.3z" />
          <path d="M124 -2c.8 4.4 2.6 6.2 7 7-4.4.8-6.2 2.6-7 7-.8-4.4-2.6-6.2-7-7 4.4-.8 6.2-2.6 7-7z" />
        </g>
      )}
      {mood === 'sleepy' && (
        <text x="100" y="18" fontFamily="var(--font-display)" fontWeight="800" fontSize="20" fill="var(--ink-3)">
          z
        </text>
      )}
    </svg>
  );
}
