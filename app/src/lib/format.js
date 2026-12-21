const quantityFormat = new Intl.NumberFormat('ru')
const plural = new Intl.PluralRules('ru')
const servingLabels = { one: 'порция', few: 'порции', many: 'порций', other: 'порции' }

export function formatServings(people) {
  return quantityFormat.format(people) + ' ' + servingLabels[plural.select(people)]
}

export function formatTenge(amount) {
  return quantityFormat.format(amount) + '\u00a0₸'
}

const productAmountFormat = new Intl.NumberFormat('ru', { maximumSignificantDigits: 15 })

export function formatProductAmount(quantity, unit) {
  return productAmountFormat.format(quantity) + '\u00a0' + unit
}

export const nutritionFormat = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 })
export const nutritionGoalFormat = new Intl.NumberFormat('ru', { maximumSignificantDigits: 17 })
const nutritionPercentFormat = new Intl.NumberFormat('ru', { style: 'percent', maximumFractionDigits: 1 })

export function describeNutritionMetric({ total, incomplete, demonstration, overflow } = {}, unit) {
  if (overflow) return 'Сумма превышает предел расчёта'
  if (!Number.isFinite(total) || total < 0) return 'Нет данных'
  const notes = []
  if (incomplete) notes.push('неполные данные')
  if (demonstration) notes.push('демонстрационные значения')
  return [nutritionFormat.format(total) + ' ' + unit, ...notes].join(' · ')
}

export function nutritionProgress(amount, goal) {
  const ratio = amount / goal
  return {
    percentage: Number.isFinite(ratio * 100) ? nutritionPercentFormat.format(ratio) : 'больше 100 %',
    value: Math.min(ratio, 1) * 100,
  }
}

