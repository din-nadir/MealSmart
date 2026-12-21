import NutritionMetricCard from './NutritionMetricCard.jsx'
import NutritionBar from './NutritionBar.jsx'
import { nutritionMetrics, sumNutrition, averageCompleteNutrition, validNutritionValue } from '../lib/nutrition.js'
import { displayDate } from '../lib/diary.js'
import { weekDays, mealTypes } from '../lib/menu.js'
import { describeNutritionMetric } from '../lib/format.js'

export default function DiaryWeek({ dates, days, plan }) {
  const totals = days.filter(day => day.entries.length).map(day => day.nutrition)
  const week = sumNutrition(totals)
  const maximum = Math.max(0, ...days.flatMap((day, index) => [day.nutrition.kcal.total, plan?.days[index].nutrition.kcal.total]).filter(validNutritionValue))
  return (
    <details className="mt-6 min-w-0 rounded-xl border border-outline-variant bg-card p-4 shadow-level-1">
      <summary className="min-h-11 cursor-pointer rounded-md py-2 text-title">Недельная статистика</summary>
      <p id="diary-week-period" className="mt-2 text-body text-on-surface-variant">{displayDate(dates[0])} — {displayDate(dates.at(-1))}</p>
      <p className="mt-2 text-label font-normal text-on-surface-variant">{plan ? 'План берётся из текущего меню. Для средних учитываются дни с полными данными по каждому показателю.' : 'Для прошлых недель доступны записи дневника. История планов не хранится.'}</p>
      <div id="diary-week-metrics" className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
        {Object.entries(nutritionMetrics).map(([key, { label, unit }]) => {
          const average = averageCompleteNutrition(totals, key)
          const summary = average.value === null ? 'Среднее: нет полных данных' : 'Среднее: ' + describeNutritionMetric({ total: average.value, demonstration: average.demonstration }, unit) + ' · дней в расчёте: ' + average.dayCount
          return <NutritionMetricCard key={key} metric={key} label={label} total={'Факт за неделю: ' + describeNutritionMetric(week[key], unit)} average={summary} goalText={plan ? 'План за неделю: ' + describeNutritionMetric(plan.week[key], unit) : undefined} />
        })}
      </div>
      <h4 className="mt-6 text-title">Калории по дням</h4>
      <div className="mt-2 flex flex-wrap gap-4 text-label"><span><span className="me-2 inline-block size-2 rounded-sm bg-outline" aria-hidden="true" />План</span><span><span className="me-2 inline-block size-2 rounded-sm bg-primary" aria-hidden="true" />Факт</span></div>
      <ul id="diary-week-chart" className="mt-4 grid min-w-0 gap-4">
        {days.map((day, index) => {
          const planned = plan?.days[index]
          const partial = planned?.mealCount > 0 && planned.mealCount < mealTypes.length
          const planValue = !planned ? 'План недоступен' : planned.mealCount === 0 ? 'Нет запланированных блюд' : describeNutritionMetric(planned.nutrition.kcal, 'ккал') + (partial ? ' · неполный план' : '')
          return <li key={dates[index]} className="min-w-0 border-t border-outline-variant pt-2"><p className="text-label">{weekDays[index]}</p><div className="mt-2 grid min-w-0 gap-2 sm:grid-cols-2"><NutritionBar label="План" value={planValue} metric={planned?.nutrition.kcal} maximum={maximum} planned partial={partial} /><NutritionBar label="Факт" value={day.entries.length ? describeNutritionMetric(day.nutrition.kcal, 'ккал') : 'Нет записей'} metric={day.nutrition.kcal} maximum={maximum} /></div></li>
        })}
      </ul>
    </details>
  )
}
