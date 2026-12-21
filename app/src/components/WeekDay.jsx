import { Card, CardContent, CardHeader } from './ui/card.jsx'
import MealCard from './MealCard.jsx'
import MealEditor from './MealEditor.jsx'
import { mealTypes, mealLabels, recipesById, recipeCostIncrease, mealRestrictionMessage } from '../lib/menu.js'

function describeEmptyMeal(options, quantities, estimate, settings, hasMenu) {
  const restriction = mealRestrictionMessage(options)
  if (restriction) return restriction
  if (hasMenu && settings.budget !== null) {
    const known = options.eligible.map(recipe => recipeCostIncrease(quantities, recipe, settings.people)).filter(increase => increase !== null)
    if (!known.length) return 'Для подходящих блюд нет полной оценки стоимости.'
    if (estimate.total !== null && known.every(increase => estimate.total + increase > settings.budget)) return 'Добавление блюда превысит недельный бюджет.'
  }
  return 'Блюдо пока не выбрано.'
}

export default function WeekDay({ day, dayIndex, entries, options, settings, quantities, estimate, hasMenu, onMealChange, checkSettings }) {
  return (
    <Card className="min-w-0 shadow-level-1">
      <CardHeader><h3 className="text-title font-semibold text-primary">{day}</h3></CardHeader>
      <CardContent className="grid min-w-0 gap-4 xl:grid-cols-3 xl:items-start">
        {mealTypes.map((type, index) => {
          const slot = dayIndex * mealTypes.length + index
          const recipe = recipesById.get(entries[index])
          return (
            <section key={type} data-slot={slot} className="grid min-w-0 content-start gap-2">
              <h4 className="text-label">{mealLabels[type]}</h4>
              {recipe ? <MealCard recipe={recipe} people={settings.people} /> : <p className="rounded-lg border border-dashed border-outline-variant bg-surface p-4 text-body text-on-surface-variant">{describeEmptyMeal(options[type], quantities, estimate, settings, hasMenu)}</p>}
              <MealEditor day={day} type={type} recipe={recipe} options={options[type]} people={settings.people} onSave={id => onMealChange(slot, id)} checkSettings={checkSettings} />
            </section>
          )
        })}
      </CardContent>
    </Card>
  )
}
