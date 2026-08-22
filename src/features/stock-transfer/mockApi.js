let transferCounter = 0;

function makeError(errorType, message) {
  const err = new Error(message);
  err.errorType = errorType;
  err.success = false;
  return err;
}

/**
 * Simulate a backend stock-transfer call.
 *
 * @param {object} params
 * @param {string} params.fromLocationId
 * @param {string} params.toLocationId
 * @param {string} params.itemId
 * @param {number} params.quantity
 * @param {number} params.currentSourceQuantity - actual quantity in source (for deterministic insufficient check)
 * @returns {Promise<{success: true, transferId: string} | {success: false, errorType: string, message: string}>}
 */
export function transferStock({ fromLocationId: _from, toLocationId: _to, itemId: _item, quantity, currentSourceQuantity }) {
  return new Promise((resolve, reject) => {
    const delay = 400 + Math.random() * 500;

    setTimeout(() => {
      // Deterministic: insufficient stock if quantity exceeds what the source actually holds
      if (quantity > currentSourceQuantity) {
        reject(makeError(
          'INSUFFICIENT_STOCK',
          `Insufficient stock: requested ${quantity} but only ${currentSourceQuantity} available.`,
        ));
        return;
      }

      // Random: ~20% network-style failure
      if (Math.random() < 0.2) {
        reject(makeError(
          'NETWORK_ERROR',
          'Network error: transfer could not be confirmed by the server.',
        ));
        return;
      }

      transferCounter += 1;
      resolve({
        success: true,
        transferId: `TXN-${String(transferCounter).padStart(4, '0')}`,
      });
    }, delay);
  });
}
