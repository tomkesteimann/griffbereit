import { useMemo } from 'react';
import { create } from 'zustand';
import { indexedDbRepository, requestPersistentStorage, type Repository } from '../data/repository';
import { dayKey, now, nowIso, setTimeOffsetDays } from '../domain/clock';
import {
  emptyAppData,
  type AppData,
  type PracticeEvent,
  type PracticeEventInput,
  type Profile,
  type Settings,
} from '../domain/events';
import { deriveProgress } from '../domain/progress';

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

interface AppState {
  ready: boolean;
  data: AppData;
  init(repo?: Repository): Promise<void>;
  addEvents(events: PracticeEventInput[]): PracticeEvent[];
  setProfile(profile: Profile): void;
  updateProfile(patch: Partial<Profile>): void;
  updateSettings(patch: Partial<Settings>): void;
  setLineNote(key: string, text: string): void;
  replaceData(data: AppData): void;
  resetAll(): Promise<void>;
}

let repo: Repository = indexedDbRepository;
let saveTimer: number | null = null;

function scheduleSave(data: AppData) {
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    repo.save(data).catch((e) => console.error('Speichern fehlgeschlagen', e));
  }, 250);
}

export const useApp = create<AppState>((set, get) => ({
  ready: false,
  data: emptyAppData(),

  async init(r) {
    if (r) repo = r;
    let data: AppData | null = null;
    try {
      data = await repo.load();
    } catch (e) {
      console.error('Laden fehlgeschlagen', e);
    }
    const loaded = data ?? emptyAppData();
    setTimeOffsetDays(loaded.settings.timeOffsetDays);
    set({ data: loaded, ready: true });
    void requestPersistentStorage();
  },

  addEvents(inputs) {
    const created = inputs.map((e) => ({ ...e, id: uid(), at: e.at ?? nowIso() }) as PracticeEvent);
    const data = { ...get().data, events: [...get().data.events, ...created] };
    set({ data });
    scheduleSave(data);
    return created;
  },

  setProfile(profile) {
    const data = { ...get().data, profile };
    set({ data });
    scheduleSave(data);
  },

  updateProfile(patch) {
    const current = get().data.profile;
    if (!current) return;
    const data = { ...get().data, profile: { ...current, ...patch } };
    set({ data });
    scheduleSave(data);
  },

  updateSettings(patch) {
    const settings = { ...get().data.settings, ...patch };
    if (patch.timeOffsetDays !== undefined) setTimeOffsetDays(patch.timeOffsetDays);
    const data = { ...get().data, settings };
    set({ data });
    scheduleSave(data);
  },

  setLineNote(key, text) {
    const lineNotes = { ...get().data.lineNotes };
    if (text.trim()) lineNotes[key] = text;
    else delete lineNotes[key];
    const data = { ...get().data, lineNotes };
    set({ data });
    scheduleSave(data);
  },

  replaceData(data) {
    setTimeOffsetDays(data.settings.timeOffsetDays);
    set({ data });
    scheduleSave(data);
  },

  async resetAll() {
    await repo.clear();
    setTimeOffsetDays(0);
    set({ data: emptyAppData() });
  },
}));

/** Heutiger Tag (berücksichtigt die Dev-Zeitreise). */
export function useToday(): string {
  const offset = useApp((s) => s.data.settings.timeOffsetDays);
  // offset in die Abhängigkeit, damit sich der Tag beim Vorspulen ändert.
  return useMemo(() => dayKey(now()), [offset]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Kompletter, aus den Ereignissen berechneter Fortschritt. */
export function useProgress() {
  const events = useApp((s) => s.data.events);
  const today = useToday();
  return useMemo(() => deriveProgress({ ...emptyAppData(), events }, today), [events, today]);
}

export function useProfile() {
  return useApp((s) => s.data.profile);
}

export function useSettings() {
  return useApp((s) => s.data.settings);
}
