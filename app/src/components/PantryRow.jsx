import { Button } from './ui/button.jsx'
import EntryCheck from './EntryCheck.jsx'
import { formatProductAmount } from '../lib/format.js'

export default function PantryRow({ product, entry, onToggle, onEdit, onRemove }) {
  return (
    <li data-product-id={product.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-outline-variant py-4">
      <div className="min-w-0 wrap-anywhere">
        <strong>{product.name}</strong>
        <p className="text-body text-on-surface-variant">{formatProductAmount(entry.quantity, product.unit)}</p>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <EntryCheck label="В наличии" accessibleName={'В наличии — ' + product.name} checked={entry.available} onChange={onToggle} />
        <Button type="button" variant="outline" className="min-h-11 px-2 text-primary sm:px-4" aria-label={'Изменить запас — ' + product.name} onClick={onEdit}>Изменить</Button>
        <Button type="button" variant="outline" className="min-h-11 px-2 text-primary sm:px-4" aria-label={'Удалить запас — ' + product.name} onClick={onRemove}>Удалить</Button>
      </div>
    </li>
  )
}
