import { create } from 'zustand';
import { initialStock } from '../data/stockData';
import { transferStock } from '../features/stock-transfer/mockApi';
import { addToQueue } from '../lib/db';
import useAppStore from './useAppStore';

/** Deep-clone a plain object (stock snapshot) */
function cloneStock(stock) {
  const out = {};
  for (const loc of Object.keys(stock)) {
    out[loc] = { ...stock[loc] };
  }
  return out;
}

function applyMove(stock, fromLocationId, toLocationId, itemId, quantity) {
  const next = cloneStock(stock);
  next[fromLocationId][itemId] = (next[fromLocationId][itemId] ?? 0) - quantity;
  next[toLocationId][itemId] = (next[toLocationId][itemId] ?? 0) + quantity;
  return next;
}

let ledgerCounter = 0;

const useStockStore = create((set, get) => ({
  /** { [locationId]: { [rawMaterialId]: quantity } } */
  stockByLocation: cloneStock(initialStock),

  /** Array of transfer records, most recent last */
  ledger: [],

  /**
   * Initiate an optimistic stock transfer.
   *
   * Online flow:
   *   1. Snapshot current stock for rollback
   *   2. IMMEDIATELY deduct from source, add to destination (optimistic)
   *   3. Append a 'pending' ledger entry
   *   4. Await mockApi.transferStock
   *   5. On success → mark ledger entry 'confirmed'
   *   6. On failure → RESTORE stock to the pre-transfer snapshot,
   *      mark ledger entry 'failed' with the error message
   *
   * Offline flow:
   *   1. Snapshot current stock for rollback
   *   2. IMMEDIATELY deduct from source, add to destination (optimistic)
   *   3. Write the action to IndexedDB (queue id is the ledger correlation key)
   *   4. Append a 'queued' ledger entry
   *   5. Refresh the queue count badge
   */
  initiateTransfer: async (fromLocationId, toLocationId, itemId, quantity) => {
    const { stockByLocation } = get();
    const isOffline = useAppStore.getState().isOffline;

    const previousStock = cloneStock(stockByLocation);
    const optimisticStock = applyMove(
      stockByLocation,
      fromLocationId,
      toLocationId,
      itemId,
      quantity,
    );

    ledgerCounter += 1;
    const ledgerId = `LEDGER-${String(ledgerCounter).padStart(4, '0')}`;
    const currentSourceQty = previousStock[fromLocationId][itemId] ?? 0;

    const baseEntry = {
      id: ledgerId,
      fromLocationId,
      toLocationId,
      itemId,
      quantity,
      errorMessage: null,
      timestamp: Date.now(),
    };

    if (isOffline) {
      try {
        const queueId = await addToQueue({
          type: 'stock_transfer',
          payload: {
            fromLocationId,
            toLocationId,
            itemId,
            quantity,
            ledgerId,
            sourceQuantityBefore: currentSourceQty,
          },
        });

        const alreadyHydrated = get().ledger.some((e) => e.queueId === queueId);
        if (alreadyHydrated) {
          await useAppStore.getState().refreshQueueCount();
          return;
        }

        set({
          stockByLocation: optimisticStock,
          ledger: [...get().ledger, { ...baseEntry, status: 'queued', queueId }],
        });
        await useAppStore.getState().refreshQueueCount();
      } catch (err) {
        set((state) => ({
          stockByLocation: previousStock,
          ledger: [...state.ledger, {
            ...baseEntry,
            status: 'failed',
            errorMessage: err.message || 'Failed to queue offline transfer',
          }],
        }));
      }
      return;
    }

    set({
      stockByLocation: optimisticStock,
      ledger: [...get().ledger, { ...baseEntry, status: 'pending' }],
    });

    try {
      await transferStock({
        fromLocationId,
        toLocationId,
        itemId,
        quantity,
        currentSourceQuantity: currentSourceQty,
      });

      set((state) => ({
        ledger: state.ledger.map((entry) =>
          entry.id === ledgerId ? { ...entry, status: 'confirmed' } : entry
        ),
      }));
    } catch (err) {
      const message = err?.message || 'Transfer failed';
      set((state) => ({
        stockByLocation: previousStock,
        ledger: state.ledger.map((entry) =>
          entry.id === ledgerId
            ? { ...entry, status: 'failed', errorMessage: message }
            : entry
        ),
      }));
    } finally {
      const stillPending = get().ledger.find(
        (entry) => entry.id === ledgerId && entry.status === 'pending'
      );
      if (stillPending) {
        set((state) => ({
          stockByLocation: previousStock,
          ledger: state.ledger.map((entry) =>
            entry.id === ledgerId
              ? { ...entry, status: 'failed', errorMessage: 'Transfer did not complete' }
              : entry
          ),
        }));
      }
    }
  },

  /** Replay a queued transfer after refresh (stock/ledger are in-memory only). */
  hydrateQueuedTransfer: (item) => {
    const payload = item?.payload;
    if (!payload) return;

    const queueId = item.id;
    const already = get().ledger.some(
      (e) => e.queueId === queueId || (payload.ledgerId && e.id === payload.ledgerId)
    );
    if (already) return;

    const { fromLocationId, toLocationId, itemId, quantity, ledgerId } = payload;
    set((state) => ({
      stockByLocation: applyMove(
        state.stockByLocation,
        fromLocationId,
        toLocationId,
        itemId,
        quantity,
      ),
      ledger: [
        ...state.ledger,
        {
          id: ledgerId || `LEDGER-Q-${queueId}`,
          queueId,
          fromLocationId,
          toLocationId,
          itemId,
          quantity,
          status: 'queued',
          errorMessage: null,
          timestamp: item.timestamp,
        },
      ],
    }));
  },

  confirmQueuedTransfer: (queueId) => {
    set((state) => ({
      ledger: state.ledger.map((entry) =>
        entry.queueId === queueId || entry.id === queueId
          ? { ...entry, status: 'confirmed', errorMessage: null }
          : entry
      ),
    }));
  },

  /** Keep the same ledger row queued after a transient sync error (no rollback, no duplicate). */
  markQueuedTransferError: (queueId, errorMessage) => {
    set((state) => ({
      ledger: state.ledger.map((entry) =>
        entry.queueId === queueId || entry.id === queueId
          ? { ...entry, status: 'queued', errorMessage }
          : entry
      ),
    }));
  },

  failQueuedTransfer: (queueId, errorMessage) => {
    const entry = get().ledger.find(
      (e) => e.queueId === queueId && (e.status === 'queued' || e.status === 'syncing')
    );
    set((state) => {
      let stockByLocation = state.stockByLocation;
      if (entry) {
        stockByLocation = applyMove(
          state.stockByLocation,
          entry.toLocationId,
          entry.fromLocationId,
          entry.itemId,
          entry.quantity,
        );
      }
      return {
        stockByLocation,
        ledger: state.ledger.map((e) =>
          e.queueId === queueId
            ? { ...e, status: 'failed', errorMessage }
            : e
        ),
      };
    });
  },
}));

export default useStockStore;
