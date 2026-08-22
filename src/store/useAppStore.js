import { create } from 'zustand';
import { getQueueCount } from '../lib/db';

const useAppStore = create((set) => ({
  /** When true, actions queue locally instead of calling APIs */
  isOffline: false,

  /** Number of items pending sync in IndexedDB */
  queuedCount: 0,

  /** Active module tab */
  activeModule: 'stock',

  /** Logged-in user: { id, name, role, locationId } or null */
  currentUser: null,

  toggleOffline: () => set((s) => ({ isOffline: !s.isOffline })),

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
