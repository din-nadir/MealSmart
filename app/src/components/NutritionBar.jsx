import { nutritionChartWidth } from '../lib/nutrition.js'

export default function NutritionBar({ label, value, metric, maximum, planned = false, partial = false }) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex flex-wrap justify-between gap-x-4 text-label">
        <span>{label}</span>
        <span className="font-normal text-on-surface-variant tabular-nums wrap-anywhere">{value}</span>
      </div>
      <svg className="block h-2 w-full rounded-md" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
        <rect width="100" height="6" className="fill-surface-container" />
        <rect className={planned ? 'fill-outline plan-chart-bar' : 'fill-primary plan-chart-bar'} width={nutritionChartWidth(metric?.total, maximum)} height="6" opacity={partial || metric?.incomplete ? 0.55 : 1} />
      </svg>
    </div>
  )
}
