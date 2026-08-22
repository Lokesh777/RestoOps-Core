import { useEffect, useRef, useState, useCallback } from 'react';
import styled, { keyframes, css } from 'styled-components';
import { getAllQueued, updateQueueItemStatus, removeFromQueue } from '../../lib/db';
import { transferStock } from '../stock-transfer/mockApi';
import useAppStore from '../../store/useAppStore';
import useStockStore from '../../store/stockStore';
import useRosterStore from '../../store/rosterStore';

/* ─── Animations ─── */

const slideUp = keyframes`
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
`;

const slideDown = keyframes`
  from { transform: translateY(0); opacity: 1; }
  to { transform: translateY(20px); opacity: 0; }
`;

/* ─── Styled Components ─── */

const Panel = styled.div`
  position: fixed;
  bottom: ${({ theme }) => theme.spacing.lg};
  right: ${({ theme }) => theme.spacing.lg};
  z-index: 200;
  animation: ${({ $closing }) => ($closing
    ? css`${slideDown} 300ms ease forwards`
    : css`${slideUp} 200ms ease`)};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    bottom: ${({ theme }) => theme.spacing.sm};
    right: ${({ theme }) => theme.spacing.sm};
    left: ${({ theme }) => theme.spacing.sm};
  }
`;

const Badge = styled.div`
  display: ${({ $visible }) => ($visible ? 'flex' : 'none')};
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  background: ${({ $syncing, theme }) =>
    $syncing ? theme.colors.info : theme.colors.warning};
  color: #fff;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 500;
  box-shadow: ${({ theme }) => theme.shadows.md};
  min-width: 200px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    min-width: 0;
    font-size: ${({ theme }) => theme.fontSizes.xs};
    padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  }
`;

const SpinnerIcon = styled.span`
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: ${keyframes`to { transform: rotate(360deg); }`} 0.6s linear infinite;
`;

const CheckIcon = styled.span`
  color: #fff;
  font-weight: 700;
`;

const Toast = styled.div`
  position: fixed;
  bottom: ${({ theme }) => theme.spacing.xl};
  right: ${({ theme }) => theme.spacing.lg};
  z-index: 201;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  background: ${({ $type, theme }) =>
    $type === 'success' ? theme.colors.success :
    $type === 'error' ? theme.colors.error :
    theme.colors.info};
  color: #fff;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 500;
  box-shadow: ${({ theme }) => theme.shadows.md};
  animation: ${slideUp} 200ms ease;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    bottom: ${({ theme }) => theme.spacing.lg};
    right: ${({ theme }) => theme.spacing.sm};
    left: ${({ theme }) => theme.spacing.sm};
    font-size: ${({ theme }) => theme.fontSizes.xs};
  }
`;

const _RetryButton = styled.button`
  padding: 2px 8px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: transparent;
  color: #fff;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  cursor: pointer;
  font-weight: 500;

  &:hover {
    background: rgba(255, 255, 255, 0.15);
  }
`;

/* ─── Component ─── */

/**
 * SyncStatusIndicator — floating bottom-right panel.
 * Shows pending queue count, auto-syncs when going online,
 * and displays toast feedback during reconciliation.
 */
export default function SyncStatusIndicator() {
  const isOffline = useAppStore((s) => s.isOffline);
  const queuedCount = useAppStore((s) => s.queuedCount);
  const refreshQueueCount = useAppStore((s) => s.refreshQueueCount);

  const [syncing, setSyncing] = useState(false);
  const [syncingCount, setSyncingingCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [closing, setClosing] = useState(false);
  const prevOfflineRef = useRef(isOffline);
  const syncingRef = useRef(false);

  const _ledger = useStockStore((s) => s.ledger);
  const clearQueuedMove = useRosterStore((s) => s.clearQueuedMove);

  const showToast = useCallback((message, type = 'info', duration = 3000) => {
    setToast({ message, type });
    setTimeout(() => {
      setClosing(true);
      setTimeout(() => {
        setToast(null);
        setClosing(false);
      }, 300);
    }, duration);
  }, []);

  /**
   * Process all queued actions sequentially.
   * Each stock_transfer calls mockApi.transferStock with stored payload.
   * Each shift_assignment resolves immediately (no real API).
   */
  const processQueue = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);

    try {
      const items = await getAllQueued();
      if (items.length === 0) {
        setSyncing(false);
        syncingRef.current = false;
        return;
      }

      setSyncingingCount(items.length);
      showToast(`Syncing ${items.length} queued action${items.length > 1 ? 's' : ''}...`, 'info', 2000);

      let synced = 0;
      let failed = 0;

      for (const item of items) {
        // Mark as syncing
        await updateQueueItemStatus(item.id, 'syncing');

        try {
          if (item.type === 'stock_transfer') {
            const { fromLocationId, toLocationId, itemId, quantity } = item.payload;

            // Use the same source snapshot logic — get current stock from store
            const stockState = useStockStore.getState();
            const currentSourceQty = stockState.stockByLocation[fromLocationId]?.[itemId] ?? 0;

            await transferStock({
              fromLocationId,
              toLocationId,
              itemId,
              quantity,
              currentSourceQuantity: currentSourceQty,
            });

            // Confirm the matching ledger entry
            const currentLedger = useStockStore.getState().ledger;
            const matchingEntry = currentLedger.find(
              (e) => e.type !== 'confirmed' &&
                e.itemId === itemId &&
                e.fromLocationId === fromLocationId &&
                e.toLocationId === toLocationId &&
                e.quantity === quantity &&
                (e.status === 'queued' || e.status === 'syncing')
            );
            if (matchingEntry) {
              useStockStore.setState((state) => ({
                ledger: state.ledger.map((e) =>
                  e.id === matchingEntry.id ? { ...e, status: 'confirmed' } : e
                ),
              }));
            }
          } else if (item.type === 'shift_assignment') {
            // Simulate short network delay for shift assignments
            await new Promise((r) => setTimeout(r, 200 + Math.random() * 300));

            // Clear the queued badge on the roster
            if (item.payload.staffId) {
              clearQueuedMove(item.payload.staffId);
            }
          }

          await updateQueueItemStatus(item.id, 'synced');
          synced += 1;
        } catch (err) {
          await updateQueueItemStatus(item.id, 'failed', { errorMessage: err.message || 'Sync failed' });
          failed += 1;
        }

        setSyncingingCount((c) => Math.max(0, c - 1));
      }

      // Brief delay then remove synced items from IndexedDB
      await new Promise((r) => setTimeout(r, 800));
      for (const item of items) {
        const updated = await getAllQueued();
        const stillQueued = updated.find((q) => q.id === item.id);
        if (stillQueued && stillQueued.status === 'synced') {
          await removeFromQueue(item.id);
        }
      }

      await refreshQueueCount();

      if (failed > 0) {
        showToast(`${synced} synced, ${failed} failed`, 'error');
      } else {
        showToast('All actions synced', 'success');
      }
    } catch (err) {
      showToast('Sync error: ' + err.message, 'error');
    } finally {
      setSyncing(false);
      syncingRef.current = false;
      setSyncingingCount(0);
    }
  }, [showToast, refreshQueueCount, clearQueuedMove]);

  // Reconcile: when user flips back online, auto-process queue
  useEffect(() => {
    const wasOffline = prevOfflineRef.current;
    prevOfflineRef.current = isOffline;

    if (wasOffline && !isOffline) {
      processQueue();
    }
  }, [isOffline, processQueue]);

  // Refresh count on mount
  useEffect(() => {
    refreshQueueCount();
  }, [refreshQueueCount]);

  const hasItems = queuedCount > 0 || syncing;

  return (
    <>
      <Panel $closing={closing}>
        <Badge $visible={hasItems} $syncing={syncing}>
          {syncing ? (
            <>
              <SpinnerIcon />
              Syncing {syncingCount} action{syncingCount !== 1 ? 's' : ''}...
            </>
          ) : (
            <>
              <CheckIcon>{queuedCount}</CheckIcon>
              {queuedCount} action{queuedCount !== 1 ? 's' : ''} pending sync
            </>
          )}
        </Badge>
      </Panel>

      {toast && (
        <Toast $type={toast.type} $closing={closing}>
          {toast.message}
        </Toast>
      )}
    </>
  );
}
