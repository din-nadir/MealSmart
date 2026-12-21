import NutritionMetricCard from './NutritionMetricCard.jsx'
import { nutritionMetrics } from '../lib/nutrition.js'
import { validGoal } from '../lib/diary.js'
import { describeNutritionMetric, nutritionGoalFormat, nutritionFormat, nutritionProgress } from '../lib/format.js'

export default function DiaryDailyMetrics({ day, planned, goals }) {
  const hasRecords = day.entries.length > 0
  return (
    <div className="mt-2 grid min-w-0 gap-4 sm:grid-cols-2" id="diary-daily-metrics">
      {Object.entries(nutritionMetrics).map(([key, { label, unit }]) => {
        const actual = day.nutrition[key]
        const goal = goals[key]
        const progress = validGoal(goal) && hasRecords && actual.total !== null && !actual.incomplete ? nutritionProgress(actual.total, goal) : null
        let goalText = 'Цель не задана'
        if (validGoal(goal)) {
          goalText = 'Цель: ' + nutritionGoalFormat.format(goal) + ' ' + unit
          if (!hasRecords) goalText += ' · нет записей'
          else if (!progress) goalText += ' · недостаточно данных для сравнения'
          else {
            const difference = goal - actual.total
            goalText += ' · ' + progress.percentage + ' · ' + (difference >= 0 ? 'Осталось: ' : 'Превышение: ') + nutritionFormat.format(Math.abs(difference)) + ' ' + unit
          }
        }
        const planText = !planned ? 'Недоступен для этой недели' : planned.mealCount === 0 ? 'нет запланированных блюд' : describeNutritionMetric(planned.nutrition[key], unit)
        return <NutritionMetricCard key={key} metric={key} label={label} total={'Факт: ' + (hasRecords ? describeNutritionMetric(actual, unit) : 'Нет записей')} average={'План: ' + planText} goalText={goalText} progress={progress} context="по факту" />
      })}
    </div>
  )
}
