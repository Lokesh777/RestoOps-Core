import { openDB } from 'idb';

const DB_NAME = 'restoops-db';
const STORE_NAME = 'actionQueue';

/**
 * Open (or create) the IndexedDB database.
 * The upgrade callback runs only when the DB version changes,
 * creating the object store on first install.
 */
const dbPromise = openDB(DB_NAME, 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      db.createObjectStore(STORE_NAME, { keyPath: 'id' });
    }
  },
});

/**
 * Add an action to the offline queue.
 * @param {object} action - { type, payload, ... }
 * @returns {Promise<string>} the generated id
 */
export async function addToQueue(action) {
  const db = await dbPromise;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const item = {
    id,
    type: action.type,
    payload: action.payload,
    timestamp: Date.now(),
    status: 'queued',
  };
  await db.add(STORE_NAME, item);
  return id;
}

/**
 * Get all items in the store, sorted by timestamp ascending (oldest first).
 * @returns {Promise<Array>}
 */
export async function getAllQueued() {
  const db = await dbPromise;
  const all = await db.getAll(STORE_NAME);
  return all.sort((a, b) => a.timestamp - b.timestamp);
}

function isRetryableFailed(item) {
  if (item.status !== 'failed') return false;
  return item.errorType === 'NETWORK_ERROR' || /network error/i.test(item.errorMessage || '');
}

/**
 * Items waiting to be synced. Oldest first.
 * Transient network failures stay retryable so a later Online toggle
 * updates the SAME ledger row instead of creating a duplicate transfer.
 */
export async function getPendingQueued() {
  const all = await getAllQueued();
  return all.filter((item) => item.status === 'queued' || isRetryableFailed(item));
}

/**
 * Crash recovery: items left in 'syncing' after a refresh must be retryable.
 */
export async function resetStuckSyncingToQueued() {
  const all = await getAllQueued();
  for (const item of all) {
    if (item.status === 'syncing') {
      await updateQueueItemStatus(item.id, 'queued');
    }
  }
}

/**
 * Atomically claim an item for sync. Returns the item if it was still 'queued',
 * otherwise null (already claimed / processed by another run).
 */
export async function claimQueueItem(id) {
  const db = await dbPromise;
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  const item = await store.get(id);
  if (!item || (item.status !== 'queued' && !isRetryableFailed(item))) {
    await tx.done;
    return null;
  }
  const claimed = { ...item, status: 'syncing' };
  await store.put(claimed);
  await tx.done;
  return claimed;
}

/**
 * Update the status of a queue item.
 * @param {string} id
 * @param {string} status - 'queued' | 'syncing' | 'synced' | 'failed'
 * @param {object} [extra] - additional fields to merge (e.g. errorMessage)
 */
export async function updateQueueItemStatus(id, status, extra = {}) {
  const db = await dbPromise;
  const item = await db.get(STORE_NAME, id);
  if (item) {
    await db.put(STORE_NAME, { ...item, status, ...extra });
  }
}

/**
 * Remove a synced (or permanently failed) item from the queue.
 * @param {string} id
 */
export async function removeFromQueue(id) {
  const db = await dbPromise;
  await db.delete(STORE_NAME, id);
}

/**
 * Get the count of items that are still queued or syncing.
 * @returns {Promise<number>}
 */
export async function getQueueCount() {
  const db = await dbPromise;
  const all = await db.getAll(STORE_NAME);
  return all.filter((item) =>
    item.status === 'queued' || item.status === 'syncing' || isRetryableFailed(item)
  ).length;
}
