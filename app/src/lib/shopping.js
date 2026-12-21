import { products, recipes } from './recipes.js'
import { weekQuantities, addRecipeQuantities, matchesFoodPreferences, favoriteIngredientCount } from './menu.js'

export const productsById = new Map(products.map(product => [product.id, product]))
export const productsByName = [...products].sort((a, b) => a.name.localeCompare(b.name, 'ru'))
export const categories = [...new Set(products.map(product => product.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'))
export const purchaseUnits = ['г', 'мл', 'шт.']

export function isPurchaseQuantity(quantity) {
  return Number.isFinite(quantity) && quantity > 0
}

export function createManualPurchaseId() {
  return 'manual-' + crypto.getRandomValues(new Uint32Array(4)).join('-')
}

export function loadPantry(saved) {
  return Object.fromEntries(products.filter(product => {
    const entry = saved[product.id]
    return entry?.unit === product.unit && Number.isFinite(entry.quantity) && entry.quantity >= 0
  }).map(product => [product.id, { ...saved[product.id], available: saved[product.id].available === true }]))
}

export function loadShopping(saved) {
  const used = new Set()
  const manual = Array.isArray(saved.manual) ? saved.manual.filter(entry =>
    typeof entry?.name === 'string' && entry.name.trim() && typeof entry.category === 'string' && purchaseUnits.includes(entry.unit) && isPurchaseQuantity(entry.quantity)
  ).map(entry => {
    const manualId = typeof entry.manualId === 'string' && entry.manualId.startsWith('manual-') && !used.has(entry.manualId) ? entry.manualId : createManualPurchaseId()
    used.add(manualId)
    return { ...entry, manualId, bought: entry.bought === true }
  }) : []
  const calculated = Object.fromEntries(Object.entries(saved.calculated ?? {}).filter(([id, entry]) =>
    productsById.has(id) && isPurchaseQuantity(entry?.deficit) && (entry.override === null || isPurchaseQuantity(entry.override))
  ))
  return { manual, calculated }
}

export function availableQuantity(pantry, id) {
  return pantry[id]?.available ? pantry[id].quantity : 0
}

export function reconcileShopping(shopping, quantities, pantry) {
  let changed = false
  const calculated = { ...shopping.calculated }
  for (const [id, change] of Object.entries(calculated)) {
    const deficit = (quantities.get(id) ?? 0) - availableQuantity(pantry, id)
    if (change.deficit === deficit) continue
    changed = true
    if (isPurchaseQuantity(deficit) && change.bought === true && deficit <= (change.override ?? change.deficit)) {
      calculated[id] = { deficit, override: null, bought: true }
    } else {
      delete calculated[id]
    }
  }
  return changed ? { ...shopping, calculated } : shopping
}

export function calculatedShoppingEntries(quantities, pantry, shopping) {
  return productsByName.flatMap(product => {
    const deficit = (quantities.get(product.id) ?? 0) - availableQuantity(pantry, product.id)
    if (!isPurchaseQuantity(deficit)) return []
    const change = shopping.calculated[product.id]
    return [{ ...product, deficit, quantity: change?.override ?? deficit, bought: change?.bought === true }]
  })
}

export function updateCalculatedPurchase(shopping, entry, quantity, bought) {
  const calculated = { ...shopping.calculated }
  if (quantity === entry.deficit && !bought) delete calculated[entry.id]
  else calculated[entry.id] = { deficit: entry.deficit, override: quantity === entry.deficit ? null : quantity, bought }
  return { ...shopping, calculated }
}

export function groupShoppingEntries(entries) {
  const groups = new Map()
  for (const entry of entries) {
    const category = entry.category || 'Другое'
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(entry)
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b, 'ru'))
}

export function readyRecipes(pantry, preferences, settings) {
  const excludedIds = new Set(preferences.exclusions)
  const favoriteIds = new Set(preferences.favorites)
  return recipes.flatMap(recipe => {
    if (!matchesFoodPreferences(recipe, excludedIds, settings.mode)) return []
    const servings = settings.people ?? recipe.baseServings
    const quantities = new Map()
    addRecipeQuantities(quantities, recipe, servings)
    return [...quantities].every(([id, quantity]) => availableQuantity(pantry, id) >= quantity)
      ? [{ recipe, servings, score: favoriteIngredientCount(recipe, favoriteIds) }]
      : []
  }).sort((a, b) => b.score - a.score)
}

export function shoppingQuantities(menu, settings) {
  return weekQuantities(menu ?? [], settings.people)
}

export function quantityInputError(raw, unit, allowZero = false, maximum = Infinity) {
  const text = raw.trim()
  const quantity = Number(text)
  if (text.includes(',')) return 'Используйте точку вместо запятой.'
  if (/[^0-9.eE+-]/.test(text) || Number.isNaN(quantity) || !Number.isFinite(quantity)) return 'Введите числовое количество.'
  if (!text) return 'Введите количество.'
  if (quantity < 0 || (quantity === 0 && !allowZero)) return 'Введите число больше нуля.'
  if (unit === 'шт.' && !Number.isInteger(quantity)) return 'Введите целое число.'
  if (quantity > maximum) return 'Количество не должно превышать 1 000 000.'
  return ''
}

export function purchaseNameError(name) {
  const text = name.trim()
  if (!text) return 'Введите название товара.'
  if (text.length > 200) return 'Название должно содержать не более 200 символов.'
  return ''
}
