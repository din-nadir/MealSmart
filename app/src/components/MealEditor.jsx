import { useRef, useState } from 'react'
import { Button } from './ui/button.jsx'
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from './ui/dialog.jsx'
import { Label } from './ui/label.jsx'
import RecipeNutrition from './RecipeNutrition.jsx'
import { mealLabels, mealRestrictionMessage } from '../lib/menu.js'

export default function MealEditor({ day, type, recipe, options, people, onSave, checkSettings }) {
  const [open, setOpen] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [error, setError] = useState(false)
  const selectRef = useRef(null)
  const selectedRecipe = options.eligible.find(item => item.id === selectedId)
  const noChoices = options.eligible.length === 0

  function changeOpen(nextOpen) {
    if (nextOpen) {
      if (!checkSettings()) return
      setSelectedId(options.eligible.some(item => item.id === recipe?.id) ? recipe.id : '')
      setError(false)
    }
    setOpen(nextOpen)
  }

  function save(id) {
    setOpen(false)
    onSave(id)
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (selectedRecipe) {
      save(selectedRecipe.id)
    } else {
      setError(true)
      selectRef.current?.focus()
    }
  }

  const action = recipe ? 'Заменить' : 'Выбрать блюдо'

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="min-h-11 w-fit px-4 text-label text-primary" aria-label={action + ' · ' + day + ', ' + mealLabels[type]}>{action}</Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-4 sm:max-w-[30rem] sm:p-6">
        <DialogHeader className="text-left">
          <DialogTitle className="text-headline">{recipe ? 'Заменить блюдо' : 'Выбрать блюдо'}</DialogTitle>
          <DialogDescription className="text-body">{day} · {mealLabels[type]}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid min-w-0 gap-4">
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="meal-editor-recipe">Блюдо из каталога</Label>
            <select ref={selectRef} id="meal-editor-recipe" value={selectedId} onChange={e => { setSelectedId(e.target.value); setError(false) }} required disabled={noChoices} aria-invalid={error} aria-describedby={error ? 'meal-editor-error' : undefined} className="min-h-11 w-full min-w-0 rounded-md border border-outline bg-card px-4 py-2 text-body aria-invalid:border-error">
              <option value="">Выберите блюдо</option>
              {options.eligible.map(item => <option key={item.id} value={item.id}>{item.name} · {item.minutes} мин</option>)}
            </select>
            {error && <p id="meal-editor-error" role="alert" className="text-label text-error">Выберите блюдо.</p>}
          </div>
          {selectedRecipe && <div aria-live="polite"><RecipeNutrition recipe={selectedRecipe} people={people} /></div>}
          {noChoices && <p className="text-label font-normal text-on-surface-variant">{mealRestrictionMessage(options)}</p>}
          {recipe && <Button type="button" variant="destructive" className="min-h-11 max-w-full justify-self-start whitespace-normal" onClick={() => save(null)}>Убрать блюдо из меню</Button>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={noChoices} className="min-h-11 px-4">Сохранить</Button>
            <DialogClose asChild><Button type="button" variant="outline" className="min-h-11 px-4">Отмена</Button></DialogClose>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
