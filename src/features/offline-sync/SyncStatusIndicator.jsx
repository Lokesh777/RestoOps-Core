import { useEffect, useRef, useState, useCallback } from 'react';
import styled, { keyframes, css } from 'styled-components';
import useAppStore from '../../store/useAppStore';
import { reconcileQueue } from './reconcileQueue';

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
 * Shows pending queue count and auto-syncs only on an Offline → Online toggle.
 */
export default function SyncStatusIndicator() {
  const isOffline = useAppStore((s) => s.isOffline);
  const queuedCount = useAppStore((s) => s.queuedCount);
  const refreshQueueCount = useAppStore((s) => s.refreshQueueCount);

  const [syncing, setSyncing] = useState(false);
  const [syncingCount, setSyncingCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [closing, setClosing] = useState(false);
  const prevOfflineRef = useRef(isOffline);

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

  const runReconcile = useCallback(async () => {
    setSyncing(true);
    try {
      const result = await reconcileQueue();
      if (!result?.startedNow || result.total === 0) return;

      setSyncingCount(result.total);
      if (result.failed > 0) {
        showToast(`${result.synced} synced, ${result.failed} failed`, 'error');
      } else {
        showToast('All actions synced', 'success');
      }
    } catch (err) {
      showToast('Sync error: ' + err.message, 'error');
    } finally {
      setSyncing(false);
      setSyncingCount(0);
      await refreshQueueCount();
    }
  }, [showToast, refreshQueueCount]);

  // Reconcile once per offline → online transition (not on mount / login).
  useEffect(() => {
    const wasOffline = prevOfflineRef.current;
    prevOfflineRef.current = isOffline;

    if (wasOffline && !isOffline) {
      runReconcile();
    }
  }, [isOffline, runReconcile]);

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
