import { Button } from './ui/button.jsx'
import NutritionPlan from './NutritionPlan.jsx'
import NutritionGoals from './NutritionGoals.jsx'
import NutritionDiary from './NutritionDiary.jsx'
import { analyzePlannedNutrition } from '../lib/nutrition.js'
import { mealTypes, recipesById, weekMealTypes } from '../lib/menu.js'
import { diaryDay } from '../lib/diary.js'

export default function NutritionPanel({ menu, goals, onGoalsSave, entries, onDiarySave, date, onDateChange, view, onViewChange, dayIndex, onDayChange }) {
  const week = menu ?? weekMealTypes.map(() => null)
  const plan = analyzePlannedNutrition(week, recipesById, mealTypes.length)
  const day = diaryDay(entries, date)
  return (
    <section id="nutrition" className="min-w-0" aria-labelledby="nutrition-heading">
      <div className="flex flex-wrap items-center justify-between gap-4"><h2 id="nutrition-heading" className="text-headline">Питание и КБЖУ</h2><Button asChild variant="outline" className="min-h-11 px-4 text-primary"><a href="#nutrition-diary">Открыть дневник</a></Button></div>
      <NutritionPlan plan={plan} goals={goals} view={view} onViewChange={onViewChange} dayIndex={dayIndex} onDayChange={onDayChange} />
      <NutritionGoals goals={goals} onSave={onGoalsSave} day={day} />
      <NutritionDiary entries={entries} onSave={onDiarySave} date={date} onDateChange={onDateChange} menu={week} plan={plan} day={day} goals={goals} />
    </section>
  )
}
