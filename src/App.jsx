import useAppStore from './store/useAppStore';
import AppHeader from './components/AppHeader';
import LoginScreen from './features/auth/LoginScreen';
import RecipeCalculator from './features/recipe-bom/RecipeCalculator';
import ShiftRoster from './features/shift-roster/ShiftRoster';
import StockTransfer from './features/stock-transfer/StockTransfer';
import SyncStatusIndicator from './features/offline-sync/SyncStatusIndicator';

const MODULES = {
  bom: RecipeCalculator,
  roster: ShiftRoster,
  stock: StockTransfer,
};

function App() {
  const currentUser = useAppStore((s) => s.currentUser);
  const activeModule = useAppStore((s) => s.activeModule);

  if (!currentUser) return <LoginScreen />;

  const ActiveComponent = MODULES[activeModule] ?? StockTransfer;

  return (
    <>
      <AppHeader />
      <ActiveComponent />
      <SyncStatusIndicator />
    </>
  );
}

export default App;
