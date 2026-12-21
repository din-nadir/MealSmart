import { weekDays, mealTypes, mealLabels, recipesById } from './menu.js'
import { nutritionMetrics, sumNutrition, validNutritionValue } from './nutrition.js'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })

export function dateKey(date) {
  return [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function localDate(key) {
  return new Date(key + 'T12:00:00')
}

export function mondayIndex(date) {
  return (date.getDay() + 6) % weekDays.length
}

export function weekDates(key) {
  const monday = localDate(key)
  monday.setDate(monday.getDate() - mondayIndex(monday))
  return weekDays.map((_, index) => {
    const day = new Date(monday)
    day.setDate(monday.getDate() + index)
    return dateKey(day)
  })
}

export const today = () => dateKey(new Date())
export const displayDate = key => dateFormat.format(localDate(key))

export function validGoal(value) {
  return Number.isFinite(value) && value > 0
}

export function loadGoals(saved) {
  return Object.fromEntries(Object.keys(nutritionMetrics).map(key => [key, validGoal(saved[key]) ? saved[key] : null]))
}

export function loadDiary(saved) {
  if (!Array.isArray(saved)) return []
  return saved.filter(entry => {
    if (typeof entry?.id !== 'string' || typeof entry.name !== 'string' || typeof entry.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || dateKey(localDate(entry.date)) !== entry.date ||
      !validGoal(entry.quantity) || !['plan', 'recipe', 'product', 'manual'].includes(entry.kind)) return false
    return Object.keys(nutritionMetrics).every(key => entry.nutrition?.[key] &&
      (entry.nutrition[key].total === null || validNutritionValue(entry.nutrition[key].total)) &&
      (entry.kind === 'manual' || entry.basis?.[key]))
  })
}

export function plannedEntryId(date, slot) {
  return 'plan-' + date + '-' + slot
}

export function plannedChoices(menu, date, entries) {
  const day = weekDates(today()).indexOf(date)
  if (day < 0) return []
  return mealTypes.flatMap((type, index) => {
    const slot = day * mealTypes.length + index
    const recipe = recipesById.get(menu[slot])
    return recipe ? [{ slot, recipe, label: mealLabels[type] + ' · ' + recipe.name, logged: entries.some(entry => entry.id === plannedEntryId(date, slot)) }] : []
  })
}

export function diaryDay(entries, date) {
  const dayEntries = entries.filter(entry => entry.date === date)
  return { entries: dayEntries, nutrition: sumNutrition(dayEntries.map(entry => entry.nutrition)) }
}
