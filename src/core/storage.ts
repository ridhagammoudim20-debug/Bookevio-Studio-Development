import { AppPreferences, StudioState } from './types';

const DB_NAME = 'bookevio_studio_v1';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const STATE_KEY = 'studio_state_v1';
const PREFS_KEY = 'bookevio_prefs_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadStudioState(): Promise<{
  state: StudioState | null;
  mode: 'indexeddb' | 'memory_fallback';
}> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        resolve({ state: (req.result as StudioState) ?? null, mode: 'indexeddb' });
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return { state: null, mode: 'memory_fallback' };
  }
}

export async function saveStudioState(
  state: StudioState,
): Promise<{ ok: boolean; mode: 'indexeddb' | 'memory_fallback'; error?: string }> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Write error'));
    });
    return { ok: true, mode: 'indexeddb' };
  } catch (err) {
    return {
      ok: false,
      mode: 'memory_fallback',
      error: err instanceof Error ? err.message : 'IndexedDB write failed',
    };
  }
}

export function loadPreferences(): AppPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return { language: 'ar', theme: 'light', sidebarCollapsed: false };
    }
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      language: parsed.language === 'en' ? 'en' : 'ar',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
    };
  } catch {
    return { language: 'ar', theme: 'light', sidebarCollapsed: false };
  }
}

export function savePreferences(prefs: AppPreferences): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Preference storage unavailable in private context; ignore safely
  }
}

export function exportBookevioJson(state: StudioState): void {
  const payload = {
    format: 'bookevio.workspace.portable',
    schemaVersion: state.schemaVersion,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bookevio-workspace-${new Date().toISOString().slice(0, 10)}.bookevio.json`;
  a.click();
  URL.revokeObjectURL(url);
}
