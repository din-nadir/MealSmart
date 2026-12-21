import { useRef, useState } from 'react'
import { Button } from './ui/button.jsx'
import NutritionGoalCard from './NutritionGoalCard.jsx'
import { nutritionMetrics } from '../lib/nutrition.js'
import { validGoal } from '../lib/diary.js'

export default function NutritionGoals({ goals, onSave, day }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(Object.keys(nutritionMetrics).map(key => [key, String(goals[key] ?? '')])))
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('')
  const formRef = useRef(null)

  function change(event, key) {
    const { value, validity } = event.target
    setDraft(current => ({ ...current, [key]: value }))
    setErrors(current => ({ ...current, [key]: validity.badInput || (value !== '' && !validGoal(Number(value))) }))
    setStatus('')
  }

  function handleSubmit(e) {
    e.preventDefault()
    const next = Object.fromEntries(Object.keys(nutritionMetrics).map(key => [key, draft[key] === '' ? null : Number(draft[key])]))
    const nextErrors = Object.fromEntries(Object.entries(next).map(([key, value]) => [key, errors[key] || (value !== null && !validGoal(value))]))
    setErrors(nextErrors)
    const invalid = Object.keys(nextErrors).find(key => nextErrors[key])
    if (invalid) {
      setStatus('Проверьте значения целей.')
      formRef.current?.querySelector('#nutrition-goal-' + invalid)?.focus()
    } else {
      setStatus(onSave(next) ? 'Цели сохранены.' : 'Цели не сохранены.')
    }
  }

  return (
    <form id="nutrition-goals-form" ref={formRef} onSubmit={handleSubmit} noValidate className="mt-6 min-w-0" aria-labelledby="nutrition-goals-heading" aria-describedby="nutrition-goals-help">
      <h3 id="nutrition-goals-heading" className="text-title">Дневные цели</h3>
      <p id="nutrition-goals-help" className="mt-2 text-body text-on-surface-variant">Задайте свои значения. Чтобы убрать цель, очистите поле и сохраните изменения.</p>
      <div id="nutrition-goals-cards" className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
        {Object.entries(nutritionMetrics).map(([key, { label, unit }]) => <NutritionGoalCard key={key} metric={key} label={label} unit={unit} goal={goals[key]} actual={day.nutrition[key]} hasEntries={day.entries.length > 0} value={draft[key]} error={errors[key]} onChange={event => change(event, key)} />)}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4"><Button type="submit" className="min-h-11 px-4">Сохранить цели</Button><p id="nutrition-goals-status" role="status" className="text-label text-on-surface-variant">{status}</p></div>
    </form>
  )
}
