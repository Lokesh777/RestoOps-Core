import { useState, useMemo, useRef } from 'react';
import styled, { keyframes } from 'styled-components';
import { locations, getRawMaterial } from '../../data/stockData';
import { rawMaterials } from '../../data/bomData';
import useStockStore from '../../store/stockStore';
import useAppStore from '../../store/useAppStore';

/* ─── Animations ─── */

const flashGreen = keyframes`
  0% { background: rgba(34,197,94,0.25); }
  100% { background: transparent; }
`;

const flashRed = keyframes`
  0% { background: rgba(239,68,68,0.25); }
  100% { background: transparent; }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

/* ─── Styled Components ─── */

const Container = styled.div`
  max-width: 960px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing.lg};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    padding: ${({ theme }) => theme.spacing.md};
  }
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.xl};
  color: ${({ theme }) => theme.colors.textPrimary};
  font-weight: 600;
  margin-bottom: ${({ theme }) => theme.spacing.lg};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    font-size: ${({ theme }) => theme.fontSizes.lg};
    margin-bottom: ${({ theme }) => theme.spacing.md};
  }
`;

const SectionTitle = styled.h2`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  color: ${({ theme }) => theme.colors.textPrimary};
  font-weight: 600;
  margin: ${({ theme }) => theme.spacing.lg} 0 ${({ theme }) => theme.spacing.sm};
`;

const Form = styled.form`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  align-items: end;
  flex-wrap: wrap;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => theme.spacing.md};
  box-shadow: ${({ theme }) => theme.shadows.sm};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    flex-direction: column;
    align-items: stretch;
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const Label = styled.label`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-weight: 500;
`;

const Select = styled.select`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ theme }) => theme.colors.surface};
  font-size: ${({ theme }) => theme.fontSizes.base};
  color: ${({ theme }) => theme.colors.textPrimary};
  min-width: 150px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    min-width: 0;
    width: 100%;
  }

  &:disabled {
    opacity: 0.5;
  }
`;

const Input = styled.input`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: ${({ theme }) => theme.fontSizes.base};
  color: ${({ theme }) => theme.colors.textPrimary};
  width: 100px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 100%;
  }

  &:disabled {
    opacity: 0.5;
  }
`;

const SubmitButton = styled.button`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ $disabled, theme }) =>
    $disabled ? theme.colors.neutral[300] : theme.colors.primary};
  color: ${({ $disabled, theme }) => ($disabled ? theme.colors.neutral[600] : '#fff')};
  font-size: ${({ theme }) => theme.fontSizes.base};
  font-weight: 500;
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  white-space: nowrap;
`;

const ValidationError = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.error};
  margin-top: 2px;
`;

/* ─── Stock Table ─── */

const StockTableWrapper = styled.div`
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  box-shadow: ${({ theme }) => theme.shadows.sm};
`;

const StockTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  background: ${({ theme }) => theme.colors.surface};
  min-width: 480px;
`;

const Th = styled.th`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  background: ${({ theme }) => theme.colors.neutral[100]};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.textPrimary};
  text-align: left;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

const Td = styled.td`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textPrimary};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  transition: background 300ms ease;
  animation: ${({ $flash }) =>
    $flash === 'green'
      ? `${flashGreen} 800ms ease`
      : $flash === 'red'
        ? `${flashRed} 800ms ease`
        : 'none'};
`;

const Tr = styled.tr`
  &:last-child ${Td} {
    border-bottom: none;
  }
`;

/* ─── Ledger ─── */

const LedgerList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const LedgerEntry = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  box-shadow: ${({ theme }) => theme.shadows.sm};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    flex-direction: column;
    align-items: flex-start;
    gap: ${({ theme }) => theme.spacing.xs};
  }
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  flex-shrink: 0;
  width: 90px;
  justify-content: center;
`;

const QueuedBadge = styled(StatusBadge)`
  background: ${({ theme }) => theme.colors.warning}33;
  color: ${({ theme }) => theme.colors.warning};
`;

const PendingBadge = styled(StatusBadge)`
  background: ${({ theme }) => theme.colors.neutral[200]};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const ConfirmedBadge = styled(StatusBadge)`
  background: ${({ theme }) => theme.colors.successLight}33;
  color: ${({ theme }) => theme.colors.successDark};
`;

const FailedBadge = styled(StatusBadge)`
  background: ${({ theme }) => theme.colors.errorLight}33;
  color: ${({ theme }) => theme.colors.errorDark};
`;

const SpinnerIcon = styled.span`
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid ${({ theme }) => theme.colors.neutral[400]};
  border-top-color: transparent;
  border-radius: 50%;
  animation: ${spin} 0.6s linear infinite;
`;

const CheckIcon = styled.span`
  color: ${({ theme }) => theme.colors.success};
`;

const XIcon = styled.span`
  color: ${({ theme }) => theme.colors.error};
`;

const EntryDetail = styled.span`
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const EntryTime = styled.span`
  color: ${({ theme }) => theme.colors.textMuted};
  margin-left: auto;
  white-space: nowrap;
  font-size: ${({ theme }) => theme.fontSizes.xs};
`;

const EntryError = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.error};
`;

/* ─── Main Component ─── */

export default function StockTransfer() {
  const stockByLocation = useStockStore((s) => s.stockByLocation);
  const ledger = useStockStore((s) => s.ledger);
  const initiateTransfer = useStockStore((s) => s.initiateTransfer);
  const currentUser = useAppStore((s) => s.currentUser);

  const isManager = currentUser?.role === 'manager';

  /** Outlet staff can only transfer FROM their own location */
  const sourceLocations = useMemo(
    () => isManager ? locations : locations.filter((l) => l.id === currentUser?.locationId),
    [isManager, currentUser?.locationId]
  );

  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [itemId, setItemId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [inFlight, setInFlight] = useState(false);
  const submittingRef = useRef(false);

  const sourceQty = useMemo(() => {
    if (!fromId || !itemId) return 0;
    return stockByLocation[fromId]?.[itemId] ?? 0;
  }, [stockByLocation, fromId, itemId]);

  const requestedQty = parseFloat(quantity) || 0;
  const isInsufficient = requestedQty > 0 && requestedQty > sourceQty;
  const canSubmit = fromId && toId && fromId !== toId && itemId && requestedQty > 0 && !isInsufficient && !inFlight;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit || submittingRef.current) return;

    submittingRef.current = true;
    setInFlight(true);
    try {
      await initiateTransfer(fromId, toId, itemId, requestedQty);
    } finally {
      submittingRef.current = false;
      setInFlight(false);
      setQuantity('');
    }
  };

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const sortedLedger = useMemo(() => [...ledger].reverse(), [ledger]);

  return (
    <Container>
      <Title>Stock Transfer Ledger</Title>

      <Form onSubmit={handleSubmit}>
        <Field>
          <Label htmlFor="from-loc">From</Label>
          <Select
            id="from-loc"
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            disabled={inFlight}
          >
            <option value="">Select source</option>
            {sourceLocations.map((loc) => (
              <option key={loc.id} value={loc.id}>{loc.name}</option>
            ))}
          </Select>
        </Field>

        <Field>
          <Label htmlFor="to-loc">To</Label>
          <Select
            id="to-loc"
            value={toId}
            onChange={(e) => setToId(e.target.value)}
            disabled={inFlight}
          >
            <option value="">Select destination</option>
            {locations
              .filter((loc) => loc.id !== fromId)
              .map((loc) => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
          </Select>
        </Field>

        <Field>
          <Label htmlFor="item">Item</Label>
          <Select
            id="item"
            value={itemId}
            onChange={(e) => setItemId(e.target.value)}
            disabled={inFlight}
          >
            <option value="">Select item</option>
            {rawMaterials.map((rm) => (
              <option key={rm.id} value={rm.id}>{rm.name}</option>
            ))}
          </Select>
        </Field>

        <Field>
          <Label htmlFor="qty">Quantity</Label>
          <Input
            id="qty"
            type="number"
            min="0.1"
            step="0.5"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            disabled={inFlight}
          />
          {isInsufficient && (
            <ValidationError>
              Max available: {sourceQty}
            </ValidationError>
          )}
        </Field>

        <SubmitButton type="submit" $disabled={!canSubmit}>
          {inFlight ? 'Transferring...' : 'Transfer'}
        </SubmitButton>
      </Form>

      <SectionTitle>Live Stock Levels</SectionTitle>
      <StockTableWrapper>
        <StockTable>
          <thead>
            <tr>
              <Th>Item</Th>
              {locations.map((loc) => (
                <Th key={loc.id}>{loc.name}</Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rawMaterials.map((rm) => (
              <Tr key={rm.id}>
                <Td>{rm.name} ({rm.unit})</Td>
                {locations.map((loc) => {
                  const qty = stockByLocation[loc.id]?.[rm.id] ?? 0;
                  return <Td key={loc.id}>{qty}</Td>;
                })}
              </Tr>
            ))}
          </tbody>
        </StockTable>
      </StockTableWrapper>

      <SectionTitle>Transfer Ledger</SectionTitle>
      <LedgerList>
        {sortedLedger.length === 0 && (
          <EntryDetail>No transfers yet.</EntryDetail>
        )}
        {sortedLedger.map((entry) => {
          const rm = getRawMaterial(entry.itemId);
          const from = locations.find((l) => l.id === entry.fromLocationId);
          const to = locations.find((l) => l.id === entry.toLocationId);

          return (
            <LedgerEntry key={entry.id}>
              {entry.status === 'queued' && (
                <QueuedBadge>Queued</QueuedBadge>
              )}
              {entry.status === 'pending' && (
                <PendingBadge><SpinnerIcon /> Pending</PendingBadge>
              )}
              {entry.status === 'confirmed' && (
                <ConfirmedBadge><CheckIcon /> Confirmed</ConfirmedBadge>
              )}
              {entry.status === 'failed' && (
                <FailedBadge><XIcon /> Failed</FailedBadge>
              )}
              <EntryDetail>
                {entry.quantity} {rm?.unit} of {rm?.name} — {from?.name} → {to?.name}
              </EntryDetail>
              {entry.status === 'failed' && (
                <EntryError>{entry.errorMessage}</EntryError>
              )}
              {entry.status === 'queued' && entry.errorMessage && (
                <EntryError>{entry.errorMessage} — will retry when Online</EntryError>
              )}
              <EntryTime>{formatTime(entry.timestamp)}</EntryTime>
            </LedgerEntry>
          );
        })}
      </LedgerList>
    </Container>
  );
}
