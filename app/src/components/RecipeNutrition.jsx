import { calculateRecipeNutrition, nutritionMetrics } from '../lib/nutrition.js'
import { formatServings } from '../lib/format.js'

const numberFormat = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 })

export default function RecipeNutrition({ recipe, people }) {
  const metrics = calculateRecipeNutrition(recipe, people)
  const partial = Object.entries(nutritionMetrics).filter(([key]) => metrics[key].incomplete && metrics[key].total !== null).map(([, metric]) => metric.label.toLowerCase())
  const demonstration = Object.values(metrics).some(metric => metric.demonstration)

  return (
    <div className="min-w-0 rounded-lg border border-outline-variant bg-surface-container p-4 text-label">
      <p className="font-semibold text-primary">КБЖУ · ориентировочно</p>
      {[{ key: 'perServing', title: 'На порцию' }, { key: 'total', title: 'Всего · ' + formatServings(people) }].map(({ key, title }) => (
        <div key={key} className="mt-2">
          <p className="font-semibold">{title}</p>
          <dl className="mt-2 grid grid-cols-2 gap-2">
            {Object.entries(nutritionMetrics).map(([metric, { label, unit }]) => (
              <div key={metric} className="min-w-0">
                <dt className="font-normal text-on-surface-variant">{label}</dt>
                <dd className="tabular-nums wrap-anywhere">{metrics[metric][key] === null ? 'Нет данных' : numberFormat.format(metrics[metric][key]) + ' ' + unit}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      {!!partial.length && <p className="mt-2 text-error">Неполные данные: {partial.join(', ')}.</p>}
      {demonstration && <p className="mt-2 text-on-surface-variant">В расчёте использованы демонстрационные значения.</p>}
    </div>
  )
}
