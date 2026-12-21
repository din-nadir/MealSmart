import { Button } from './ui/button.jsx'
import EntryCheck from './EntryCheck.jsx'
import { formatProductAmount } from '../lib/format.js'

export default function PurchaseRow({ entry, onToggle, onEdit, onReset, onRemove }) {
  const label = entry.name + (entry.id ? ' (по меню)' : ' (вручную)')
  return (
    <li data-product-id={entry.id} data-manual-id={entry.manualId} className="grid min-w-0 gap-2 border-t border-outline-variant py-4">
      <div className="min-w-0 wrap-anywhere">
        <strong className={entry.bought ? 'line-through text-on-surface-variant' : undefined}>{entry.name}</strong>
        <p className="text-body text-on-surface-variant">{formatProductAmount(entry.quantity, entry.unit)}</p>
        {!entry.id && <p className="text-label font-normal text-on-surface-variant">Вручную</p>}
        {entry.id && entry.quantity !== entry.deficit && <p className="text-label font-normal text-on-surface-variant">По меню — {formatProductAmount(entry.deficit, entry.unit)}</p>}
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <EntryCheck label="Куплено" accessibleName={'Куплено — ' + label} checked={entry.bought} onChange={onToggle} />
        <Button type="button" variant="outline" className="min-h-11 px-2 text-primary" aria-label={'Изменить товар — ' + label} onClick={onEdit}>Изменить</Button>
        {entry.id && entry.quantity !== entry.deficit && <Button type="button" variant="outline" className="min-h-11 px-2 text-primary" aria-label={'Вернуть расчёт — ' + entry.name} onClick={onReset}>Вернуть расчёт</Button>}
        {!entry.id && <Button type="button" variant="outline" className="min-h-11 px-2 text-primary" aria-label={'Удалить товар — ' + entry.name} onClick={onRemove}>Удалить</Button>}
      </div>
    </li>
  )
}
