import { useRef, useState } from 'react'
import { Button } from './ui/button.jsx'
import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { Label } from './ui/label.jsx'
import PurchaseEditor from './PurchaseEditor.jsx'
import PurchaseRow from './PurchaseRow.jsx'
import { createManualPurchaseId, groupShoppingEntries, updateCalculatedPurchase } from '../lib/shopping.js'
import { formatProductAmount } from '../lib/format.js'

export default function ShoppingList({ calculated, shopping, onChange, hasMenu }) {
  const [editor, setEditor] = useState(null)
  const [copyResult, setCopyResult] = useState(null)
  const addRef = useRef(null)
  const triggerRef = useRef(null)
  const fallbackRef = useRef(null)
  const groups = groupShoppingEntries([...calculated, ...shopping.manual])

  function openEditor(event, entry = null) {
    triggerRef.current = event.currentTarget
    setEditor({ entry })
  }

  function closeEditor() {
    setEditor(null)
    requestAnimationFrame(() => (triggerRef.current?.isConnected ? triggerRef.current : addRef.current)?.focus())
  }

  function updatePurchase(entry, quantity, bought) {
    onChange(current => entry.id ? updateCalculatedPurchase(current, entry, quantity, bought) : {
      ...current, manual: current.manual.map(item => item.manualId === entry.manualId ? { ...item, quantity, bought } : item),
    })
    setCopyResult(null)
  }

  function savePurchase(values) {
    const previous = editor.entry
    if (previous?.id) {
      updatePurchase(previous, values.quantity, previous.bought && values.quantity <= previous.quantity)
    } else {
      const entry = {
        ...values,
        manualId: previous?.manualId ?? createManualPurchaseId(),
        bought: previous?.bought === true && values.unit === previous.unit && values.quantity <= previous.quantity,
      }
      onChange(current => ({ ...current, manual: previous ? current.manual.map(item => item.manualId === previous.manualId ? entry : item) : [...current.manual, entry] }))
    }
    setCopyResult(null)
    closeEditor()
  }

  function remove(entry) {
    onChange(current => ({ ...current, manual: current.manual.filter(item => item.manualId !== entry.manualId) }))
    setCopyResult(null)
    addRef.current?.focus()
  }

  async function copyShopping() {
    const text = groups.map(([category, entries]) => [category, ...entries.map(({ bought, name, quantity, unit }) => (bought ? '[x] ' : '[ ] ') + name + ' — ' + formatProductAmount(quantity, unit))].join('\n')).join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopyResult({ message: 'Список скопирован.' })
    } catch {
      setCopyResult({ message: 'Буфер обмена недоступен. Скопируйте текст из поля.', text })
      requestAnimationFrame(() => { fallbackRef.current?.focus(); fallbackRef.current?.select() })
    }
  }

  return (
    <section id="shopping" aria-labelledby="shopping-heading" className="min-w-0">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 id="shopping-heading" className="text-headline">Список покупок</h2>
        <div className="flex flex-wrap gap-2">
          <Button ref={addRef} id="add-purchase" type="button" className="min-h-11 px-4" onClick={event => openEditor(event)}>Добавить товар</Button>
          <Button id="copy-shopping" type="button" variant="outline" className="min-h-11 px-4 text-primary" disabled={!groups.length} onClick={copyShopping}>Копировать список</Button>
        </div>
      </header>
      {!calculated.length && <p role="status" className="mb-4 text-label font-normal text-on-surface-variant">{hasMenu ? 'Запасов хватает на все блюда в меню.' : 'Добавьте блюда в меню, чтобы рассчитать покупки.'}</p>}
      <div id="shopping-groups" className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-4">
        {groups.map(([category, entries]) => (
          <Card key={category} className="min-w-0 bg-surface-container shadow-level-1">
            <CardHeader><h3 className="text-title font-semibold text-primary wrap-anywhere">{category}</h3></CardHeader>
            <CardContent><ul>{entries.map(entry => <PurchaseRow key={entry.id ?? entry.manualId} entry={entry} onToggle={event => updatePurchase(entry, entry.quantity, event.target.checked)} onEdit={event => openEditor(event, entry)} onReset={() => updatePurchase(entry, entry.deficit, entry.bought && entry.deficit <= entry.quantity)} onRemove={() => remove(entry)} />)}</ul></CardContent>
          </Card>
        ))}
      </div>
      {copyResult && <p role="status" className="mt-4 text-label font-normal text-on-surface-variant">{copyResult.message}</p>}
      {copyResult?.text && <div className="mt-4 grid gap-2"><Label htmlFor="shopping-text">Текст для ручного копирования</Label><textarea ref={fallbackRef} id="shopping-text" rows={6} readOnly value={copyResult.text} className="min-h-11 w-full rounded-md border border-outline bg-card p-4 text-body" /></div>}
      {editor && <PurchaseEditor entry={editor.entry} onSave={savePurchase} onClose={closeEditor} />}
    </section>
  )
}
