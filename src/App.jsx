import { useEffect } from 'react';
import useAppStore from './store/useAppStore';
import AppHeader from './components/AppHeader';
import LoginScreen from './features/auth/LoginScreen';
import RecipeCalculator from './features/recipe-bom/RecipeCalculator';
import ShiftRoster from './features/shift-roster/ShiftRoster';
import StockTransfer from './features/stock-transfer/StockTransfer';
import SyncStatusIndicator from './features/offline-sync/SyncStatusIndicator';
import { hydrateFromIndexedDB } from './features/offline-sync/reconcileQueue';

const MODULES = {
  bom: RecipeCalculator,
  roster: ShiftRoster,
  stock: StockTransfer,
};

function App() {
  const currentUser = useAppStore((s) => s.currentUser);
  const activeModule = useAppStore((s) => s.activeModule);

  // Re-read IndexedDB on startup and whenever the session changes (logout/login).
  // The queue is device-level — it must outlive Zustand and the login screen.
  useEffect(() => {
    hydrateFromIndexedDB();
  }, [currentUser]);

  const ActiveComponent = MODULES[activeModule] ?? StockTransfer;

  return (
    <>
      {currentUser ? (
        <>
          <AppHeader />
          <ActiveComponent />
        </>
      ) : (
        <LoginScreen />
      )}
      <SyncStatusIndicator />
    </>
  );
}

export default App;
