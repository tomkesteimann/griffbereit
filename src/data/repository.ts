/**
 * Speicher-Schnittstelle. Heute: IndexedDB auf dem Gerät.
 * Später kann hier ein Sync-Adapter (z. B. Supabase) dazukommen, ohne dass sich die App ändert.
 */
import Dexie, { type Table } from 'dexie';
import { emptyAppData, type AppData } from '../domain/events';

export interface Repository {
  load(): Promise<AppData | null>;
  save(data: AppData): Promise<void>;
  clear(): Promise<void>;
}

interface KvRow {
  key: string;
  value: unknown;
}

/** Aufnahmen (Monats-Aufnahme, kommt in Etappe 3) liegen in einer eigenen Tabelle. */
export interface RecordingRow {
  id: string;
  createdAt: string;
  instrument: string;
  songId: string;
  mimeType: string;
  durationMs: number;
  blob: Blob;
}

class AppDatabase extends Dexie {
  kv!: Table<KvRow, string>;
  recordings!: Table<RecordingRow, string>;
  constructor() {
    super('griffbereit');
    this.version(1).stores({ kv: 'key', recordings: 'id, createdAt, songId' });
  }
}

export const db = new AppDatabase();

const APP_KEY = 'app';

export const indexedDbRepository: Repository = {
  async load() {
    const row = await db.kv.get(APP_KEY);
    if (!row) return null;
    const data = row.value as AppData;
    // Fehlende Felder aus neueren Versionen ergänzen.
    const base = emptyAppData();
    return { ...base, ...data, settings: { ...base.settings, ...data.settings } };
  },
  async save(data) {
    await db.kv.put({ key: APP_KEY, value: data });
  },
  async clear() {
    await db.kv.clear();
    await db.recordings.clear();
  },
};

/** Bittet den Browser, die Daten nicht automatisch zu löschen (wichtig auf iOS). */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* nicht unterstützt */
  }
}
