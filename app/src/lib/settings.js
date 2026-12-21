export const modes = {
  balanced: 'Сбалансированное',
  healthy: 'Больше ПП',
  economical: 'Экономное',
  quick: 'Быстрое',
  meatless: 'Без мяса и рыбы',
  unrestricted: 'Без ограничений',
}

export function validWeekValue(name, value) {
  if (value === null) return name !== 'people'
  if (!Number.isFinite(value)) return false
  if (name === 'people') return Number.isSafeInteger(value) && value > 0
  if (name === 'maxTime') return Number.isInteger(value) && value >= 0
  return value >= 0
}
