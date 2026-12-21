import { Card, CardContent } from './ui/card.jsx'
import { Button } from './ui/button.jsx'
import { nutritionMetrics } from '../lib/nutrition.js'
import { mealLabels } from '../lib/menu.js'
import { describeNutritionMetric, formatProductAmount, formatServings } from '../lib/format.js'

export default function DiaryEntry({ entry, onEdit, onRemove }) {
  const amount = entry.unit === 'порция' ? formatServings(entry.quantity) : formatProductAmount(entry.quantity, entry.unit)
  return (
    <li data-entry-id={entry.id} className="min-w-0">
      <Card className="min-w-0 shadow-level-1"><CardContent className="grid min-w-0 gap-2 wrap-anywhere">
        <strong className="text-title">{entry.name}</strong>
        <p className="text-body text-on-surface-variant">{entry.mealType ? mealLabels[entry.mealType] + ' · ' : ''}{amount}</p>
        <p className="text-label font-normal text-on-surface-variant">{Object.entries(nutritionMetrics).map(([key, { label, unit }]) => label + ': ' + describeNutritionMetric(entry.nutrition[key], unit)).join(' · ')}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="min-h-11 px-4 text-primary" aria-label={'Изменить: ' + entry.name} onClick={onEdit}>Изменить</Button>
          <Button type="button" variant="outline" className="min-h-11 px-4 text-primary" aria-label={'Удалить: ' + entry.name} onClick={onRemove}>Удалить</Button>
        </div>
      </CardContent></Card>
    </li>
  )
}
