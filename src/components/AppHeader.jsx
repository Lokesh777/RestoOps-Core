import { useState } from 'react';
import styled from 'styled-components';
import useAppStore from '../store/useAppStore';

/* ─── Styled Components ─── */

const Header = styled.header`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) => theme.colors.neutral[900]};
  color: ${({ theme }) => theme.colors.neutral[100]};
  box-shadow: ${({ theme }) => theme.shadows.md};
  position: sticky;
  top: 0;
  z-index: 100;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    padding: ${({ theme }) => theme.spacing.sm};
    gap: ${({ theme }) => theme.spacing.xs};
  }
`;

const AppTitle = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: 600;
  letter-spacing: 0.5px;
  justify-self: start;
  margin: 0;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    font-size: ${({ theme }) => theme.fontSizes.base};
    order: 1;
    flex: 1;
  }
`;

const Nav = styled.nav`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
  justify-self: center;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    display: ${({ $open }) => ($open ? 'flex' : 'none')};
    flex-direction: column;
    width: 100%;
    order: 3;
    padding-top: ${({ theme }) => theme.spacing.xs};
    border-top: 1px solid ${({ theme }) => theme.colors.neutral[700]};
  }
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
  text-align: center;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
    border-radius: 0;
    border-left: none;
    border-right: none;
    border-top: none;
    border-bottom: 1px solid ${({ theme }) => theme.colors.neutral[700]};
    text-align: left;
  }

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
  justify-self: end;
  gap: ${({ theme }) => theme.spacing.md};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    order: 2;
    gap: ${({ theme }) => theme.spacing.sm};
  }
`;

const HamburgerBtn = styled.button`
  display: none;
  background: none;
  border: 1px solid ${({ theme }) => theme.colors.neutral[600]};
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  color: ${({ theme }) => theme.colors.neutral[300]};
  padding: 6px 10px;
  font-size: 18px;
  cursor: pointer;
  line-height: 1;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    display: block;
  }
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

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    font-size: ${({ theme }) => theme.fontSizes.xs};
    gap: ${({ theme }) => theme.spacing.xs};
  }
`;

const ToggleTrack = styled.div`
  width: 36px;
  height: 20px;
  border-radius: 10px;
  background: ${({ $on, theme }) =>
    $on ? theme.colors.warning : theme.colors.neutral[600]};
  position: relative;
  transition: background 200ms;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 30px;
    height: 16px;
    border-radius: 8px;
  }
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

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 12px;
    height: 12px;
    top: 2px;
    left: ${({ $on }) => ($on ? '16px' : '2px')};
  }
`;

const ProfileBtn = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const Avatar = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.primary};
  color: #fff;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: 600;
  letter-spacing: 0.3px;
  flex-shrink: 0;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 28px;
    height: 28px;
  }
`;

const UserInfo = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.neutral[300]};
  white-space: nowrap;

  @media (max-width: ${({ theme }) => theme.breakpoints.tablet}) {
    display: none;
  }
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

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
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

  const handleNav = (id) => {
    setActiveModule(id);
    setMenuOpen(false);
  };

  return (
    <Header>
      <AppTitle>RestoOps Core</AppTitle>

      <Nav $open={menuOpen}>
        {modules.map((mod) => (
          <NavTab
            key={mod.id}
            $active={activeModule === mod.id}
            onClick={() => handleNav(mod.id)}
          >
            {mod.label}
          </NavTab>
        ))}
      </Nav>

      <RightGroup>
        {queuedCount > 0 && <QueueBadge>{queuedCount} queued</QueueBadge>}
        <ToggleLabel onClick={toggleOffline}>
          <ToggleTrack $on={isOffline}>
            <ToggleKnob $on={isOffline} />
          </ToggleTrack>
          {isOffline ? 'Offline' : 'Online'}
        </ToggleLabel>
        {currentUser && (
          <>
            <LogoutBtn onClick={logout}>Logout</LogoutBtn>
            <ProfileBtn title={`${currentUser.name} (${currentUser.role})`}>
              <Avatar>{getInitials(currentUser.name)}</Avatar>
              <UserInfo>{currentUser.name}</UserInfo>
            </ProfileBtn>
          </>
        )}
        <HamburgerBtn onClick={() => setMenuOpen((o) => !o)}>
          {menuOpen ? '\u2715' : '\u2630'}
        </HamburgerBtn>
      </RightGroup>
    </Header>
  );
}
