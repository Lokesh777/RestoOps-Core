import {
  getPendingQueued,
  claimQueueItem,
  updateQueueItemStatus,
  removeFromQueue,
  resetStuckSyncingToQueued,
} from '../../lib/db';
import { transferStock } from '../stock-transfer/mockApi';
import useAppStore from '../../store/useAppStore';
import useStockStore from '../../store/stockStore';
import useRosterStore from '../../store/rosterStore';

/** Module-level lock — survives React remounts / Strict Mode. */
let reconcilePromise = null;
let hydratePromise = null;

/**
 * Restore optimistic UI from IndexedDB after a refresh or re-login.
 * Stock, ledger, and roster live in memory; the queue is the source of truth.
 * Safe to call multiple times — existing ledger/roster rows are not duplicated.
 */
export function hydrateFromIndexedDB() {
  if (hydratePromise) return hydratePromise;

  hydratePromise = (async () => {
    await resetStuckSyncingToQueued();
    const items = await getPendingQueued();

    for (const item of items) {
      if (item.type === 'stock_transfer' && item.payload) {
        useStockStore.getState().hydrateQueuedTransfer(item);
      } else if (item.type === 'shift_assignment' && item.payload) {
        useRosterStore.getState().hydrateQueuedAssignment(item.payload);
      }
    }

    await useAppStore.getState().refreshQueueCount();
  })().finally(() => {
    hydratePromise = null;
  });

  return hydratePromise;
}

/**
 * Flush queued actions in chronological order.
 * Concurrent callers share the same in-flight promise.
 */
export function reconcileQueue() {
  if (reconcilePromise) {
    return reconcilePromise.then((r) => ({ ...r, startedNow: false }));
  }

  const work = (async () => {
    const items = await getPendingQueued();
    if (items.length === 0) {
      return { synced: 0, failed: 0, total: 0 };
    }

    let synced = 0;
    let failed = 0;

    for (const item of items) {
      const claimed = await claimQueueItem(item.id);
      if (!claimed) continue;

      try {
        if (claimed.type === 'stock_transfer') {
          const {
            fromLocationId,
            toLocationId,
            itemId,
            quantity,
            sourceQuantityBefore,
          } = claimed.payload;

          const stockState = useStockStore.getState();
          const currentSourceQty =
            sourceQuantityBefore ??
            stockState.stockByLocation[fromLocationId]?.[itemId] ??
            0;

          await transferStock({
            fromLocationId,
            toLocationId,
            itemId,
            quantity,
            currentSourceQuantity: currentSourceQty,
          });

          useStockStore.getState().confirmQueuedTransfer(claimed.id);
        } else if (claimed.type === 'shift_assignment') {
          await new Promise((r) => setTimeout(r, 200 + Math.random() * 300));
          if (claimed.payload.staffId) {
            useRosterStore.getState().clearQueuedMove(claimed.payload.staffId);
          }
        }

        await updateQueueItemStatus(claimed.id, 'synced');
        await removeFromQueue(claimed.id);
        synced += 1;
      } catch (err) {
        const message = err?.message || 'Sync failed';
        const isNetwork =
          err?.errorType === 'NETWORK_ERROR' || /network error/i.test(message);

        if (claimed.type === 'stock_transfer' && isNetwork) {
          // Transient failure: same queue row stays retryable. Do not rollback
          // or append a second ledger entry — the next Online toggle retries it.
          await updateQueueItemStatus(claimed.id, 'queued', {
            errorMessage: message,
            errorType: 'NETWORK_ERROR',
          });
          useStockStore.getState().markQueuedTransferError(claimed.id, message);
          failed += 1;
          continue;
        }

        await updateQueueItemStatus(claimed.id, 'failed', {
          errorMessage: message,
          errorType: err?.errorType,
        });
        if (claimed.type === 'stock_transfer') {
          useStockStore.getState().failQueuedTransfer(claimed.id, message);
        }
        failed += 1;
      }
    }

    await useAppStore.getState().refreshQueueCount();
    return { synced, failed, total: items.length };
  })();

  reconcilePromise = work.finally(() => {
    reconcilePromise = null;
  });

  return work.then((r) => ({ ...r, startedNow: true }));
}
