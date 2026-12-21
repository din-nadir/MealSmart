const quantityFormat = new Intl.NumberFormat('ru')
const plural = new Intl.PluralRules('ru')
const servingLabels = { one: 'порция', few: 'порции', many: 'порций', other: 'порции' }

export function formatServings(people) {
  return quantityFormat.format(people) + ' ' + servingLabels[plural.select(people)]
}

export function formatTenge(amount) {
  return quantityFormat.format(amount) + '\u00a0₸'
}

