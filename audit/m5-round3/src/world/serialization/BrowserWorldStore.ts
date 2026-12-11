import type { WorldDocument } from '../model/WorldDocument.ts';
import { loadWorldDocument } from './WorldLoader.ts';
import { serializeWorldDocument } from './WorldSerializer.ts';

export interface WorldStorage {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export const ACTIVE_MAP_KEY = 'tfa-map:active-v2';
export const BACKUP_MAP_KEY = 'tfa-map:active-v2-backup';
export const LEGACY_MAP_KEY = 'tfa-map:tfa-flat-plain-default';
const PREFIX = 'tfa-map:snapshot:';
export const COMMIT_PREFIX = 'tfa-map:commit:';
interface Manifest { current: string; previous?: string; sequence?: number; }
interface CommitRecord { key: string; sequence: number; }
interface Candidate { key: string; sequence: number; marker?: string; }
interface Inventory { primary: Manifest | null; candidates: Candidate[]; snapshots: string[]; unconfirmed: string[]; }

export function createMapId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `map-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
const snapshotKey = (key: unknown): key is string => typeof key === 'string' && (key.startsWith(PREFIX) || key === LEGACY_MAP_KEY);
const sequenceValid = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

function parseManifest(json: string | null): Manifest | null {
  try {
    const v: unknown = json ? JSON.parse(json) : null;
    if (!v || typeof v !== 'object') return null;
    const value = v as Manifest;
    return snapshotKey(value.current) && (value.previous === undefined || snapshotKey(value.previous))
      && (value.sequence === undefined || sequenceValid(value.sequence)) ? value : null;
  } catch { return null; }
}

function inventory(storage: WorldStorage): Inventory {
  const primary = parseManifest(storage.getItem(ACTIVE_MAP_KEY)), backup = parseManifest(storage.getItem(BACKUP_MAP_KEY));
  const candidates = new Map<string, Candidate>(), snapshots: string[] = [];
  const add = (candidate: Candidate) => {
    const before = candidates.get(candidate.key);
    if (!before || candidate.sequence > before.sequence || (candidate.sequence === before.sequence && candidate.marker)) candidates.set(candidate.key, candidate);
  };
  for (const manifest of [primary, backup]) if (manifest) {
    add({ key: manifest.current, sequence: manifest.sequence ?? 0 });
    if (manifest.previous) add({ key: manifest.previous, sequence: 0 });
  }
  // Commit records are written only AFTER the active manifest commits. A bare
  // snapshot (including old UUID keys) has no proof that saving ever completed.
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i); if (!key) continue;
    if (key.startsWith(PREFIX)) snapshots.push(key);
    if (key.startsWith(COMMIT_PREFIX)) {
      let record: CommitRecord | null = null;
      try { record = JSON.parse(storage.getItem(key) ?? 'null') as CommitRecord | null; } catch { /* Retain corrupt evidence. */ }
      if (record && record.key === key.slice(COMMIT_PREFIX.length) && snapshotKey(record.key) && sequenceValid(record.sequence)) {
        add({ key: record.key, sequence: record.sequence, marker: key });
      }
    }
  }
  if (storage.getItem(LEGACY_MAP_KEY)) add({ key: LEGACY_MAP_KEY, sequence: 0 });
  return { primary, candidates: [...candidates.values()].sort((a, b) => b.sequence - a.sequence), snapshots,
    unconfirmed: snapshots.filter(key => !candidates.has(key)) };
}

function validSnapshot(storage: WorldStorage, key: string): WorldDocument | null {
  try { const json = storage.getItem(key); return json ? loadWorldDocument(json) : null; } catch { return null; }
}

export interface RestoredWorld {
  document: WorldDocument | null;
  warning?: string;
  /** Retained for explicit user recovery/export; never automatically activated. */
  unconfirmedSnapshots?: readonly string[];
}

/** Read-only recovery of confirmed saves. Never prune while recovering. */
export function restoreSavedWorld(storage: WorldStorage): RestoredWorld {
  try {
    const state = inventory(storage);
    const warning = state.unconfirmed.length ? ' Unconfirmed snapshots were retained without loading; their commit status is unknown.' : '';
    for (const candidate of state.candidates) {
      const document = validSnapshot(storage, candidate.key);
      if (document) return { document, unconfirmedSnapshots: state.unconfirmed,
        warning: candidate.key === state.primary?.current && !warning ? undefined
          : `Recovered a confirmed browser save. Save chronology may be incomplete when old manifests lack sequence data.${warning}` };
    }
    return { document: null, unconfirmedSnapshots: state.unconfirmed,
      warning: state.snapshots.length || storage.getItem(ACTIVE_MAP_KEY) || storage.getItem(BACKUP_MAP_KEY)
        ? `No confirmed browser save could be loaded. Default map is used; stored data was retained.${warning}` : undefined };
  } catch {
    return { document: null, warning: 'Browser storage is unavailable. Default map is used; saving may be disabled.' };
  }
}

/** Active manifest write is the commit point. Later confirmation/retention errors
 * are diagnostics; they cannot report failed saving or clear recovery data early.
 */
export function saveActiveWorld(storage: WorldStorage, document: WorldDocument): { diagnostics: unknown[] } {
  const json = serializeWorldDocument(document);
  // Verify the exact encoded representation before any write, including malformed
  // programmatic objects that native JSON might otherwise reinterpret.
  loadWorldDocument(json);
  const state = inventory(storage), previous = state.candidates.find(candidate => !!validSnapshot(storage, candidate.key));
  const latestSequence = Math.max(0, ...state.candidates.map(candidate => candidate.sequence));
  if (!Number.isSafeInteger(latestSequence + 1)) throw new RangeError('Browser save sequence is exhausted; previous saves are unchanged.');
  const sequence = latestSequence + 1;
  let key = '';
  for (let attempt = 0; attempt < 8; attempt++) {
    key = PREFIX + createMapId(); if (storage.getItem(key) === null) break; key = '';
  }
  if (!key) throw new Error('Could not allocate a unique snapshot; previous saves are unchanged.');
  try {
    storage.setItem(key, json);
    if (previous) storage.setItem(BACKUP_MAP_KEY, JSON.stringify({ current: previous.key,
      ...(previous.sequence ? { sequence: previous.sequence } : {}) }));
    storage.setItem(ACTIVE_MAP_KEY, JSON.stringify({ current: key, sequence, ...(previous ? { previous: previous.key } : {}) }));
  } catch (error) {
    try { storage.removeItem(key); } catch { /* Unconfirmed candidate remains inert. */ }
    throw new Error(`Browser save failed; previous valid save is unchanged. ${error instanceof Error ? error.message : 'Storage is unavailable or full.'}`);
  }
  const diagnostics: unknown[] = [];
  const marker = COMMIT_PREFIX + key;
  try { storage.setItem(marker, JSON.stringify({ key, sequence })); }
  catch (error) { diagnostics.push(error); }
  // Only explicit commit evidence with known sequence can authorize pruning.
  // Keep the latest two committed saves. Unknown, corrupt, legacy and unconfirmed
  // data is never deleted automatically, even if this exceeds two snapshots.
  if (!diagnostics.length) {
    const records = [{ key, sequence, marker }, ...state.candidates.filter(c => c.marker)];
    const valid = records.filter(candidate => !!validSnapshot(storage, candidate.key)).sort((a, b) => b.sequence - a.sequence);
    for (const candidate of valid.slice(2)) {
      if (valid.filter(newer => newer.sequence > candidate.sequence).length < 2 || !state.snapshots.includes(candidate.key)) continue;
      try { storage.removeItem(candidate.key); storage.removeItem(candidate.marker!); }
      catch (error) { diagnostics.push(error); }
    }
  }
  return { diagnostics };
}
