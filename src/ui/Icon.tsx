import type { CSSProperties } from 'react';

const STROKE: Record<string, string> = {
  today: 'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  path: 'M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM19 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM9 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM8.8 17l6.4-4M15.2 11 8.8 7',
  book: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5v-15zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M12 7v5.5M12 12.5a1.5 1.5 0 1 1-1.5-1.5H12M12 7l3 1',
  chart: 'M5 20v-8M12 20V5M19 20v-5M3 20.5h18',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  lock: 'M7.5 11h9a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5v-5A2.5 2.5 0 0 1 7.5 11zM8 11V8a4 4 0 0 1 8 0v3',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  timer: 'M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM12 9v4l2.5 2M9.5 2.5h5',
  chevronLeft: 'M15 5l-7 7 7 7',
  chevronRight: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  headphones: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v6H5.5A1.5 1.5 0 0 1 4 19.5V15zM20 15h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5V15z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  snow: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 21h6M10 17h4l.5 4h-5z',
  guitar: 'M20.5 3.5l-6.8 6.8M18.5 2.5l3 3M13.2 10.8c1.5 1.5 1.3 3.6.1 4.6-.6.5-1.3.6-1.7 1.3-.6.9-.3 2.3-1.4 3.4-1.6 1.6-4.6 1.3-6.4-.6s-2.2-4.8-.6-6.4c1.1-1.1 2.5-.8 3.4-1.4.7-.4.8-1.1 1.3-1.7 1-1.2 3.1-1.4 4.6.1zM10.2 15.2a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 0 1 2.8 0z',
  ukulele: 'M19.5 4.5l-5.6 5.6M17.5 3.5l3 3M13.6 10.4c1.3 1.3 1.1 3 .1 3.9-.5.4-1.1.5-1.4 1.1-.5.7-.2 1.9-1.2 2.8-1.3 1.3-3.7 1.1-5.2-.5s-1.8-3.9-.5-5.2c.9-.9 2.1-.7 2.8-1.2.6-.3.7-.9 1.1-1.4.9-1 2.6-1.2 3.9.1zM10.9 14.6a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z',
  piano: 'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5zM9 19v-5M15 19v-5M8 5v9h2V5M14 5v9h2V5',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  campfire: 'M12 3c1.5 2.5 4 4 4 7a4 4 0 0 1-8 0c0-1.5.8-2.6 1.6-3.4.3 1.2 1 1.9 1.8 2.1C11 6.8 11.2 4.6 12 3zM4 21l16-4M20 21 4 17',
  users: 'M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM2.5 20c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5M19.8 9a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0zM17 14.5c2.4 0 4.2 1.6 4.8 4.5',
  leaf: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',
  calendar: 'M6.5 5h11a3 3 0 0 1 3 3v9.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM3.5 10h17M8 3v4M16 3v4',
  sliders: 'M4 7h10M18 7h2M4 17h4M12 17h8M18 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM12 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  upload: 'M12 20V9M7 14l5-5 5 5M5 4h14',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 11v6M12 7.5v.01',
  metronome: 'M6.5 21 10 3.5h4L17.5 21h-11zM12 14l5.5-7.5M7.8 16.5h8.4',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  search: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM20 20l-4-4',
  volume: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  skip: 'M5 5l8 7-8 7V5zM16 5v14',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0zM12 12h.01',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
};

const FILL: Record<string, string> = {
  flame: 'M12 22c4 0 7-2.8 7-6.8 0-3.4-2.2-5.6-3.6-7.2-.4 1.6-1.4 2.8-2.6 3.3C13 8 12 4.5 9.2 2.5 9 6.2 5 9 5 15.2 5 19.2 8 22 12 22z',
  play: 'M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z',
  pause: 'M7 5h3.2v14H7zM13.8 5H17v14h-3.2z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  sparkle: 'M12 3c.8 4.4 2.6 6.2 7 7-4.4.8-6.2 2.6-7 7-.8-4.4-2.6-6.2-7-7 4.4-.8 6.2-2.6 7-7z',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
};

export type IconName = keyof typeof STROKE | keyof typeof FILL;

export function Icon({
  name,
  size = 24,
  stroke = 2.2,
  style,
  className,
}: {
  name: IconName;
  size?: number;
  stroke?: number;
  style?: CSSProperties;
  className?: string;
}) {
  const filled = FILL[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      style={style}
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={filled ?? STROKE[name]} />
    </svg>
  );
}

export const instrumentIcon = { guitar: 'guitar', ukulele: 'ukulele', piano: 'piano' } as const;
