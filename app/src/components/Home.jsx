import { useState } from 'react'
import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { Button } from './ui/button.jsx'
import { weekDays, mealTypes, mealLabels, recipesById, estimateWeek } from '../lib/menu.js'
import { mondayIndex } from '../lib/diary.js'
import { groupShoppingEntries } from '../lib/shopping.js'
import { formatTenge } from '../lib/format.js'

export default function Home({ menu, quantities, pantry, purchases, settings }) {
  const [weekday] = useState(() => mondayIndex(new Date()))
  const pending = groupShoppingEntries(purchases).flatMap(([, entries]) => entries).filter(entry => !entry.bought)
  const inStock = Object.values(pantry).filter(entry => entry.available && entry.quantity > 0).length
  const estimate = estimateWeek(quantities)
  const hasMenu = menu?.some(Boolean)
  const overBudget = settings.budget !== null && estimate.total !== null && estimate.total > settings.budget

  return (
    <section id="home" aria-labelledby="home-heading" className="min-w-0">
      <div className="mb-6 rounded-2xl bg-primary-container p-6 text-on-primary-container sm:p-8">
        <h2 id="home-heading" className="text-display">Главная</h2>
        <p className="mt-2 text-body">Что сегодня в меню, что есть дома и что нужно купить</p>
      </div>
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <Card className="min-w-0 shadow-level-1"><CardHeader><h3 className="text-title">Меню на сегодня · {weekDays[weekday].toLowerCase()}</h3></CardHeader><CardContent className="grid gap-4">
          <dl className="grid gap-2">{mealTypes.map((type, index) => <div key={type}><dt className="text-label text-on-surface-variant">{mealLabels[type]}</dt><dd className="text-body wrap-anywhere">{recipesById.get(menu?.[weekday * mealTypes.length + index])?.name ?? 'Блюдо пока не выбрано'}</dd></div>)}</dl>
          <Button asChild variant="link" className="min-h-11 w-fit max-w-full justify-start px-0 whitespace-normal"><a href="#weekly-menu">Открыть недельное меню →</a></Button>
        </CardContent></Card>
        <Card className="min-w-0 shadow-level-1"><CardHeader><h3 className="text-title">Список покупок</h3></CardHeader><CardContent className="grid gap-4">
          <p className="text-body">Позиций к покупке: <strong id="home-shopping">{pending.length}</strong></p>
          {pending.length > 0 && <ul id="home-shopping-preview" className="list-disc ps-5 text-body wrap-anywhere">{pending.slice(0, 3).map(entry => <li key={entry.id ?? entry.manualId}>{entry.name}</li>)}</ul>}
          {pending.length > 3 && <p className="text-label text-on-surface-variant">Ещё {pending.length - 3} в списке</p>}
          <Button asChild variant="link" className="min-h-11 w-fit max-w-full justify-start px-0 whitespace-normal"><a href="#shopping">Открыть список покупок →</a></Button>
        </CardContent></Card>
        <Card className="min-w-0 shadow-level-1"><CardHeader><h3 className="text-title">Домашние запасы</h3></CardHeader><CardContent className="grid gap-2">
          <p className="text-body">Видов продуктов в наличии: <strong id="home-pantry">{inStock}</strong></p>
          <Button asChild variant="link" className="min-h-11 w-fit max-w-full justify-start px-0 whitespace-normal"><a href="#pantry">Открыть запасы →</a></Button>
          <Button asChild variant="link" className="min-h-11 w-fit max-w-full justify-start px-0 whitespace-normal"><a href="#recipes-panel">Посмотреть рецепты →</a></Button>
        </CardContent></Card>
        <Card className="min-w-0 shadow-level-1"><CardHeader><h3 className="text-title">Бюджет недели</h3></CardHeader><CardContent className="grid gap-2">
          <p id="home-budget" className="text-title font-semibold tabular-nums wrap-anywhere">{settings.budget === null ? 'Лимит не задан' : formatTenge(settings.budget)}</p>
          <p id="home-menu-cost" className="text-body text-on-surface-variant wrap-anywhere">{hasMenu ? 'Оценка меню: ' + (estimate.total === null ? 'нет полной оценки' : formatTenge(estimate.total)) : 'Меню пока не составлено'}</p>
          {overBudget && <p id="home-budget-status" className="text-label text-error">Бюджет превышен на {formatTenge(estimate.total - settings.budget)}</p>}
          <Button asChild variant="link" className="min-h-11 w-fit max-w-full justify-start px-0 whitespace-normal"><a href="#price-panel">Сравнить цены →</a></Button>
          <Button asChild variant="link" className="min-h-11 w-fit max-w-full justify-start px-0 whitespace-normal"><a href="#budget">Изменить бюджет →</a></Button>
        </CardContent></Card>
      </div>
    </section>
  )
}
