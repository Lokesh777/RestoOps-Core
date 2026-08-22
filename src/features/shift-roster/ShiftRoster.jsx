import { useState, useCallback, useMemo, memo, Fragment } from 'react';
import styled, { useTheme } from 'styled-components';
import { DndContext, DragOverlay, useDraggable, useDroppable } from '@dnd-kit/core';
import { staff, DAYS, STATIONS, getMinRequired } from '../../data/rosterData';
import useRosterStore, {
  selectUnassignedStaff,
  selectUnderstaffedSlots,
  selectAllUnderstaffedSlots,
} from '../../store/rosterStore';

/* ─── Styled Components ─── */

const Layout = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.lg};
  min-height: calc(100vh - 48px);
`;

const Sidebar = styled.aside`
  width: 200px;
  flex-shrink: 0;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => theme.spacing.md};
  box-shadow: ${({ theme }) => theme.shadows.sm};
  display: flex;
  flex-direction: column;
  max-height: 60vh;
  overflow-y: auto;
`;

const SidebarTitle = styled.h3`
  font-size: ${({ theme }) => theme.fontSizes.base};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.textPrimary};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const StaffCard = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.sm};
  background: ${({ $isDragging, theme }) =>
    $isDragging ? theme.colors.neutral[200] : theme.colors.neutral[50]};
  border: 1px solid ${({ $isDragging, theme }) =>
    $isDragging ? theme.colors.primary : theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  cursor: grab;
  opacity: ${({ $isDragging }) => ($isDragging ? 0.5 : 1)};
  user-select: none;
  transition: background 120ms, border-color 120ms;

  &:active {
    cursor: grabbing;
  }
`;

const StaffInfo = styled.div`
  display: flex;
  flex-direction: column;
`;

const StaffName = styled.span`
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textPrimary};
`;

const StaffRole = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ $role, theme }) =>
    $role === 'kitchen' ? theme.colors.info : theme.colors.success};
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const PoolLabel = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  margin-top: auto;
  text-align: center;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.xl};
  color: ${({ theme }) => theme.colors.textPrimary};
  font-weight: 600;
`;

const ShiftTabs = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const ShiftTab = styled.button`
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.colors.surface};
  color: ${({ $active, theme }) =>
    $active ? '#ffffff' : theme.colors.textPrimary};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 500;
  cursor: pointer;
  transition: all 120ms;

  &:hover {
    background: ${({ $active, theme }) =>
      $active ? theme.colors.primaryDark : theme.colors.neutral[100]};
  }
`;

const SummaryBar = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.lg};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  background: ${({ $hasIssues, theme }) =>
    $hasIssues ? theme.colors.errorLight + '18' : theme.colors.successLight + '18'};
  border: 1px solid ${({ $hasIssues, theme }) =>
    $hasIssues ? theme.colors.error : theme.colors.success};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`;

const SummaryItem = styled.span`
  color: ${({ $color }) => $color};
  font-weight: 500;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 80px repeat(${DAYS.length}, 1fr);
  gap: 1px;
  background: ${({ theme }) => theme.colors.border};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  overflow: hidden;
`;

const GridHeader = styled.div`
  padding: ${({ theme }) => theme.spacing.sm};
  background: ${({ theme }) => theme.colors.neutral[100]};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.textPrimary};
  text-align: ${({ $align }) => $align ?? 'center'};
`;

const StationLabel = styled.div`
  padding: ${({ theme }) => theme.spacing.sm};
  background: ${({ theme }) => theme.colors.neutral[50]};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 500;
  color: ${({ $station, theme }) =>
    $station === 'Kitchen' ? theme.colors.info : theme.colors.success};
  display: flex;
  align-items: center;
  justify-content: center;
`;

const SlotCell = styled.div`
  min-height: 80px;
  padding: ${({ theme }) => theme.spacing.xs};
  background: ${({ $isUnderstaffed, $isOverstaffed, theme }) =>
    $isUnderstaffed
      ? theme.colors.errorLight + '18'
      : $isOverstaffed
        ? theme.colors.warningLight + '18'
        : theme.colors.surface};
  border: 2px solid ${({ $isUnderstaffed, theme }) =>
    $isUnderstaffed ? theme.colors.error : 'transparent'};
  transition: background 120ms, border-color 120ms;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const Badge = styled.span`
  position: absolute;
  top: 2px;
  right: 4px;
  font-size: 10px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ $variant, theme }) =>
    $variant === 'error' ? theme.colors.error : theme.colors.warning};
  color: #ffffff;
`;

const AssignedStaffCard = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px ${({ theme }) => theme.spacing.xs};
  background: ${({ $role, theme }) =>
    $role === 'kitchen' ? theme.colors.info + '18' : theme.colors.success + '18'};
  border: 1px solid ${({ $role, theme }) =>
    $role === 'kitchen' ? theme.colors.infoLight : theme.colors.successLight};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  cursor: grab;
  user-select: none;

  &:active {
    cursor: grabbing;
  }
`;

const AssignedName = styled.span`
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textPrimary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
`;

const RemoveButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.errorLight};
  color: ${({ theme }) => theme.colors.error};
  font-size: 10px;
  cursor: pointer;
  flex-shrink: 0;
  line-height: 1;
  padding: 0;

  &:hover {
    background: ${({ theme }) => theme.colors.error};
    color: #ffffff;
  }
`;

/* ─── Draggable Staff Card ─── */

function DraggableStaffCard({ member }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: member.id,
    data: { staffId: member.id },
  });

  return (
    <StaffCard ref={setNodeRef} $isDragging={isDragging} {...listeners} {...attributes}>
      <StaffInfo>
        <StaffName>{member.name}</StaffName>
        <StaffRole $role={member.role}>{member.role}</StaffRole>
      </StaffInfo>
    </StaffCard>
  );
}

const EMPTY_ARRAY = [];

/* ─── Droppable Slot ─── */

const DroppableSlot = memo(function DroppableSlot({ day, shift, station }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${day}-${shift}-${station}`,
    data: { day, shift, station },
  });

  const assignedIds = useRosterStore((s) => s.assignments[`${day}-${shift}-${station}`] ?? EMPTY_ARRAY);
  const minRequired = getMinRequired(day, shift, station);
  const isUnderstaffed = assignedIds.length < minRequired;
  const isOverstaffed = assignedIds.length > minRequired;

  const assignedStaff = useMemo(
    () => assignedIds.map((id) => staff.find((s) => s.id === id)).filter(Boolean),
    [assignedIds]
  );

  return (
    <SlotCell
      ref={setNodeRef}
      $isUnderstaffed={isUnderstaffed}
      $isOverstaffed={isOverstaffed && !isUnderstaffed}
      style={{
        background: isOver
          ? 'rgba(59, 130, 246, 0.08)'
          : undefined,
      }}
    >
      <div style={{ position: 'relative' }}>
        {isUnderstaffed && (
          <Badge $variant="error">
            {assignedIds.length}/{minRequired}
          </Badge>
        )}
        {isOverstaffed && !isUnderstaffed && (
          <Badge $variant="warning">
            {assignedIds.length}/{minRequired}
          </Badge>
        )}
      </div>
      {assignedStaff.map((member) => (
        <DraggableAssignedCard
          key={member.id}
          member={member}
          day={day}
          shift={shift}
          station={station}
        />
      ))}
    </SlotCell>
  );
});

/* ─── Draggable Assigned Card (for moving between slots) ─── */

function DraggableAssignedCard({ member, day, shift, station }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `assigned-${member.id}`,
    data: {
      staffId: member.id,
      fromDay: day,
      fromShift: shift,
      fromStation: station,
    },
  });

  const removeStaff = useRosterStore((s) => s.removeStaffFromSlot);
  const isQueued = useRosterStore((s) => !!s.queuedMoves[member.id]);

  const handleRemove = (e) => {
    e.preventDefault();
    e.stopPropagation();
    removeStaff(member.id, day, shift, station);
  };

  const stopDrag = (e) => {
    e.stopPropagation();
  };

  return (
    <AssignedStaffCard
      ref={setNodeRef}
      $role={member.role}
      style={{ opacity: isDragging ? 0.4 : 1 }}
    >
      <AssignedName {...listeners} {...attributes}>
        {member.name}
      </AssignedName>
      {isQueued && (
        <span style={{
          fontSize: '9px',
          padding: '1px 4px',
          background: '#f59e0b',
          color: '#fff',
          borderRadius: '3px',
          fontWeight: 700,
          marginRight: '4px',
        }}>Q</span>
      )}
      <RemoveButton
        type="button"
        onPointerDown={stopDrag}
        onMouseDown={stopDrag}
        onClick={handleRemove}
        title="Remove from slot"
      >
        ×
      </RemoveButton>
    </AssignedStaffCard>
  );
}

/* ─── Overlay Card ─── */

function OverlayCard({ member }) {
  if (!member) return null;
  return (
    <StaffCard $isDragging style={{ width: 180, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
      <StaffInfo>
        <StaffName>{member.name}</StaffName>
        <StaffRole $role={member.role}>{member.role}</StaffRole>
      </StaffInfo>
    </StaffCard>
  );
}

/* ─── Main Component ─── */

export default function ShiftRoster() {
  const [activeShift, setActiveShift] = useState('Morning');
  const [activeMember, setActiveMember] = useState(null);

  const assignments = useRosterStore((s) => s.assignments);
  const assignStaff = useRosterStore((s) => s.assignStaffToSlot);
  const moveStaff = useRosterStore((s) => s.moveStaffBetweenSlots);

  const unassignedStaff = useMemo(() => selectUnassignedStaff({ assignments }), [assignments]);
  const currentUnderstaffed = useMemo(
    () => selectUnderstaffedSlots({ assignments }, activeShift),
    [assignments, activeShift]
  );
  const allUnderstaffed = useMemo(() => selectAllUnderstaffedSlots({ assignments }), [assignments]);

  const theme = useTheme();

  const handleDragStart = useCallback(
    (event) => {
      const { active } = event;

      const data = active.data?.current;
      if (data?.staffId) {
        const member = staff.find((s) => s.id === data.staffId);
        setActiveMember(member);
      }
    },
    []
  );

  const handleDragEnd = useCallback(
    (event) => {
      const { active, over } = event;
      setActiveMember(null);

      if (!over) return;

      const activeData = active.data?.current;
      const overData = over.data?.current;

      if (!activeData?.staffId || !overData?.station) return;

      const { staffId } = activeData;
      const { day: toDay, shift: toShift, station: toStation } = overData;

      if (activeData.fromDay !== undefined) {
        // Moving from one slot to another
        const { fromDay, fromShift, fromStation } = activeData;
        if (fromDay === toDay && fromShift === toShift && fromStation === toStation) return;
        moveStaff(staffId, fromDay, fromShift, fromStation, toDay, toShift, toStation);
      } else {
        // Moving from pool to slot
        assignStaff(staffId, toDay, toShift, toStation);
      }
    },
    [assignStaff, moveStaff]
  );

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <Layout>
        <Sidebar>
          <SidebarTitle>Staff Pool</SidebarTitle>
          {unassignedStaff.map((member) => (
            <DraggableStaffCard key={member.id} member={member} />
          ))}
          <PoolLabel>{unassignedStaff.length} unassigned</PoolLabel>
        </Sidebar>

        <MainContent>
          <Header>
            <Title>Weekly Shift Roster</Title>
            <ShiftTabs>
              {['Morning', 'Evening', 'Night'].map((shift) => (
                <ShiftTab
                  key={shift}
                  $active={activeShift === shift}
                  onClick={() => setActiveShift(shift)}
                >
                  {shift}
                </ShiftTab>
              ))}
            </ShiftTabs>
          </Header>

          <SummaryBar $hasIssues={currentUnderstaffed.length > 0}>
            <SummaryItem $color={theme.colors.textPrimary}>
              {activeShift} shift:
            </SummaryItem>
            <SummaryItem
              $color={
                currentUnderstaffed.length > 0 ? theme.colors.error : theme.colors.success
              }
            >
              {currentUnderstaffed.length} understaffed slot{currentUnderstaffed.length !== 1 ? 's' : ''}
            </SummaryItem>
            <SummaryItem $color={theme.colors.textMuted}>
              | Week total: {allUnderstaffed.length} understaffed
            </SummaryItem>
          </SummaryBar>

          <Grid>
            <GridHeader>Station</GridHeader>
            {DAYS.map((day) => (
              <GridHeader key={day}>{day}</GridHeader>
            ))}

            {STATIONS.map((station) => (
              <Fragment key={station}>
                <StationLabel $station={station}>
                  {station}
                </StationLabel>
                {DAYS.map((day) => (
                  <DroppableSlot
                    key={`${day}-${station}`}
                    day={day}
                    shift={activeShift}
                    station={station}
                  />
                ))}
              </Fragment>
            ))}
          </Grid>
        </MainContent>
      </Layout>

      <DragOverlay dropAnimation={null}>
        <OverlayCard member={activeMember} />
      </DragOverlay>
    </DndContext>
  );
}
