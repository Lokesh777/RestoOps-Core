import { create } from 'zustand';
import { getMinRequired, staff, DAYS, SHIFTS, STATIONS } from '../data/rosterData';

function slotKey(day, shift, station) {
  return `${day}-${shift}-${station}`;
}

const useRosterStore = create((set) => ({
  /**
   * Assignments keyed by "day-shift-station" => string[] of staff ids.
   * Starts empty — all staff begin in the unassigned pool.
   */
  assignments: {},

  assignStaffToSlot: (staffId, day, shift, station) =>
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
      return { assignments: updated };
    }),

  removeStaffFromSlot: (staffId, day, shift, station) =>
    set((state) => {
      const key = slotKey(day, shift, station);
      const current = state.assignments[key] ?? [];
      if (!current.includes(staffId)) return state;
      return {
        assignments: {
          ...state.assignments,
          [key]: current.filter((id) => id !== staffId),
        },
      };
    }),

  moveStaffBetweenSlots: (staffId, fromDay, fromShift, fromStation, toDay, toShift, toStation) =>
    set((state) => {
      const fromKey = slotKey(fromDay, fromShift, fromStation);
      const toKey = slotKey(toDay, toShift, toStation);
      const fromIds = state.assignments[fromKey] ?? [];
      const toIds = state.assignments[toKey] ?? [];
      if (!fromIds.includes(staffId) || toIds.includes(staffId)) return state;
      return {
        assignments: {
          ...state.assignments,
          [fromKey]: fromIds.filter((id) => id !== staffId),
          [toKey]: [...toIds, staffId],
        },
      };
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
