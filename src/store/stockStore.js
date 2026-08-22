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
   *   3. Append a 'queued' ledger entry
   *   4. Write the action to IndexedDB via addToQueue
   *   5. Refresh the queue count badge
   */
  initiateTransfer: async (fromLocationId, toLocationId, itemId, quantity) => {
    const { stockByLocation } = get();
    const isOffline = useAppStore.getState().isOffline;

    // ── 1. Snapshot for rollback ──
    const previousStock = cloneStock(stockByLocation);

    // ── 2. Optimistic update ──
    const optimisticStock = cloneStock(stockByLocation);
    optimisticStock[fromLocationId][itemId] =
      (optimisticStock[fromLocationId][itemId] ?? 0) - quantity;
    optimisticStock[toLocationId][itemId] =
      (optimisticStock[toLocationId][itemId] ?? 0) + quantity;

    ledgerCounter += 1;
    const ledgerId = `LEDGER-${String(ledgerCounter).padStart(4, '0')}`;

    // ── 3. Append ledger entry (status differs for offline) ──
    const ledgerEntry = {
      id: ledgerId,
      fromLocationId,
      toLocationId,
      itemId,
      quantity,
      status: isOffline ? 'queued' : 'pending',
      errorMessage: null,
      timestamp: Date.now(),
    };

    set({
      stockByLocation: optimisticStock,
      ledger: [...get().ledger, ledgerEntry],
    });

    // ── 4a. OFFLINE: queue the action, don't call API ──
    if (isOffline) {
      await addToQueue({
        type: 'stock_transfer',
        payload: { fromLocationId, toLocationId, itemId, quantity },
      });
      useAppStore.getState().refreshQueueCount();
      return;
    }

    // ── 4b. ONLINE: call backend as before ──
    const currentSourceQty = previousStock[fromLocationId][itemId] ?? 0;

    try {
      await transferStock({
        fromLocationId,
        toLocationId,
        itemId,
        quantity,
        currentSourceQuantity: currentSourceQty,
      });

      // ── 5. Success: confirm the ledger entry ──
      set((state) => ({
        ledger: state.ledger.map((entry) =>
          entry.id === ledgerId ? { ...entry, status: 'confirmed' } : entry
        ),
      }));
    } catch (err) {
      // ── 6. Failure: rollback stock + mark ledger failed ──
      set((state) => ({
        stockByLocation: previousStock,
        ledger: state.ledger.map((entry) =>
          entry.id === ledgerId
            ? { ...entry, status: 'failed', errorMessage: err.message }
            : entry
        ),
      }));
    }
  },
}));

export default useStockStore;
