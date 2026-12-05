import {
  AppPreferences,
  BlobRecord,
  BookProject,
  KnowledgeItem,
  PortableBookEnvelope,
  PortableKnowledgeEnvelope,
  StudioState,
  WorkspaceBackupEnvelope,
} from './types';

export const CURRENT_SCHEMA_VERSION = 1;
const DB_NAME = 'bookevio_studio_v1';
const DB_VERSION = 2;
const STORE_META = 'workspace_meta';
const STORE_BOOKS = 'projects';
const STORE_BLOBS = 'blobs';
const STORE_JOBS = 'jobs';
const META_KEY = 'studio_meta_v2';
const LEGACY_STORE = 'workspace';
const LEGACY_KEY = 'studio_state_v1';
const PREFS_KEY = 'bookevio_prefs_v1';

export interface StorageAdapter {
  readonly mode: 'indexeddb' | 'memory_fallback';
  load(): Promise<StudioState | null>;
  save(state: StudioState): Promise<void>;
  clear(): Promise<void>;
}

export function computeContentHash(content: string): string {
  let h1 = 0xdeadbeef ^ content.length;
  let h2 = 0x41c6ce57 ^ content.length;
  for (let i = 0; i < content.length; i += 1) {
    const ch = content.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h2 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h1 >>> 0).toString(16).padStart(8, '0');
  return `fnv_${part1}${part2}`;
}

export function registerBlobReference(
  blobs: Record<string, BlobRecord>,
  content: string,
  mediaType: string,
  referenceId: string,
): { hash: string; blobs: Record<string, BlobRecord> } {
  const hash = computeContentHash(content);
  const existing = blobs[hash];
  const byteLength = new TextEncoder().encode(content).byteLength;
  if (existing) {
    const refs = existing.references.includes(referenceId)
      ? existing.references
      : [...existing.references, referenceId];
    return {
      hash,
      blobs: {
        ...blobs,
        [hash]: { ...existing, references: refs },
      },
    };
  }
  return {
    hash,
    blobs: {
      ...blobs,
      [hash]: {
        hash,
        byteLength,
        mediaType,
        content,
        references: [referenceId],
        createdAt: new Date().toISOString(),
      },
    },
  };
}

export function removeBlobReference(
  blobs: Record<string, BlobRecord>,
  hash: string,
  referenceId: string,
): Record<string, BlobRecord> {
  const existing = blobs[hash];
  if (!existing) return blobs;
  const remaining = existing.references.filter((r) => r !== referenceId);
  // STO-002 / STO-005: Never auto-delete physical bytes while any direct or historical ref remains;
  // even when 0 refs remain, retain until explicit user-confirmed GC.
  return {
    ...blobs,
    [hash]: { ...existing, references: remaining },
  };
}

export function calculateStorageFootprint(state: StudioState): {
  uniqueBlobBytes: number;
  blobCount: number;
  projectCount: number;
  knowledgeCount: number;
} {
  const blobValues = Object.values(state.blobs ?? {});
  const uniqueBlobBytes = blobValues.reduce((sum, b) => sum + b.byteLength, 0);
  return {
    uniqueBlobBytes,
    blobCount: blobValues.length,
    projectCount: state.books.length,
    knowledgeCount: state.knowledge.length,
  };
}

export function validateSchemaVersion(schemaVersion: unknown): void {
  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion) || schemaVersion < 1) {
    throw new Error('Invalid or missing schemaVersion');
  }
  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported future schemaVersion ${schemaVersion} (supported <= ${CURRENT_SCHEMA_VERSION}). Refusing to drop unknown fields.`,
    );
  }
}

export class MemoryStorageAdapter implements StorageAdapter {
  readonly mode = 'memory_fallback' as const;
  private snapshot: string | null = null;
  private failNextWrite: string | null = null;

  injectWriteFailure(reason: string): void {
    this.failNextWrite = reason;
  }

  async load(): Promise<StudioState | null> {
    if (!this.snapshot) return null;
    return JSON.parse(this.snapshot) as StudioState;
  }

  async save(state: StudioState): Promise<void> {
    if (this.failNextWrite) {
      const msg = this.failNextWrite;
      this.failNextWrite = null;
      throw new Error(msg);
    }
    validateSchemaVersion(state.schemaVersion);
    this.snapshot = JSON.stringify(state);
  }

  async clear(): Promise<void> {
    this.snapshot = null;
  }
}

function openBookevioDB(dbName = DB_NAME): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable in this browser context'));
      return;
    }
    const req = indexedDB.open(dbName, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(LEGACY_STORE)) {
        db.createObjectStore(LEGACY_STORE);
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
      if (!db.objectStoreNames.contains(STORE_BOOKS)) {
        db.createObjectStore(STORE_BOOKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: 'hash' });
      }
      if (!db.objectStoreNames.contains(STORE_JOBS)) {
        db.createObjectStore(STORE_JOBS, { keyPath: 'jobId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

interface WorkspaceMetaRecord {
  schemaVersion: number;
  activeBookId: string;
  series: StudioState['series'];
  knowledge: StudioState['knowledge'];
  lastSavedAt: string;
}

export class IndexedDBStorageAdapter implements StorageAdapter {
  readonly mode = 'indexeddb' as const;
  private readonly dbName: string;

  constructor(dbName = DB_NAME) {
    this.dbName = dbName;
  }

  async load(): Promise<StudioState | null> {
    const db = await openBookevioDB(this.dbName);
    try {
      return await new Promise<StudioState | null>((resolve, reject) => {
        const tx = db.transaction(
          [STORE_META, STORE_BOOKS, STORE_BLOBS, STORE_JOBS, LEGACY_STORE],
          'readonly',
        );
        const metaReq = tx.objectStore(STORE_META).get(META_KEY);
        const booksReq = tx.objectStore(STORE_BOOKS).getAll();
        const blobsReq = tx.objectStore(STORE_BLOBS).getAll();
        const jobsReq = tx.objectStore(STORE_JOBS).getAll();
        const legacyReq = tx.objectStore(LEGACY_STORE).get(LEGACY_KEY);

        tx.oncomplete = () => {
          const meta = metaReq.result as WorkspaceMetaRecord | undefined;
          if (meta) {
            try {
              validateSchemaVersion(meta.schemaVersion);
            } catch (err) {
              reject(err);
              return;
            }
            const blobMap: Record<string, BlobRecord> = {};
            for (const b of (blobsReq.result as BlobRecord[]) ?? []) {
              blobMap[b.hash] = b;
            }
            resolve({
              schemaVersion: meta.schemaVersion,
              activeBookId: meta.activeBookId,
              series: meta.series ?? [],
              books: (booksReq.result as BookProject[]) ?? [],
              knowledge: meta.knowledge ?? [],
              blobs: blobMap,
              jobs: (jobsReq.result as StudioState['jobs']) ?? [],
              lastSavedAt: meta.lastSavedAt ?? new Date().toISOString(),
            });
            return;
          }

          // Non-destructive migration from v1 single-key store
          const legacy = legacyReq.result as Partial<StudioState> | undefined;
          if (legacy && Array.isArray(legacy.books) && legacy.books.length > 0) {
            resolve({
              schemaVersion: CURRENT_SCHEMA_VERSION,
              activeBookId: legacy.activeBookId ?? legacy.books[0].id,
              series: legacy.series ?? [],
              books: legacy.books,
              knowledge: legacy.knowledge ?? [],
              blobs: legacy.blobs ?? {},
              jobs: legacy.jobs ?? [],
              lastSavedAt: legacy.lastSavedAt ?? new Date().toISOString(),
            });
            return;
          }

          resolve(null);
        };
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB read transaction failed'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB read transaction aborted'));
      });
    } finally {
      db.close();
    }
  }

  async save(state: StudioState): Promise<void> {
    validateSchemaVersion(state.schemaVersion);
    const db = await openBookevioDB(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_META, STORE_BOOKS, STORE_BLOBS, STORE_JOBS], 'readwrite');
        const metaStore = tx.objectStore(STORE_META);
        const booksStore = tx.objectStore(STORE_BOOKS);
        const blobsStore = tx.objectStore(STORE_BLOBS);
        const jobsStore = tx.objectStore(STORE_JOBS);

        const meta: WorkspaceMetaRecord = {
          schemaVersion: state.schemaVersion,
          activeBookId: state.activeBookId,
          series: state.series,
          knowledge: state.knowledge,
          lastSavedAt: state.lastSavedAt,
        };
        metaStore.put(meta, META_KEY);

        booksStore.clear();
        for (const book of state.books) {
          booksStore.put(book);
        }

        blobsStore.clear();
        for (const blob of Object.values(state.blobs ?? {})) {
          blobsStore.put(blob);
        }

        jobsStore.clear();
        for (const job of state.jobs ?? []) {
          jobsStore.put(job);
        }

        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write transaction failed'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write transaction aborted'));
      });
    } finally {
      db.close();
    }
  }

  async clear(): Promise<void> {
    const db = await openBookevioDB(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(
          [STORE_META, STORE_BOOKS, STORE_BLOBS, STORE_JOBS, LEGACY_STORE],
          'readwrite',
        );
        tx.objectStore(STORE_META).clear();
        tx.objectStore(STORE_BOOKS).clear();
        tx.objectStore(STORE_BLOBS).clear();
        tx.objectStore(STORE_JOBS).clear();
        tx.objectStore(LEGACY_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB clear failed'));
      });
    } finally {
      db.close();
    }
  }
}

export class StudioRepository {
  private adapter: StorageAdapter;
  private lastKnownGood: StudioState | null = null;

  constructor(adapter: StorageAdapter) {
    this.adapter = adapter;
  }

  get mode(): 'indexeddb' | 'memory_fallback' {
    return this.adapter.mode;
  }

  async load(): Promise<{
    state: StudioState | null;
    mode: 'indexeddb' | 'memory_fallback';
    error?: string;
  }> {
    try {
      const state = await this.adapter.load();
      if (state) {
        this.lastKnownGood = structuredClone(state);
      }
      return { state, mode: this.adapter.mode };
    } catch (err) {
      return {
        state: this.lastKnownGood ? structuredClone(this.lastKnownGood) : null,
        mode: 'memory_fallback',
        error: err instanceof Error ? err.message : 'Storage read error',
      };
    }
  }

  async commit(
    nextState: StudioState,
  ): Promise<{ ok: boolean; mode: 'indexeddb' | 'memory_fallback'; error?: string }> {
    try {
      validateSchemaVersion(nextState.schemaVersion);
      await this.adapter.save(nextState);
      this.lastKnownGood = structuredClone(nextState);
      return { ok: true, mode: this.adapter.mode };
    } catch (err) {
      return {
        ok: false,
        mode: 'memory_fallback',
        error: err instanceof Error ? err.message : 'Storage commit failed',
      };
    }
  }

  getLastKnownGood(): StudioState | null {
    return this.lastKnownGood ? structuredClone(this.lastKnownGood) : null;
  }
}

const defaultRepository = new StudioRepository(new IndexedDBStorageAdapter());

export async function loadStudioState(): Promise<{
  state: StudioState | null;
  mode: 'indexeddb' | 'memory_fallback';
  error?: string;
}> {
  return defaultRepository.load();
}

export async function saveStudioState(
  state: StudioState,
): Promise<{ ok: boolean; mode: 'indexeddb' | 'memory_fallback'; error?: string }> {
  return defaultRepository.commit(state);
}

// --- Portable Envelopes (Backup / Project / Knowledge Library) ---

export function createWorkspaceBackupEnvelope(state: StudioState): WorkspaceBackupEnvelope {
  const payload = JSON.stringify(state);
  return {
    format: 'bookevio.workspace.portable',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    checksum: computeContentHash(payload),
    data: state,
  };
}

export function parseWorkspaceBackupEnvelope(rawJson: string): StudioState {
  const parsed = JSON.parse(rawJson) as Partial<WorkspaceBackupEnvelope>;
  if (parsed.format !== 'bookevio.workspace.portable') {
    throw new Error('Invalid workspace backup format identifier');
  }
  validateSchemaVersion(parsed.schemaVersion);
  if (!parsed.data || !Array.isArray(parsed.data.books)) {
    throw new Error('Corrupted backup: missing books collection');
  }
  validateSchemaVersion(parsed.data.schemaVersion);
  if (parsed.checksum) {
    const computed = computeContentHash(JSON.stringify(parsed.data));
    if (computed !== parsed.checksum) {
      throw new Error('Backup integrity check failed (checksum mismatch)');
    }
  }
  return {
    ...parsed.data,
    blobs: parsed.data.blobs ?? {},
    jobs: parsed.data.jobs ?? [],
  };
}

export function createPortableBookEnvelope(
  book: BookProject,
  allBlobs: Record<string, BlobRecord>,
): PortableBookEnvelope {
  const referencedBlobs: Record<string, BlobRecord> = {};
  for (const scene of book.scenes) {
    for (const asset of scene.assets) {
      if (asset.blobHash && allBlobs[asset.blobHash]) {
        referencedBlobs[asset.blobHash] = allBlobs[asset.blobHash];
      }
    }
  }
  const checksum = computeContentHash(JSON.stringify({ book, blobs: referencedBlobs }));
  return {
    format: 'bookevio.project.portable',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    checksum,
    book,
    blobs: referencedBlobs,
  };
}

export function parsePortableBookEnvelope(rawJson: string): {
  book: BookProject;
  blobs: Record<string, BlobRecord>;
} {
  const parsed = JSON.parse(rawJson) as Partial<PortableBookEnvelope>;
  if (parsed.format !== 'bookevio.project.portable') {
    throw new Error('Invalid portable project format');
  }
  validateSchemaVersion(parsed.schemaVersion);
  if (!parsed.book || !parsed.book.id || !Array.isArray(parsed.book.scenes)) {
    throw new Error('Corrupted project file: missing book id or scenes');
  }
  const blobs = parsed.blobs ?? {};
  if (parsed.checksum) {
    const expected = computeContentHash(JSON.stringify({ book: parsed.book, blobs }));
    if (expected !== parsed.checksum) {
      throw new Error('Portable project checksum mismatch');
    }
  }
  return { book: parsed.book, blobs };
}

export function createPortableKnowledgeEnvelope(items: KnowledgeItem[]): PortableKnowledgeEnvelope {
  return {
    format: 'bookevio.knowledge.library',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    checksum: computeContentHash(JSON.stringify(items)),
    items,
  };
}

export function parsePortableKnowledgeEnvelope(rawJson: string): KnowledgeItem[] {
  const parsed = JSON.parse(rawJson) as Partial<PortableKnowledgeEnvelope>;
  if (parsed.format !== 'bookevio.knowledge.library') {
    throw new Error('Invalid knowledge library format');
  }
  validateSchemaVersion(parsed.schemaVersion);
  if (!Array.isArray(parsed.items)) {
    throw new Error('Corrupted knowledge library: items must be an array');
  }
  if (parsed.checksum) {
    const expected = computeContentHash(JSON.stringify(parsed.items));
    if (expected !== parsed.checksum) {
      throw new Error('Knowledge library checksum mismatch');
    }
  }
  return parsed.items;
}

function triggerJsonDownload(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportBookevioJson(state: StudioState): void {
  const envelope = createWorkspaceBackupEnvelope(state);
  triggerJsonDownload(
    `bookevio-workspace-${new Date().toISOString().slice(0, 10)}.bookevio.json`,
    envelope,
  );
}

export function exportPortableBookFile(book: BookProject, blobs: Record<string, BlobRecord>): void {
  const envelope = createPortableBookEnvelope(book, blobs);
  triggerJsonDownload(`${book.id.toLowerCase()}.bookevio.json`, envelope);
}

export function exportPortableKnowledgeFile(items: KnowledgeItem[], scopeLabel: string): void {
  const envelope = createPortableKnowledgeEnvelope(items);
  triggerJsonDownload(`bookevio-knowledge-${scopeLabel}.bookevlib.json`, envelope);
}

// --- Preferences (localStorage strictly for lightweight UI prefs) ---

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
