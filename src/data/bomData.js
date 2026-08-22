/**
 * Mock data for Multi-Tier Recipe BOM & Inventory Cost Matrix.
 *
 * Structure:
 *   - rawMaterials: base purchasable units
 *   - subRecipes: intermediate preparations that consume raw materials
 *   - menuItems: finished dishes referencing both raw materials and sub-recipes
 *
 * The nesting (menu item → sub-recipe → raw material) is the key complexity
 * being tested by the recursive cost-explosion calculator.
 */

export const rawMaterials = [
  { id: 'rm-1', name: 'Chicken Thigh', unit: 'kg', costPerUnit: 6.5 },
  { id: 'rm-2', name: 'Butter (Unsalted)', unit: 'kg', costPerUnit: 8.0 },
  { id: 'rm-3', name: 'Spice Blend (Garam Masala)', unit: 'kg', costPerUnit: 22.0 },
];

export const subRecipes = [
  {
    id: 'sr-1',
    name: 'Butter Chicken Marinade',
    yieldQuantity: 2,
    yieldUnit: 'kg',
    ingredients: [
      { itemId: 'rm-1', itemType: 'rawMaterial', quantity: 1.5, unit: 'kg' },
      { itemId: 'rm-3', itemType: 'rawMaterial', quantity: 0.15, unit: 'kg' },
    ],
  },
  {
    id: 'sr-2',
    name: 'Base Gravy',
    yieldQuantity: 3,
    yieldUnit: 'kg',
    ingredients: [
      { itemId: 'rm-2', itemType: 'rawMaterial', quantity: 0.5, unit: 'kg' },
      { itemId: 'rm-3', itemType: 'rawMaterial', quantity: 0.1, unit: 'kg' },
    ],
  },
];

export const menuItems = [
  {
    id: 'mi-1',
    name: 'Butter Chicken',
    baseBatchSize: 4,
    sellingPrice: 14.0,
    ingredients: [
      { itemId: 'sr-1', itemType: 'subRecipe', quantity: 1, unit: 'kg' },
      { itemId: 'sr-2', itemType: 'subRecipe', quantity: 0.75, unit: 'kg' },
      { itemId: 'rm-3', itemType: 'rawMaterial', quantity: 0.05, unit: 'kg' },
    ],
  },
];
