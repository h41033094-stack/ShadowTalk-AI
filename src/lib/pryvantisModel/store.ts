import { openDB, type IDBPDatabase } from "idb";
import type { CorpusItem, PryvantisModelState } from "./types";
import { CORPUS_STORE, EMPTY_MODEL_STATE, META_KEY, META_STORE, PRYVANTIS_MODEL_DB } from "./types";

function hasIndexedDB(): boolean {
  return typeof globalThis.indexedDB !== "undefined";
}

/** In-memory fallback when IndexedDB is unavailable (e.g. Vitest without a polyfill). */
const memoryStore = {
  state: { ...EMPTY_MODEL_STATE } as PryvantisModelState,
  corpus: [] as CorpusItem[],
};

async function db(): Promise<IDBPDatabase> {
  if (!hasIndexedDB()) {
    throw new Error("indexedDB is not available");
  }
  return openDB(PRYVANTIS_MODEL_DB, 1, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(CORPUS_STORE)) {
        database.createObjectStore(CORPUS_STORE, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(META_STORE)) {
        database.createObjectStore(META_STORE);
      }
    },
  });
}

export async function loadModelState(): Promise<PryvantisModelState> {
  if (!hasIndexedDB()) {
    return { ...memoryStore.state };
  }
  const database = await db();
  const raw = await database.get(META_STORE, META_KEY);
  if (!raw || typeof raw !== "object") return { ...EMPTY_MODEL_STATE };
  return { ...EMPTY_MODEL_STATE, ...(raw as PryvantisModelState) };
}

export async function saveModelState(state: PryvantisModelState): Promise<void> {
  if (!hasIndexedDB()) {
    memoryStore.state = { ...state };
    return;
  }
  const database = await db();
  await database.put(META_STORE, state, META_KEY);
}

export async function addCorpusItem(item: CorpusItem): Promise<void> {
  if (!hasIndexedDB()) {
    const idx = memoryStore.corpus.findIndex((c) => c.id === item.id);
    if (idx >= 0) memoryStore.corpus[idx] = item;
    else memoryStore.corpus.push(item);
    return;
  }
  const database = await db();
  await database.put(CORPUS_STORE, item);
}

export async function getAllCorpusItems(): Promise<CorpusItem[]> {
  if (!hasIndexedDB()) {
    return [...memoryStore.corpus];
  }
  const database = await db();
  return database.getAll(CORPUS_STORE);
}

export async function updateCorpusClusterIds(updates: { id: string; clusterId: number }[]): Promise<void> {
  if (!hasIndexedDB()) {
    for (const u of updates) {
      const item = memoryStore.corpus.find((c) => c.id === u.id);
      if (item) item.clusterId = u.clusterId;
    }
    return;
  }
  const database = await db();
  const tx = database.transaction(CORPUS_STORE, "readwrite");
  for (const u of updates) {
    const item = await tx.store.get(u.id);
    if (item) {
      item.clusterId = u.clusterId;
      await tx.store.put(item);
    }
  }
  await tx.done;
}

export async function clearCorpusOnly(): Promise<void> {
  if (!hasIndexedDB()) {
    memoryStore.corpus = [];
    return;
  }
  const database = await db();
  await database.clear(CORPUS_STORE);
}

export async function clearPryvantisModel(): Promise<void> {
  if (!hasIndexedDB()) {
    memoryStore.corpus = [];
    memoryStore.state = { ...EMPTY_MODEL_STATE };
    return;
  }
  const database = await db();
  await database.clear(CORPUS_STORE);
  await database.put(META_STORE, { ...EMPTY_MODEL_STATE }, META_KEY);
}
