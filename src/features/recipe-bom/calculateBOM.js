import { rawMaterials, subRecipes } from '../../data/bomData';

function getRawMaterial(id) {
  const rm = rawMaterials.find((r) => r.id === id);
  if (!rm) throw new Error(`Raw material not found: ${id}`);
  return rm;
}

function getSubRecipe(id) {
  const sr = subRecipes.find((s) => s.id === id);
  if (!sr) throw new Error(`Sub-recipe not found: ${id}`);
  return sr;
}

function round(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Recursively explode a recipe ingredient list into raw-material line items.
 *
 * Scaling math: resolvedQty = ingredient.quantity * (parentQuantity / parentYield)
 * Circular-reference protection: a visited Set of sub-recipe ids is threaded through;
 * clones at each branch allow diamond dependencies but reject true cycles.
 *
 * @param {Array} ingredients
 * @param {number} parentQuantity - quantity requested from parent
 * @param {number} parentYield - total yield of the parent recipe
 * @param {Set<string>} visited - sub-recipe ids on current recursion path
 * @returns {Array<{rawMaterialName, totalQuantity, unit, totalCost}>}
 */
function resolveIngredients(ingredients, parentQuantity, parentYield, visited) {
  const scale = parentQuantity / parentYield;
  const lineItems = [];

  for (const ingredient of ingredients) {
    if (ingredient.itemType === 'rawMaterial') {
      const rm = getRawMaterial(ingredient.itemId);
      const qty = ingredient.quantity * scale;
      lineItems.push({
        rawMaterialName: rm.name,
        totalQuantity: round(qty),
        unit: ingredient.unit,
        totalCost: round(qty * rm.costPerUnit),
      });
    } else if (ingredient.itemType === 'subRecipe') {
      if (visited.has(ingredient.itemId)) {
        throw new Error(
          `Circular reference detected: sub-recipe "${ingredient.itemId}" appears on its own dependency path.`
        );
      }
      const sr = getSubRecipe(ingredient.itemId);
      const nextVisited = new Set(visited);
      nextVisited.add(ingredient.itemId);
      const resolved = resolveIngredients(
        sr.ingredients,
        ingredient.quantity * scale,
        sr.yieldQuantity,
        nextVisited
      );
      lineItems.push(...resolved);
    }
  }

  return lineItems;
}

/**
 * Aggregate line items by raw material name, summing quantities and costs.
 * Handles the same raw material reached via multiple sub-recipe paths.
 */
function aggregateLineItems(lineItems) {
  const map = new Map();
  for (const item of lineItems) {
    const key = `${item.rawMaterialName}|${item.unit}`;
    if (map.has(key)) {
      const existing = map.get(key);
      existing.totalQuantity = round(existing.totalQuantity + item.totalQuantity);
      existing.totalCost = round(existing.totalCost + item.totalCost);
    } else {
      map.set(key, { ...item });
    }
  }
  return Array.from(map.values());
}

/**
 * Recursively build a tree structure for nested UI rendering.
 * Each node: { name, totalQuantity, unit, totalCost, type, children }
 */
function buildBOMTree(ingredients, parentQuantity, parentYield, visited) {
  const scale = parentQuantity / parentYield;
  const children = [];

  for (const ingredient of ingredients) {
    if (ingredient.itemType === 'rawMaterial') {
      const rm = getRawMaterial(ingredient.itemId);
      const qty = ingredient.quantity * scale;
      children.push({
        name: rm.name,
        totalQuantity: round(qty),
        unit: ingredient.unit,
        totalCost: round(qty * rm.costPerUnit),
        type: 'rawMaterial',
        children: [],
      });
    } else if (ingredient.itemType === 'subRecipe') {
      if (visited.has(ingredient.itemId)) {
        throw new Error(
          `Circular reference detected: sub-recipe "${ingredient.itemId}" appears on its own dependency path.`
        );
      }
      const sr = getSubRecipe(ingredient.itemId);
      const nextVisited = new Set(visited);
      nextVisited.add(ingredient.itemId);
      const childQty = ingredient.quantity * scale;
      const childScale = childQty / sr.yieldQuantity;

      const grandchildren = sr.ingredients.map((ing) => {
        if (ing.itemType === 'rawMaterial') {
          const rm = getRawMaterial(ing.itemId);
          const qty = ing.quantity * childScale;
          return {
            name: rm.name,
            totalQuantity: round(qty),
            unit: ing.unit,
            totalCost: round(qty * rm.costPerUnit),
            type: 'rawMaterial',
            children: [],
          };
        }
        const nested = getSubRecipe(ing.itemId);
        if (nextVisited.has(ing.itemId)) {
          throw new Error(
            `Circular reference detected: sub-recipe "${ing.itemId}" appears on its own dependency path.`
          );
        }
        const deepVisited = new Set(nextVisited);
        deepVisited.add(ing.itemId);
        return {
          name: nested.name,
          totalQuantity: round(ing.quantity * childScale),
          unit: ing.unit,
          totalCost: 0,
          type: 'subRecipe',
          children: buildBOMTree(nested.ingredients, ing.quantity * childScale, nested.yieldQuantity, deepVisited),
        };
      });

      children.push({
        name: sr.name,
        totalQuantity: round(childQty),
        unit: ingredient.unit,
        totalCost: round(grandchildren.reduce((s, c) => s + c.totalCost, 0)),
        type: 'subRecipe',
        children: grandchildren,
      });
    }
  }

  return children;
}

/**
 * Explode a menu item's full BOM to raw-material cost.
 *
 * @param {object} menuItem - { ingredients, baseBatchSize, sellingPrice, name }
 * @param {number} [targetBatchSize] - desired output; defaults to baseBatchSize
 * @returns {{
 *   lineItems: Array<{rawMaterialName, totalQuantity, unit, totalCost}>,
 *   grandTotalCost: number,
 *   foodCostPercentage: number,
 *   tree: { name, totalQuantity, unit, totalCost, type, children }
 * }}
 * @throws {Error} on circular references or missing data
 */
export function calculateBOM(menuItem, targetBatchSize) {
  const batch = targetBatchSize ?? menuItem.baseBatchSize;

  if (!menuItem?.ingredients?.length) {
    return {
      lineItems: [],
      grandTotalCost: 0,
      foodCostPercentage: 0,
      tree: { name: menuItem.name, totalQuantity: batch, unit: '', totalCost: 0, type: 'menuItem', children: [] },
    };
  }

  const visited = new Set();

  const flatItems = resolveIngredients(menuItem.ingredients, batch, menuItem.baseBatchSize, visited);
  const lineItems = aggregateLineItems(flatItems);
  const grandTotalCost = round(lineItems.reduce((sum, item) => sum + item.totalCost, 0));
  // sellingPrice is per kg of finished dish; scale revenue with the batch.
  const revenue = menuItem.sellingPrice * batch;
  const foodCostPercentage = revenue > 0 ? round((grandTotalCost / revenue) * 100) : 0;

  const treeChildren = buildBOMTree(menuItem.ingredients, batch, menuItem.baseBatchSize, new Set());
  const tree = {
    name: menuItem.name,
    totalQuantity: round(batch),
    unit: 'kg',
    totalCost: grandTotalCost,
    type: 'menuItem',
    children: treeChildren,
  };

  return { lineItems, grandTotalCost, foodCostPercentage, tree };
}
