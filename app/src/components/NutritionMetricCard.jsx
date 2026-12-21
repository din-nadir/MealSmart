import { Card, CardContent, CardHeader } from './ui/card.jsx'
import NutritionProgress from './NutritionProgress.jsx'

export default function NutritionMetricCard({ metric, label, total, average, goalText, progress, context }) {
  return (
    <Card data-metric={metric} className="min-w-0 shadow-level-1">
      <CardHeader><h4 className="text-title">{label}</h4></CardHeader>
      <CardContent className="grid min-w-0 gap-2 wrap-anywhere">
        <p className="plan-total text-body font-semibold tabular-nums">{total}</p>
        {average && <p className="plan-average text-body tabular-nums">{average}</p>}
        {progress && <NutritionProgress progress={progress} label={label} context={context} />}
        {goalText && <p className="plan-goal text-label font-normal text-on-surface-variant">{goalText}</p>}
      </CardContent>
    </Card>
  )
}
