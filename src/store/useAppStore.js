import { create } from 'zustand';
import { getQueueCount } from '../lib/db';

const OFFLINE_KEY = 'restoops-offline';

function readOfflineFlag() {
  try {
    return window.localStorage.getItem(OFFLINE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeOfflineFlag(value) {
  try {
    window.localStorage.setItem(OFFLINE_KEY, value ? '1' : '0');
  } catch {
    /* ignore quota / private-mode failures */
  }
}

const useAppStore = create((set) => ({
  /** When true, actions queue locally instead of calling APIs. Persisted so a refresh stays offline. */
  isOffline: readOfflineFlag(),

  /** Number of items pending sync in IndexedDB */
  queuedCount: 0,

  /** Active module tab */
  activeModule: 'stock',

  /** Logged-in user: { id, name, role, locationId } or null */
  currentUser: null,

  toggleOffline: () => set((s) => {
    const isOffline = !s.isOffline;
    writeOfflineFlag(isOffline);
    return { isOffline };
  }),

  setActiveModule: (mod) => set({ activeModule: mod }),

  setCurrentUser: (user) => set({ currentUser: user }),

  logout: () => set({ currentUser: null, activeModule: 'stock' }),

  /** Re-read the queue count from IndexedDB */
  refreshQueueCount: async () => {
    const count = await getQueueCount();
    set({ queuedCount: count });
  },
}));

export default useAppStore;
