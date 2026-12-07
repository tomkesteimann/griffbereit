import { APP_NAME } from '../config/app';
import { dayKey, now } from '../domain/clock';
import type { AppData } from '../domain/events';

export function exportBackup(data: AppData) {
  const payload = { app: APP_NAME, exportedAt: new Date().toISOString(), data };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${APP_NAME.toLowerCase()}-backup-${dayKey(now())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function readBackup(file: File): Promise<AppData> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const data = (parsed?.data ?? parsed) as AppData;
  if (!data || data.version !== 1 || !Array.isArray(data.events)) {
    throw new Error('Das sieht nicht nach einem Backup dieser App aus.');
  }
  return data;
}
