import { create } from 'zustand';
import { initialStock } from '../data/stockData';
import { transferStock } from '../features/stock-transfer/mockApi';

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
   * Flow:
   *   1. Snapshot current stock for rollback
   *   2. IMMEDIATELY deduct from source, add to destination (optimistic)
   *   3. Append a 'pending' ledger entry
   *   4. Await mockApi.transferStock
   *   5. On success → mark ledger entry 'confirmed'
   *   6. On failure → RESTORE stock to the pre-transfer snapshot,
   *      mark ledger entry 'failed' with the error message
   *
   * The rollback is critical: users see instant feedback (step 2), but if the
   * backend rejects the transfer the UI snaps back to the correct state.
   */
  initiateTransfer: async (fromLocationId, toLocationId, itemId, quantity) => {
    const { stockByLocation } = get();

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

    // ── 3. Append pending ledger entry ──
    const pendingEntry = {
      id: ledgerId,
      fromLocationId,
      toLocationId,
      itemId,
      quantity,
      status: 'pending',
      errorMessage: null,
      timestamp: Date.now(),
    };

    set({
      stockByLocation: optimisticStock,
      ledger: [...get().ledger, pendingEntry],
    });

    // ── 4. Call backend ──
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
