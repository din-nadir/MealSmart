import { Button } from './ui/button.jsx'
import { Label } from './ui/label.jsx'
import { Card, CardContent } from './ui/card.jsx'
import NutritionMetricCard from './NutritionMetricCard.jsx'
import NutritionBar from './NutritionBar.jsx'
import { weekDays, mealTypes, mealLabels } from '../lib/menu.js'
import { nutritionMetrics, validNutritionValue } from '../lib/nutrition.js'
import { describeNutritionMetric, nutritionGoalFormat, nutritionProgress } from '../lib/format.js'
import { validGoal } from '../lib/diary.js'

export default function NutritionPlan({ plan, goals, view, onViewChange, dayIndex, onDayChange }) {
  const weekly = view === 'week'
  const day = plan.days[dayIndex]
  const nutrition = weekly ? plan.week : day.nutrition
  const maximum = Math.max(0, ...plan.days.map(item => item.nutrition.kcal.total).filter(validNutritionValue))

  return (
    <section className="mt-6 min-w-0" aria-labelledby="nutrition-plan-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 id="nutrition-plan-heading" className="text-title">Запланированное питание</h3>
        <div role="group" aria-label="Период плана" className="flex rounded-xl border border-outline-variant bg-surface-container p-1">
          {[['day', 'День'], ['week', 'Неделя']].map(([value, label]) => <Button key={value} type="button" variant={view === value ? 'secondary' : 'ghost'} className="min-h-11 px-4" data-plan-view={value} aria-pressed={view === value} onClick={() => onViewChange(value)}>{label}</Button>)}
        </div>
      </div>
      <p className="mt-2 text-body text-on-surface-variant">Личный план учитывает одну порцию каждого блюда из меню.</p>
      {weekly ? <div id="nutrition-plan-week" className="mt-4">
        <h4 className="text-label">Калорийность по дням</h4>
        <Card className="mt-2 min-w-0 shadow-level-1"><CardContent><ul id="nutrition-plan-chart" className="grid min-w-0 gap-4">
          {plan.days.map((item, index) => {
            const partial = item.mealCount > 0 && item.mealCount < mealTypes.length
            const metric = item.nutrition.kcal
            const value = item.mealCount === 0 ? 'Нет запланированных блюд' : describeNutritionMetric(metric, 'ккал') + (partial ? ' · неполный план' : '')
            return <li key={weekDays[index]}><NutritionBar label={weekDays[index]} value={value} metric={metric} maximum={maximum} partial={partial} /></li>
          })}
        </ul></CardContent></Card>
        <p className="mt-2 text-label font-normal text-on-surface-variant">Среднее рассчитано по дням с блюдами и полными данными для каждого показателя.</p>
      </div> : <div id="nutrition-plan-day" className="mt-4 grid gap-4">
        <div className="grid gap-2"><Label htmlFor="nutrition-plan-day-select">День недели</Label><select id="nutrition-plan-day-select" value={dayIndex} onChange={event => onDayChange(Number(event.target.value))} className="min-h-11 w-full max-w-72 rounded-md border border-outline bg-card px-4 py-2 text-body">{weekDays.map((name, index) => <option key={name} value={index}>{name}</option>)}</select></div>
        <h4 className="text-label">Приёмы пищи</h4>
        <ul id="nutrition-plan-meals" className="grid min-w-0 gap-2 sm:grid-cols-3">{day.meals.map((meal, index) => <li key={mealTypes[index]}><Card className="min-w-0"><CardContent className="grid gap-2 wrap-anywhere"><p className="text-label">{mealLabels[mealTypes[index]]}</p><p className="text-body">{meal?.recipe.name ?? 'Блюдо не запланировано'}</p>{meal && <p className="text-label text-on-surface-variant">{describeNutritionMetric(meal.nutrition.kcal, 'ккал')}</p>}</CardContent></Card></li>)}</ul>
      </div>}
      <p id="nutrition-plan-coverage" role="status" className="mt-4 text-label font-normal text-on-surface-variant">{weekly ? (plan.plannedDayCount ? 'Дней с блюдами: ' + plan.plannedDayCount + ' из ' + weekDays.length + '.' : 'Нет запланированных блюд') : (day.mealCount ? 'Приёмов пищи в плане: ' + day.mealCount + ' из ' + mealTypes.length + (day.mealCount < mealTypes.length ? ' · неполный план.' : '.') : 'Нет запланированных блюд')}</p>
      <div id="nutrition-plan-metrics" className="mt-2 grid min-w-0 gap-4 sm:grid-cols-2">
        {Object.entries(nutritionMetrics).map(([key, { label, unit }]) => {
          const stats = nutrition[key]
          const average = weekly ? plan.averages[key] : null
          const amount = average ? average.value : stats.total
          const goal = goals[key]
          const progress = validGoal(goal) && amount !== null && (average || !stats.incomplete) ? nutritionProgress(amount, goal) : null
          const goalText = validGoal(goal) ? 'Дневная цель: ' + nutritionGoalFormat.format(goal) + ' ' + unit + ' · ' + (progress ? progress.percentage + ' по плану' : 'недостаточно данных для сравнения') : 'Цель не задана'
          const averageText = average ? (average.value === null ? 'В среднем за день: нет полных данных' : 'В среднем за день: ' + describeNutritionMetric({ total: average.value, demonstration: average.demonstration }, unit) + ' · дней в расчёте: ' + average.dayCount) : null
          return <NutritionMetricCard key={key} metric={key} label={label} total={(weekly ? 'За неделю: ' : 'За день: ') + describeNutritionMetric(stats, unit)} average={averageText} goalText={goalText} progress={progress} context="по плану" />
        })}
      </div>
    </section>
  )
}
