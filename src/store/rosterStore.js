import { create } from 'zustand';
import { getMinRequired, staff, DAYS, SHIFTS, STATIONS } from '../data/rosterData';
import { addToQueue } from '../lib/db';
import useAppStore from './useAppStore';

function slotKey(day, shift, station) {
  return `${day}-${shift}-${station}`;
}

const useRosterStore = create((set, get) => ({
  /**
   * Assignments keyed by "day-shift-station" => string[] of staff ids.
   * Starts empty — all staff begin in the unassigned pool.
   */
  assignments: {},

  /**
   * Track which staff members have queued (offline) moves.
   * Keyed by staffId → { fromDay, fromShift, fromStation, toDay, toShift, toStation, timestamp }
   */
  queuedMoves: {},

  /**
   * Assign a staff member to a slot.
   * When offline, queues the action to IndexedDB and marks the staff visually.
   */
  assignStaffToSlot: (staffId, day, shift, station) => {
    const isOffline = useAppStore.getState().isOffline;

    set((state) => {
      const key = slotKey(day, shift, station);
      const current = state.assignments[key] ?? [];
      if (current.includes(staffId)) return state;

      const updated = { ...state.assignments };
      for (const [k, ids] of Object.entries(updated)) {
        if (ids.includes(staffId)) {
          updated[k] = ids.filter((id) => id !== staffId);
        }
      }
      updated[key] = [...current, staffId];

      // Track queued move for visual badge
      const queuedMoves = { ...state.queuedMoves };
      if (isOffline) {
        queuedMoves[staffId] = {
          toDay: day,
          toShift: shift,
          toStation: station,
          timestamp: Date.now(),
        };
      } else {
        delete queuedMoves[staffId];
      }

      return { assignments: updated, queuedMoves };
    });

    if (isOffline) {
      addToQueue({
        type: 'shift_assignment',
        payload: { staffId, toDay: day, toShift: shift, toStation: station },
      }).then(() => useAppStore.getState().refreshQueueCount());
    }
  },

  removeStaffFromSlot: (staffId, day, shift, station) => {
    set((state) => {
      const key = slotKey(day, shift, station);
      const current = state.assignments[key] ?? [];
      if (!current.includes(staffId)) return state;
      const queuedMoves = { ...state.queuedMoves };
      delete queuedMoves[staffId];
      return {
        assignments: {
          ...state.assignments,
          [key]: current.filter((id) => id !== staffId),
        },
        queuedMoves,
      };
    });
  },

  /**
   * Move a staff member between two slots.
   * When offline, queues the cross-slot move for later sync.
   */
  moveStaffBetweenSlots: (staffId, fromDay, fromShift, fromStation, toDay, toShift, toStation) => {
    const isOffline = useAppStore.getState().isOffline;

    set((state) => {
      const fromKey = slotKey(fromDay, fromShift, fromStation);
      const toKey = slotKey(toDay, toShift, toStation);
      const fromIds = state.assignments[fromKey] ?? [];
      const toIds = state.assignments[toKey] ?? [];
      if (!fromIds.includes(staffId) || toIds.includes(staffId)) return state;

      const queuedMoves = { ...state.queuedMoves };
      if (isOffline) {
        queuedMoves[staffId] = {
          fromDay,
          fromShift,
          fromStation,
          toDay,
          toShift,
          toStation,
          timestamp: Date.now(),
        };
      } else {
        delete queuedMoves[staffId];
      }

      return {
        assignments: {
          ...state.assignments,
          [fromKey]: fromIds.filter((id) => id !== staffId),
          [toKey]: [...toIds, staffId],
        },
        queuedMoves,
      };
    });

    if (isOffline) {
      addToQueue({
        type: 'shift_assignment',
        payload: { staffId, fromDay, fromShift, fromStation, toDay, toShift, toStation },
      }).then(() => useAppStore.getState().refreshQueueCount());
    }
  },

  /** Replay a queued assignment after refresh without writing to IndexedDB again. */
  hydrateQueuedAssignment: (payload) => {
    const { staffId, toDay, toShift, toStation } = payload || {};
    if (!staffId || !toDay || !toShift || !toStation) return;

    const alreadyQueued = get().queuedMoves[staffId];
    const slot = slotKey(toDay, toShift, toStation);
    const alreadyInSlot = (get().assignments[slot] ?? []).includes(staffId);
    if (alreadyQueued && alreadyInSlot) return;

    set((state) => {
      const key = slotKey(toDay, toShift, toStation);
      const updated = { ...state.assignments };
      for (const [k, ids] of Object.entries(updated)) {
        if (ids.includes(staffId)) {
          updated[k] = ids.filter((id) => id !== staffId);
        }
      }
      updated[key] = [...(updated[key] ?? []), staffId];

      return {
        assignments: updated,
        queuedMoves: {
          ...state.queuedMoves,
          [staffId]: {
            fromDay: payload.fromDay,
            fromShift: payload.fromShift,
            fromStation: payload.fromStation,
            toDay,
            toShift,
            toStation,
            timestamp: Date.now(),
          },
        },
      };
    });
  },
  clearQueuedMove: (staffId) =>
    set((state) => {
      const queuedMoves = { ...state.queuedMoves };
      delete queuedMoves[staffId];
      return { queuedMoves };
    }),
}));

/**
 * Pure selectors — no get() calls, safe to use inside useStore selectors.
 */

export function selectUnassignedStaff(state) {
  const assignedIds = new Set(Object.values(state.assignments).flat());
  return staff.filter((s) => !assignedIds.has(s.id));
}

export function selectSlotStaffIds(state, day, shift, station) {
  return state.assignments[slotKey(day, shift, station)] ?? [];
}

export function selectUnderstaffedSlots(state, targetShift) {
  const results = [];
  for (const day of DAYS) {
    for (const station of STATIONS) {
      const key = slotKey(day, targetShift, station);
      const assigned = (state.assignments[key] ?? []).length;
      const minRequired = getMinRequired(day, targetShift, station);
      if (assigned < minRequired) {
        results.push({ day, shift: targetShift, station, assigned, minRequired, deficit: minRequired - assigned });
      }
    }
  }
  return results;
}

export function selectAllUnderstaffedSlots(state) {
  const results = [];
  for (const day of DAYS) {
    for (const shift of SHIFTS) {
      for (const station of STATIONS) {
        const key = slotKey(day, shift, station);
        const assigned = (state.assignments[key] ?? []).length;
        const minRequired = getMinRequired(day, shift, station);
        if (assigned < minRequired) {
          results.push({ day, shift, station, assigned, minRequired, deficit: minRequired - assigned });
        }
      }
    }
  }
  return results;
}

export default useRosterStore;
