import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { MindMapDocument } from '@/types/mindmap';

export interface MapMetadata {
  id: string;
  title: string;
  nodeCount: number;
  themeMode: 'light' | 'dark';
  createdAt: string;
  updatedAt: string;
}

interface MindMapDBSchema extends DBSchema {
  mapsMeta: {
    key: string;
    value: MapMetadata;
  };
  mapsData: {
    key: string;
    value: { id: string; document: MindMapDocument };
  };
  appMeta: {
    key: string;
    value: { key: string; value: string };
  };
}

const DB_NAME = 'mindmap_studio_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<MindMapDBSchema>> | null = null;

export function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function getDb(): Promise<IDBPDatabase<MindMapDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<MindMapDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('mapsMeta')) {
          db.createObjectStore('mapsMeta', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('mapsData')) {
          db.createObjectStore('mapsData', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('appMeta')) {
          db.createObjectStore('appMeta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export function resetDbConnectionForTests(): void {
  dbPromise = null;
}

export function buildMapMetadata(doc: MindMapDocument): MapMetadata {
  return {
    id: doc.id,
    title: doc.title || 'Untitled Map',
    nodeCount: Object.keys(doc.nodes).length,
    themeMode: doc.theme.mode,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function listMaps(): Promise<MapMetadata[]> {
  if (!isIndexedDbAvailable()) return [];
  const db = await getDb();
  const items = await db.getAll('mapsMeta');
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadMap(id: string): Promise<MindMapDocument | null> {
  if (!isIndexedDbAvailable()) return null;
  const db = await getDb();
  const record = await db.get('mapsData', id);
  return record?.document ?? null;
}

export async function saveMap(
  doc: MindMapDocument,
  setActive = true
): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await getDb();
  const tx = db.transaction(['mapsMeta', 'mapsData', 'appMeta'], 'readwrite');
  await tx.objectStore('mapsMeta').put(buildMapMetadata(doc));
  await tx.objectStore('mapsData').put({ id: doc.id, document: doc });
  if (setActive) {
    await tx.objectStore('appMeta').put({ key: 'activeMapId', value: doc.id });
  }
  await tx.done;
}

export async function deleteMap(id: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await getDb();
  const tx = db.transaction(['mapsMeta', 'mapsData'], 'readwrite');
  await tx.objectStore('mapsMeta').delete(id);
  await tx.objectStore('mapsData').delete(id);
  await tx.done;
}

export async function getActiveMapId(): Promise<string | null> {
  if (!isIndexedDbAvailable()) return null;
  const db = await getDb();
  const record = await db.get('appMeta', 'activeMapId');
  return record?.value ?? null;
}

export async function setActiveMapId(id: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await getDb();
  await db.put('appMeta', { key: 'activeMapId', value: id });
}

