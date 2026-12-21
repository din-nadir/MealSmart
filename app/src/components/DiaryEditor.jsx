import { useRef, useState } from 'react'
import { Button } from './ui/button.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog.jsx'
import { productsById, productsByName } from '../lib/shopping.js'
import { recipes } from '../lib/recipes.js'
import { mealTypes, recipesById } from '../lib/menu.js'
import { nutritionMetrics, calculateRecipeNutrition, loggedProductBasis, scaleLoggedNutrition, manualLoggedNutrition, validNutritionValue } from '../lib/nutrition.js'
import { displayDate, plannedEntryId, validGoal } from '../lib/diary.js'

export default function DiaryEditor({ entry, date, choices, entries, onSave, onClose }) {
  const initialKind = entry?.kind ?? (choices.some(choice => !choice.logged) ? 'plan' : 'recipe')
  const [kind, setKind] = useState(initialKind)
  const [item, setItem] = useState(() => firstItem(initialKind))
  const [name, setName] = useState(entry?.kind === 'manual' ? entry.name : '')
  const [quantity, setQuantity] = useState(String(entry?.quantity ?? 1))
  const [unit, setUnit] = useState(entry?.kind === 'manual' ? entry.unit : 'г')
  const [manualValues, setManualValues] = useState(() => Object.fromEntries(Object.keys(nutritionMetrics).map(key => [key, String(entry?.kind === 'manual' ? entry.nutrition[key].total ?? '' : '')])))
  const [error, setError] = useState(null)
  const formRef = useRef(null)
  const manual = kind === 'manual'
  const noChoices = !entry && kind === 'plan' && !choices.some(choice => !choice.logged)
  const currentUnit = entry?.unit ?? (kind === 'product' ? productsById.get(item)?.unit : null)
  const quantityLabel = kind === 'plan' || kind === 'recipe' ? 'Съедено порций' : manual ? 'Съедено, ' + unit : currentUnit ? 'Съедено, ' + currentUnit : 'Съеденное количество'
  const options = kind === 'plan' ? choices.map(choice => ({ value: String(choice.slot), label: choice.label + (choice.logged ? ' · уже записано' : ''), disabled: choice.logged })) : (kind === 'product' ? productsByName : recipes).map(food => ({ value: food.id, label: food.name }))

  function firstItem(value) {
    if (value === 'plan') {
      const first = choices.find(choice => !choice.logged)
      return first ? String(first.slot) : ''
    }
    if (value === 'product') return productsByName[0].id
    return value === 'recipe' ? recipes[0].id : ''
  }

  function changeKind(event) {
    const value = event.target.value
    setKind(value)
    setItem(firstItem(value))
    setError(null)
  }

  function update(setter, value, field) {
    setter(value)
    if (error?.field === field) setError(null)
  }

  function reportError(field, message) {
    setError({ field, message })
    formRef.current?.querySelector('#' + field)?.focus()
  }

  function manualRecord(amount) {
    const title = name.trim()
    if (!title) {
      reportError('diary-editor-name', 'Введите название.')
      return null
    }
    const values = {}
    for (const [key, raw] of Object.entries(manualValues)) {
      const value = raw === '' ? null : Number(raw)
      if (formRef.current.querySelector('#diary-manual-' + key).validity.badInput || (value !== null && !validNutritionValue(value))) {
        reportError('diary-manual-' + key, 'Введите число от нуля или оставьте поле пустым.')
        return null
      }
      values[key] = value
    }
    return { name: title, unit, quantity: amount, nutrition: manualLoggedNutrition(values) }
  }

  function foodRecord(amount) {
    let base = entry
    if (!base) {
      const planned = kind === 'plan' ? choices.find(choice => String(choice.slot) === item && !choice.logged) : null
      const food = kind === 'product' ? productsById.get(item) : kind === 'recipe' ? recipesById.get(item) : planned?.recipe
      if (!food) {
        reportError('diary-editor-item', 'Выберите доступное блюдо или продукт.')
        return null
      }
      const basis = kind === 'product' ? loggedProductBasis(food.id) : calculateRecipeNutrition(food, 1)
      base = { name: food.name, unit: kind === 'product' ? food.unit : 'порция', basis }
      if (planned) {
        base.id = plannedEntryId(date, planned.slot)
        base.mealType = mealTypes[planned.slot % mealTypes.length]
      }
    }
    const nutrition = scaleLoggedNutrition(base.basis, amount)
    if (Object.values(nutrition).some(({ total }) => total !== null && !validNutritionValue(total))) {
      reportError('diary-editor-quantity', 'Количество слишком велико для расчёта.')
      return null
    }
    return { ...base, quantity: amount, nutrition }
  }

  function handleSubmit(e) {
    e.preventDefault()
    const amount = Number(quantity)
    if (noChoices) return
    if (!validGoal(amount) || formRef.current.querySelector('#diary-editor-quantity').validity.badInput) {
      reportError('diary-editor-quantity', 'Введите количество больше нуля.')
      return
    }
    const data = manual ? manualRecord(amount) : foodRecord(amount)
    if (!data) return
    const id = entry?.id ?? data.id ?? 'entry-' + crypto.getRandomValues(new Uint32Array(4)).join('-')
    if (!entry && entries.some(item => item.id === id)) {
      reportError('diary-editor-item', 'Это блюдо уже записано. Измените количество порций в дневнике.')
      return
    }
    if (!onSave({ ...data, id, kind, date: entry?.date ?? date })) reportError('diary-editor-save', 'Запись не сохранена. Проверьте доступ к локальному хранилищу.')
  }

  function fieldError(id) {
    return error?.field === id ? <p id="diary-editor-error" role="alert" className="text-label text-error">{error.message}</p> : null
  }

  const selectClass = 'min-h-11 w-full min-w-0 rounded-md border border-outline bg-card px-4 py-2 text-body aria-invalid:border-error'
  const inputClass = 'min-h-11 border-outline px-4 text-body'

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-4 sm:max-w-[32rem] sm:p-6" onOpenAutoFocus={event => { event.preventDefault(); formRef.current?.querySelector(entry ? (manual ? '#diary-editor-name' : '#diary-editor-quantity') : '#diary-editor-kind')?.focus() }}>
        <DialogHeader className="text-left">
          <DialogTitle className="text-headline">{entry ? 'Изменить запись' : 'Добавить запись'}</DialogTitle>
          <DialogDescription>{displayDate(date)}</DialogDescription>
        </DialogHeader>
        <form ref={formRef} id="diary-editor-form" onSubmit={handleSubmit} noValidate className="grid min-w-0 gap-4">
          {entry && !manual && <p className="text-body font-semibold wrap-anywhere">{entry.name}</p>}
          {!entry && <div className="grid gap-2"><Label htmlFor="diary-editor-kind">Что записать</Label><select id="diary-editor-kind" value={kind} onChange={changeKind} className={selectClass}><option value="plan">Блюдо из плана</option><option value="recipe">Блюдо из каталога</option><option value="product">Продукт из справочника</option><option value="manual">Продукт или перекус вручную</option></select></div>}
          {!entry && !manual && <div className="grid gap-2">
            <Label htmlFor="diary-editor-item">{kind === 'product' ? 'Продукт' : 'Блюдо'}</Label>
            <select id="diary-editor-item" value={item} onChange={event => update(setItem, event.target.value, 'diary-editor-item')} disabled={noChoices} aria-invalid={error?.field === 'diary-editor-item'} className={selectClass}>
              {noChoices && <option value="">Нет доступных блюд</option>}
              {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
            </select>
            {noChoices && <p id="diary-editor-item-note" className="text-label text-on-surface-variant">{choices.length ? 'Блюда из плана уже записаны. Порции можно изменить в дневнике.' : 'На эту дату нет доступных блюд из текущего меню.'}</p>}
            {fieldError('diary-editor-item')}
          </div>}
          {manual && <div className="grid gap-2"><Label htmlFor="diary-editor-name">Название</Label><Input id="diary-editor-name" type="text" value={name} onChange={event => update(setName, event.target.value, 'diary-editor-name')} className={inputClass} aria-invalid={error?.field === 'diary-editor-name'} />{fieldError('diary-editor-name')}</div>}
          <div className={manual ? 'grid min-w-0 gap-4 sm:grid-cols-2' : 'grid min-w-0 gap-4'}>
            <div className="grid min-w-0 gap-2"><Label htmlFor="diary-editor-quantity">{quantityLabel}</Label><Input id="diary-editor-quantity" type="number" step="any" inputMode="decimal" value={quantity} onChange={event => update(setQuantity, event.target.value, 'diary-editor-quantity')} className={inputClass} aria-invalid={error?.field === 'diary-editor-quantity'} />{fieldError('diary-editor-quantity')}</div>
            {manual && <div className="grid gap-2"><Label htmlFor="diary-editor-unit">Единица</Label><select id="diary-editor-unit" value={unit} onChange={event => setUnit(event.target.value)} className={selectClass}><option value="г">г</option><option value="мл">мл</option><option value="шт.">шт.</option></select></div>}
          </div>
          {manual && <fieldset className="min-w-0"><legend className="text-label">КБЖУ за съеденное количество</legend><p className="mt-2 text-label font-normal text-on-surface-variant">Оставьте неизвестные показатели пустыми.</p><div className="mt-2 grid min-w-0 gap-4 sm:grid-cols-2">
            {Object.entries(nutritionMetrics).map(([key, { label, unit: metricUnit }]) => <div key={key} className="grid min-w-0 gap-2"><Label htmlFor={'diary-manual-' + key}>{label}, {metricUnit}</Label><Input id={'diary-manual-' + key} type="number" min="0" step="any" value={manualValues[key]} onChange={event => { const value = event.target.value; setManualValues(current => ({ ...current, [key]: value })); if (error?.field === 'diary-manual-' + key) setError(null) }} className={inputClass} aria-invalid={error?.field === 'diary-manual-' + key} />{fieldError('diary-manual-' + key)}</div>)}
          </div></fieldset>}
          {fieldError('diary-editor-save')}
          <div className="flex flex-wrap gap-2"><Button id="diary-editor-save" type="submit" disabled={noChoices} className="min-h-11 px-4">Сохранить</Button><Button type="button" variant="outline" className="min-h-11 px-4" onClick={onClose}>Отмена</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
