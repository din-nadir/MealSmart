import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import NutritionProgress from './NutritionProgress.jsx'
import { describeNutritionMetric, nutritionGoalFormat, nutritionProgress } from '../lib/format.js'
import { validGoal } from '../lib/diary.js'

export default function NutritionGoalCard({ metric, label, unit, goal, actual, hasEntries, value, error, onChange }) {
  const id = 'nutrition-goal-' + metric
  const progress = hasEntries && validGoal(goal) && actual.total !== null && !actual.incomplete ? nutritionProgress(actual.total, goal) : null
  let consumption = 'Нет данных о потреблении'
  if (hasEntries) {
    consumption = 'Факт: ' + describeNutritionMetric(actual, unit)
    if (actual.total === null || actual.incomplete) consumption += ' · недостаточно данных для сравнения'
    else if (progress) consumption += ' · ' + progress.percentage + ' дневной цели'
  }
  return (
    <Card className="min-w-0 shadow-level-1">
      <CardHeader><h4 id={id + '-heading'} className="text-title">{label}</h4></CardHeader>
      <CardContent className="grid min-w-0 gap-2 wrap-anywhere">
        <p className="goal-saved text-body text-on-surface-variant">{validGoal(goal) ? 'Цель: ' + nutritionGoalFormat.format(goal) + ' ' + unit : 'Цель не задана'}</p>
        {progress && <NutritionProgress progress={progress} label={label} context="по факту" />}
        <p className="goal-consumption text-label font-normal text-on-surface-variant">{consumption}</p>
        <Label htmlFor={id} id={id + '-label'} className="mt-2">Дневная цель, {unit}</Label>
        <Input id={id} type="number" step="any" inputMode="decimal" value={value} onChange={onChange} aria-invalid={Boolean(error)} aria-labelledby={id + '-heading ' + id + '-label'} aria-describedby={error ? id + '-error' : undefined} className="min-h-11 border-outline px-4 text-body" />
        {error && <p id={id + '-error'} role="alert" className="text-label text-error">Введите число больше нуля.</p>}
      </CardContent>
    </Card>
  )
}
