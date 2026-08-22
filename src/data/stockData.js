import { rawMaterials } from './bomData';

/**
 * 3 store locations — one central kitchen and two outlets.
 */
export const locations = [
  { id: 'loc-1', name: 'Central Kitchen', type: 'central' },
  { id: 'loc-2', name: 'Outlet A', type: 'outlet' },
  { id: 'loc-3', name: 'Outlet B', type: 'outlet' },
];

/**
 * Initial stock levels per location.
 * Keys are rawMaterial ids; values are quantities in the item's native unit.
 */
export const initialStock = {
  'loc-1': { 'rm-1': 50, 'rm-2': 30, 'rm-3': 10 },
  'loc-2': { 'rm-1': 12, 'rm-2': 8, 'rm-3': 3 },
  'loc-3': { 'rm-1': 8, 'rm-2': 5, 'rm-3': 2 },
};

/** Helper: get raw material metadata by id */
export function getRawMaterial(id) {
  return rawMaterials.find((r) => r.id === id);
}
