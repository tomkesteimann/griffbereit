/**
 * Zentrale App-Konfiguration.
 * Name, Maskottchen und alle Spielregeln (XP, Streak, Wiederholungen) stehen hier,
 * damit du sie an genau einer Stelle ändern kannst.
 */

export const APP_NAME = 'Griffbereit';
export const APP_SHORT_NAME = 'Griffbereit';
export const APP_TAGLINE = 'Jeden Tag ein paar Minuten. Jeden Monat ein neuer Song.';
export const APP_DESCRIPTION =
  'Üben wie ein Spiel: kurze Einheiten für Gitarre, Ukulele und Klavier, die echte Songs freischalten.';
export const APP_VERSION = '0.1.0';

/** Name des Maskottchens (ein kleines Plektrum). */
export const MASCOT_NAME = 'Plek';

/** Akzentfarbe, wird auch im Manifest und als Theme-Color genutzt. */
export const THEME_COLOR = '#FF6A1F';
export const BACKGROUND_COLOR = '#FFF8F2';

export const RULES = {
  /** Aktive Minuten, die ein Tag braucht, um für den Streak zu zählen. */
  streakMinMinutes: 5,
  /** XP pro aktiver Spielminute. */
  xpPerActiveMinute: 2,
  /** Ab so vielen Minuten pro Tag gibt es keine Minuten-XP mehr (gegen Farmen). */
  maxXpMinutesPerDay: 60,
  xpUnitComplete: 20,
  xpSongReview: 10,
  xpCpmPersonalBest: 5,
  /** Abstände der Song-Wiederholungen in Tagen. „weg“ setzt auf den ersten Abstand zurück. */
  srIntervalsDays: [1, 3, 7, 14, 30],
  /** Level-Kurve: Level L braucht insgesamt levelXpFactor * L * (L - 1) XP. */
  levelXpFactor: 25,
  /** Alle so viele Streak-Tage gibt es einen Streak-Freeze. */
  freezeEveryStreakDays: 7,
  maxFreezes: 2,
} as const;

/**
 * Zusammensetzung der täglichen Session je nach eingestellter Zeit:
 * immer die nächste Einheit, dazu bis zu maxSongs Songs (zuerst fällige Wiederholungen, dann ein Song zum Spaß).
 */
export const SESSION_PLAN: Record<number, { maxReviews: number; maxSongs: number }> = {
  5: { maxReviews: 1, maxSongs: 1 },
  10: { maxReviews: 1, maxSongs: 2 },
  15: { maxReviews: 2, maxSongs: 3 },
  20: { maxReviews: 2, maxSongs: 3 },
};

/** Geschätzte Minuten für einen Song in der Session. */
export const SONG_ITEM_MINUTES = 3;

/** Mikrofon-Erkennung (nur Lautstärke, keine Ton-Erkennung). */
export const MIC = {
  frameMs: 100,
  /** Ein Zeitfenster gilt als „gespielt“, wenn so viele Frames über der Schwelle liegen. */
  framesPerWindow: 10,
  minActiveFramesPerWindow: 4,
  /** Nach dem letzten lauten Moment zählt es noch so lange als Spielen (Ausklingen, Pausen zwischen Schlägen). */
  hangoverMs: 1500,
  defaultThresholdDb: -45,
} as const;
