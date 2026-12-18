import { useState } from 'react'

export default function MealForm({ onAdd }) {
  const [name, setName] = useState('')
  const [cookTime, setCookTime] = useState('')
  const [mealType, setMealType] = useState('')
  const [errors, setErrors] = useState({})

  function handleSubmit(e) {
    e.preventDefault()
    const nextErrors = {}
    const minutes = Number(cookTime)

    if (!name.trim()) {
      nextErrors.name = 'Введите название блюда.'
    }
    if (!Number.isFinite(minutes) || minutes <= 0) {
      nextErrors.cookTime = 'Введите время приготовления больше нуля.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onAdd({
      id: crypto.randomUUID(),
      name: name.trim(),
      cookTime: minutes,
      mealType: mealType || 'Приём пищи не указан',
    })
    setName('')
    setCookTime('')
    setMealType('')
  }

  const fieldClass = 'min-h-12 w-full min-w-0 rounded-md border border-outline bg-surface px-4 py-2 text-body text-on-surface'

  return (
    <form onSubmit={handleSubmit} noValidate className="mb-4 flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-level-1">
      <h2 className="m-0 text-title">Добавить блюдо</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="flex min-w-0 flex-col gap-2 text-label">
          Название блюда
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'meal-name-error' : undefined} />
          {errors.name && <span id="meal-name-error" className="text-error" role="alert">{errors.name}</span>}
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-label">
          Время приготовления (мин)
          <input type="number" step="any" value={cookTime} onChange={(e) => setCookTime(e.target.value)} className={fieldClass} required aria-invalid={Boolean(errors.cookTime)} aria-describedby={errors.cookTime ? 'meal-time-error' : undefined} />
          {errors.cookTime && <span id="meal-time-error" className="text-error" role="alert">{errors.cookTime}</span>}
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-label">
          Приём пищи (необязательно)
          <select value={mealType} onChange={(e) => setMealType(e.target.value)} className={fieldClass}>
            <option value="">Выберите приём пищи</option>
            <option value="Завтрак">Завтрак</option>
            <option value="Обед">Обед</option>
            <option value="Ужин">Ужин</option>
          </select>
        </label>
      </div>
      <button type="submit" className="min-h-12 self-start rounded-2xl bg-primary px-6 py-2 text-label text-on-primary">
        Добавить блюдо
      </button>
    </form>
  )
}
