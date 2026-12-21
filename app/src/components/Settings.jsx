import { useState } from 'react'
import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import ProductChoices from './ProductChoices.jsx'
import { modes, validWeekValue } from '../lib/settings.js'

const fields = [
  { name: 'people', id: 'people', label: 'Число человек', min: 1, max: Number.MAX_SAFE_INTEGER, step: 1, error: 'Введите целое число больше нуля.' },
  { name: 'budget', id: 'budget', label: 'Бюджет на неделю, ₸', min: 0, step: 'any', error: 'Введите сумму от 0 ₸.' },
  { name: 'maxTime', id: 'max-time', label: 'Максимальное время на блюдо, мин', min: 0, step: 1, error: 'Введите целое число минут от нуля.' },
]

export default function Settings({ preferences, onPreferencesChange, weekSettings, onWeekChange }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(fields.map(({ name }) => [name, String(weekSettings[name] ?? '')])))
  const [errors, setErrors] = useState({})

  function updateNumber(event, name) {
    const { value, validity } = event.target
    const amount = value === '' ? null : Number(value)
    const valid = validity.valid && validWeekValue(name, amount)
    setDraft(current => ({ ...current, [name]: value }))
    setErrors(current => ({ ...current, [name]: !valid }))
    if (valid) onWeekChange(current => ({ ...current, [name]: amount }))
  }

  return (
    <section id="settings" className="min-w-0">
      <h1 className="mb-4 text-display">Настройки питания</h1>
      <p className="mb-6 text-on-surface-variant">Отметьте продукты по вкусу и задайте параметры на неделю.</p>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:items-start">
        <Card id="preferences" className="min-w-0 shadow-level-1">
          <CardHeader><h2 className="text-headline">Предпочтения</h2></CardHeader>
          <CardContent className="grid gap-4">
            <ProductChoices title="Любимые продукты" selected={preferences.favorites} excluded={preferences.exclusions} onChange={favorites => onPreferencesChange(current => ({ ...current, favorites }))} />
            <div className="border-t border-outline-variant" />
            <ProductChoices title="Исключаемые продукты" selected={preferences.exclusions} isExclusion onChange={exclusions => onPreferencesChange(current => ({ ...current, exclusions }))} />
            <p id="preference-help" className="text-label font-normal text-on-surface-variant">Если продукт отмечен в обоих списках, действует исключение.</p>
          </CardContent>
        </Card>
        <Card className="min-w-0 shadow-level-1">
          <CardHeader><h2 className="text-headline">Настройки недели</h2></CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="mode">Режим питания</Label>
              <select id="mode" value={weekSettings.mode} onChange={event => onWeekChange(current => ({ ...current, mode: event.target.value }))} className="min-h-11 w-full rounded-md border border-outline bg-card px-4 py-2 text-body">
                {Object.entries(modes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            {fields.map(({ name, id, label, error, ...limits }) => (
              <div key={name} className="grid min-w-0 gap-2">
                <Label htmlFor={id} className="leading-normal">{label}</Label>
                <Input id={id} type="number" {...limits} required={name === 'people'} value={draft[name]} placeholder={name === 'people' ? undefined : 'Без ограничения'} onChange={event => updateNumber(event, name)} className="min-h-11 border-outline px-4 text-body" aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? id + '-error' : undefined} />
                {errors[name] && <p id={id + '-error'} className="text-label text-error" role="alert">{error}</p>}
              </div>
            ))}
            <p className="text-label font-normal text-on-surface-variant">Оставьте бюджет или время пустыми, чтобы снять соответствующее ограничение.</p>
          </CardContent>
        </Card>
      </div>
      <p className="mt-4 text-label font-normal text-on-surface-variant">Изменения сохраняются автоматически в этом браузере.</p>
    </section>
  )
}
