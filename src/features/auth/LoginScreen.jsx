import styled from 'styled-components';
import useAppStore from '../../store/useAppStore';

const USERS = [
  {
    id: 'u-1',
    name: 'Sarah Manager',
    role: 'manager',
    locationId: null,
    label: 'Manager',
    subtitle: 'Central Kitchen — Full Access',
    color: '#3b82f6',
  },
  {
    id: 'u-2',
    name: 'Ravi OutletA',
    role: 'staff',
    locationId: 'loc-2',
    label: 'Staff — Outlet A',
    subtitle: 'Stock Transfer + Shift Roster only',
    color: '#22c55e',
  },
  {
    id: 'u-3',
    name: 'Priya OutletB',
    role: 'staff',
    locationId: 'loc-3',
    label: 'Staff — Outlet B',
    subtitle: 'Stock Transfer + Shift Roster only',
    color: '#f59e0b',
  },
];

/* ─── Styled Components ─── */

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.neutral[50]};
`;

const LoginCard = styled.div`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.xl};
  box-shadow: ${({ theme }) => theme.shadows.md};
  text-align: center;
  max-width: 420px;
  width: 100%;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    margin: ${({ theme }) => theme.spacing.md};
    padding: ${({ theme }) => theme.spacing.md};
  }
`;

const Heading = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.xl};
  color: ${({ theme }) => theme.colors.textPrimary};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const Subtext = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
`;

const CardList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const UserCard = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.md};
  border: 2px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme }) => theme.colors.surface};
  cursor: pointer;
  text-align: left;
  transition: border-color 150ms, box-shadow 150ms;

  &:hover {
    border-color: ${({ $color }) => $color};
    box-shadow: 0 0 0 1px ${({ $color }) => $color}33;
  }
`;

const Avatar = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: ${({ theme }) => theme.fontSizes.lg};
  flex-shrink: 0;
`;

const CardInfo = styled.div`
  display: flex;
  flex-direction: column;
`;

const CardName = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.base};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.textPrimary};
`;

const CardSub = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

/* ─── Component ─── */

export default function LoginScreen() {
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);

  const handleSelect = (user) => {
    setCurrentUser({
      id: user.id,
      name: user.name,
      role: user.role,
      locationId: user.locationId,
    });
  };

  return (
    <Wrapper>
      <LoginCard>
        <Heading>RestoOps Core</Heading>
        <Subtext>Select a user to continue</Subtext>
        <CardList>
          {USERS.map((u) => (
            <UserCard key={u.id} $color={u.color} onClick={() => handleSelect(u)}>
              <Avatar $color={u.color}>{u.label[0]}</Avatar>
              <CardInfo>
                <CardName>{u.label}</CardName>
                <CardSub>{u.subtitle}</CardSub>
              </CardInfo>
            </UserCard>
          ))}
        </CardList>
      </LoginCard>
    </Wrapper>
  );
}
