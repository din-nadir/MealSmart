import { useRef, useState } from 'react'
import { Button } from './ui/button.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import DiaryEditor from './DiaryEditor.jsx'
import DiaryEntry from './DiaryEntry.jsx'
import DiaryDailyMetrics from './DiaryDailyMetrics.jsx'
import DiaryWeek from './DiaryWeek.jsx'
import { dateKey, localDate, today, displayDate, plannedChoices, weekDates, diaryDay } from '../lib/diary.js'

export default function NutritionDiary({ entries, onSave, date, onDateChange, menu, plan, day, goals }) {
  const [editor, setEditor] = useState(null)
  const [status, setStatus] = useState('')
  const addRef = useRef(null)
  const triggerRef = useRef(null)
  const dates = weekDates(date)
  const days = dates.map(key => diaryDay(entries, key))
  const currentPlan = dates.includes(today()) ? plan : null
  const recordedDates = [...new Set(entries.map(entry => entry.date))].sort().reverse()
  const choices = plannedChoices(menu, date, entries)

  function changeDate(event) {
    const value = event.target.value
    if (!value || !event.target.validity.valid || dateKey(localDate(value)) !== value) {
      onDateChange(today())
      setStatus('Выберите сегодняшнюю или прошедшую дату.')
    } else {
      onDateChange(value)
      setStatus('')
    }
  }

  function openEditor(event, entry = null) {
    triggerRef.current = event.currentTarget
    setEditor({ entry })
  }

  function closeEditor() {
    setEditor(null)
    requestAnimationFrame(() => (triggerRef.current?.isConnected ? triggerRef.current : addRef.current)?.focus())
  }

  function saveRecord(record) {
    const next = editor.entry ? entries.map(entry => entry.id === record.id ? record : entry) : [...entries, record]
    if (!onSave(next)) return false
    setStatus('Запись сохранена.')
    setEditor(null)
    requestAnimationFrame(() => addRef.current?.focus())
    return true
  }

  function removeRecord(record) {
    if (onSave(entries.filter(entry => entry.id !== record.id))) {
      setStatus('Запись удалена.')
      addRef.current?.focus()
    } else setStatus('Изменения не сохранены.')
  }

  return (
    <section id="nutrition-diary" className="mt-8 min-w-0 scroll-mt-4" aria-labelledby="nutrition-diary-heading">
      <h3 id="nutrition-diary-heading" className="text-title">Дневник питания</h3>
      <p className="mt-2 text-body text-on-surface-variant">Записывайте то, что съели, и сравнивайте записи с планом и дневными целями.</p>
      <div className="mt-4 grid min-w-0 items-end gap-4 sm:grid-cols-2">
        <div className="grid min-w-0 gap-2"><Label htmlFor="diary-date">Дата</Label><Input id="diary-date" type="date" max={today()} value={date} onChange={changeDate} className="min-h-11 border-outline px-4 text-body" /></div>
        <div className="grid min-w-0 gap-2"><Label htmlFor="diary-history">История записей</Label><select id="diary-history" disabled={!recordedDates.length} value={recordedDates.includes(date) ? date : ''} onChange={event => { if (event.target.value) { onDateChange(event.target.value); setStatus('') } }} className="min-h-11 w-full min-w-0 rounded-md border border-outline bg-card px-4 py-2 text-body"><option value="">{recordedDates.length ? 'Выберите дату с записями' : 'Записей пока нет'}</option>{recordedDates.map(key => <option key={key} value={key}>{displayDate(key)}</option>)}</select></div>
      </div>
      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-4"><Button ref={addRef} id="diary-add" type="button" className="min-h-11 px-4" onClick={event => openEditor(event)}>Добавить запись</Button><p id="diary-status" role="status" className="text-label text-on-surface-variant">{status}</p></div>
      {day.entries.length ? <ul id="diary-entries" className="mt-4 grid min-w-0 gap-2">{day.entries.map(entry => <DiaryEntry key={entry.id} entry={entry} onEdit={event => openEditor(event, entry)} onRemove={() => removeRecord(entry)} />)}</ul> : <p id="diary-empty" className="mt-4 text-body text-on-surface-variant">Нет записей</p>}
      <h4 className="mt-6 text-title">Фактическое КБЖУ за день</h4>
      <DiaryDailyMetrics day={day} planned={currentPlan?.days[dates.indexOf(date)]} goals={goals} />
      <DiaryWeek dates={dates} days={days} plan={currentPlan} />
      {editor && <DiaryEditor entry={editor.entry} date={date} choices={choices} entries={entries} onSave={saveRecord} onClose={closeEditor} />}
    </section>
  )
}
