import { useState } from 'react'
import { products } from '../lib/recipes.js'
import { Label } from './ui/label.jsx'

export default function ProductChoices({ title, selected, excluded = [], onChange, isExclusion = false }) {
  const [expanded, setExpanded] = useState(() => products.slice(12).some(({ id }) => selected.includes(id)))

  function renderChoice(product) {
    const checked = selected.includes(product.id)
    const blocked = checked && (isExclusion || excluded.includes(product.id))
    const style = blocked ? 'border-error bg-error/10 text-error' : checked ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline-variant bg-surface-container-lowest text-on-surface'
    return (
      <Label key={product.id} className={'min-h-11 min-w-11 cursor-pointer rounded-full border px-4 py-2 text-label ' + style}>
        <input type="checkbox" checked={checked} className={isExclusion ? 'size-4 shrink-0 accent-error' : 'size-4 shrink-0 accent-primary'} onChange={() => onChange(checked ? selected.filter(id => id !== product.id) : [...selected, product.id])} />
        <span>{product.name}</span>
      </Label>
    )
  }

  return (
    <fieldset className="min-w-0" aria-describedby="preference-help">
      <legend className="mb-2 text-label">{title}</legend>
      <div className="flex flex-wrap gap-2">{products.slice(0, 12).map(renderChoice)}</div>
      <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
        <summary className="min-h-11 cursor-pointer py-2 text-label text-primary hover:underline">Ещё продукты</summary>
        <div className="flex flex-wrap gap-2">{products.slice(12).map(renderChoice)}</div>
      </details>
    </fieldset>
  )
}
