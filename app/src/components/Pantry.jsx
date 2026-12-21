import { useRef, useState } from 'react'
import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { Button } from './ui/button.jsx'
import PantryRow from './PantryRow.jsx'
import PantryEditor from './PantryEditor.jsx'
import { productsByName } from '../lib/shopping.js'

export default function Pantry({ pantry, onChange }) {
  const [editor, setEditor] = useState(null)
  const triggerRef = useRef(null)
  const addRef = useRef(null)
  const entries = productsByName.filter(product => pantry[product.id])

  function openEditor(event, productId = '', forceAvailable = false) {
    triggerRef.current = event.currentTarget
    setEditor({ productId, forceAvailable })
  }

  function closeEditor() {
    setEditor(null)
    requestAnimationFrame(() => (triggerRef.current?.isConnected ? triggerRef.current : addRef.current)?.focus())
  }

  function save(productId, entry) {
    onChange(current => ({ ...current, [productId]: entry }))
    closeEditor()
  }

  function toggle(event, productId) {
    const available = event.target.checked
    if (available && pantry[productId].quantity === 0) {
      openEditor(event, productId, true)
    } else {
      onChange(current => ({ ...current, [productId]: { ...current[productId], available } }))
    }
  }

  function remove(productId) {
    onChange(current => {
      const next = { ...current }
      delete next[productId]
      return next
    })
    addRef.current?.focus()
  }

  return (
    <section id="pantry" aria-labelledby="pantry-heading" className="min-w-0">
      <Card className="min-w-0 shadow-level-1">
        <CardHeader className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="pantry-heading" className="text-headline">Мои запасы</h2>
          <Button ref={addRef} type="button" className="min-h-11 px-4" onClick={event => openEditor(event)}>Добавить запас</Button>
        </CardHeader>
        <CardContent>
          {entries.length ? <ul>{entries.map(product => <PantryRow key={product.id} product={product} entry={pantry[product.id]} onToggle={event => toggle(event, product.id)} onEdit={event => openEditor(event, product.id)} onRemove={() => remove(product.id)} />)}</ul> : <p className="text-label font-normal text-on-surface-variant">Добавьте продукты, которые есть дома.</p>}
        </CardContent>
      </Card>
      {editor && <PantryEditor pantry={pantry} initialId={editor.productId} forceAvailable={editor.forceAvailable} onSave={save} onClose={closeEditor} />}
    </section>
  )
}
