import styled from 'styled-components';
import useAppStore from '../store/useAppStore';

/* ─── Styled Components ─── */

const Header = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) => theme.colors.neutral[900]};
  color: ${({ theme }) => theme.colors.neutral[100]};
  box-shadow: ${({ theme }) => theme.shadows.md};
  position: sticky;
  top: 0;
  z-index: 100;
`;

const AppTitle = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: 600;
  letter-spacing: 0.5px;
`;

const Nav = styled.nav`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const NavTab = styled.button`
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.md};
  border: 1px solid ${({ $active, theme }) =>
    $active ? theme.colors.primary : 'transparent'};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ $active, theme }) =>
    $active ? theme.colors.primary + '33' : 'transparent'};
  color: ${({ $active, theme }) =>
    $active ? theme.colors.primaryLight : theme.colors.neutral[400]};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 500;
  cursor: pointer;
  transition: all 120ms;

  &:hover {
    background: ${({ $active, theme }) =>
      $active ? theme.colors.primary + '33' : theme.colors.neutral[800]};
    color: ${({ $active, theme }) =>
      $active ? theme.colors.primaryLight : theme.colors.neutral[200]};
  }
`;

const RightGroup = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
`;

const QueueBadge = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.warning};
`;

const ToggleLabel = styled.label`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.neutral[400]};
  cursor: pointer;
  user-select: none;
`;

const ToggleTrack = styled.div`
  width: 36px;
  height: 20px;
  border-radius: 10px;
  background: ${({ $on, theme }) =>
    $on ? theme.colors.warning : theme.colors.neutral[600]};
  position: relative;
  transition: background 200ms;
`;

const ToggleKnob = styled.div`
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  position: absolute;
  top: 2px;
  left: ${({ $on }) => ($on ? '18px' : '2px')};
  transition: left 200ms;
`;

const UserInfo = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.neutral[300]};
`;

const LogoutBtn = styled.button`
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  border: 1px solid ${({ theme }) => theme.colors.neutral[600]};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: transparent;
  color: ${({ theme }) => theme.colors.neutral[400]};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  cursor: pointer;
  transition: all 120ms;

  &:hover {
    border-color: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.error};
  }
`;

/* ─── Component ─── */

const ALL_MODULES = [
  { id: 'bom', label: 'BOM Calculator', minRole: 'manager' },
  { id: 'roster', label: 'Shift Roster', minRole: null },
  { id: 'stock', label: 'Stock Transfer', minRole: null },
];

export default function AppHeader() {
  const isOffline = useAppStore((s) => s.isOffline);
  const toggleOffline = useAppStore((s) => s.toggleOffline);
  const activeModule = useAppStore((s) => s.activeModule);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const queuedCount = useAppStore((s) => s.queuedCount);
  const currentUser = useAppStore((s) => s.currentUser);
  const logout = useAppStore((s) => s.logout);

  const modules = ALL_MODULES.filter(
    (m) => !m.minRole || currentUser?.role === m.minRole
  );

  return (
    <Header>
      <AppTitle>RestoOps Core</AppTitle>

      <Nav>
        {modules.map((mod) => (
          <NavTab
            key={mod.id}
            $active={activeModule === mod.id}
            onClick={() => setActiveModule(mod.id)}
          >
            {mod.label}
          </NavTab>
        ))}
      </Nav>

      <RightGroup>
        {queuedCount > 0 && (
          <QueueBadge>{queuedCount} queued</QueueBadge>
        )}
        <ToggleLabel onClick={toggleOffline}>
          <ToggleTrack $on={isOffline}>
            <ToggleKnob $on={isOffline} />
          </ToggleTrack>
          {isOffline ? 'Offline' : 'Online'}
        </ToggleLabel>
        {currentUser && (
          <>
            <UserInfo>{currentUser.name} ({currentUser.role})</UserInfo>
            <LogoutBtn onClick={logout}>Logout</LogoutBtn>
          </>
        )}
      </RightGroup>
    </Header>
  );
}
