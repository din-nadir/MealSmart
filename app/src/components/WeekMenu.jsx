import { Button } from './ui/button.jsx'
import { Card, CardContent } from './ui/card.jsx'
import WeekDay from './WeekDay.jsx'
import { weekDays, mealTypes, weekMealTypes, getMealOptions, generateWeekMenu, weekQuantities, estimateWeek } from '../lib/menu.js'
import { budgetPriceCatalog } from '../lib/prices.js'
import { products } from '../lib/recipes.js'
import { formatTenge } from '../lib/format.js'

export default function WeekMenu({ menu, onMenuChange, preferences, settings, checkSettings }) {
  const entries = menu ?? weekMealTypes.map(() => null)
  const options = getMealOptions(preferences.exclusions, settings)
  const quantities = weekQuantities(entries, settings.people)
  const estimate = estimateWeek(quantities)
  const filled = entries.filter(Boolean).length
  const overBudget = settings.budget !== null && estimate.total !== null && estimate.total > settings.budget
  const missingNames = estimate.missingIds.map(id => products.find(product => product.id === id).name)

  function generateMenu() {
    if (checkSettings()) onMenuChange(generateWeekMenu(options, preferences.favorites, settings))
  }

  function changeMeal(index, recipeId) {
    onMenuChange(entries.map((id, slot) => slot === index ? recipeId : id))
  }

  return (
    <section id="weekly-menu" className="min-w-0" aria-labelledby="week-menu-heading">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 id="week-menu-heading" className="text-headline">Меню на неделю</h2>
        <Button id="generate-menu" type="button" className="min-h-11 px-4 text-label" onClick={generateMenu}>Подобрать меню</Button>
      </header>
      <Card className="mb-4 bg-surface-container shadow-level-1">
        <CardContent className="grid gap-4 sm:grid-cols-2" aria-live="polite">
          <div className="grid content-start gap-2">
            <p className="text-label text-on-surface-variant">Приёмы пищи</p>
            <p id="week-filled" className="text-title font-bold tabular-nums">{filled} из {weekMealTypes.length}</p>
          </div>
          <div className="grid content-start gap-2">
            <p className="text-label text-on-surface-variant">Стоимость недели</p>
            <p id="week-cost" className="text-title font-bold tabular-nums wrap-anywhere">{filled === 0 ? '—' : estimate.total === null ? 'Нет полной оценки' : formatTenge(estimate.total)}</p>
            {filled > 0 && <p className="text-label font-normal text-on-surface-variant">{estimate.total === null ? 'Нет цены для следующих продуктов: ' + missingNames.join(', ') + '.' : budgetPriceCatalog.label}</p>}
            {settings.budget !== null && <p className={overBudget ? 'text-label text-error' : 'text-label'}>{overBudget ? 'Бюджет превышен на ' + formatTenge(estimate.total - settings.budget) : 'Лимит недели ' + formatTenge(settings.budget)}</p>}
          </div>
        </CardContent>
      </Card>
      <div id="week-grid" className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-1">
        {weekDays.map((day, dayIndex) => (
          <WeekDay key={day} day={day} dayIndex={dayIndex} entries={entries.slice(dayIndex * mealTypes.length, (dayIndex + 1) * mealTypes.length)} options={options} settings={settings} quantities={quantities} estimate={estimate} hasMenu={menu !== null} onMealChange={changeMeal} checkSettings={checkSettings} />
        ))}
      </div>
    </section>
  )
}
