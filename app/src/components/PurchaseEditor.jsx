import { useRef, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog.jsx'
import { Button } from './ui/button.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import QuantityField from './QuantityField.jsx'
import { categories, isPurchaseQuantity, purchaseNameError, quantityInputError } from '../lib/shopping.js'
import { formatProductAmount } from '../lib/format.js'

export default function PurchaseEditor({ entry, onSave, onClose }) {
  const calculated = Boolean(entry?.id)
  const [name, setName] = useState(calculated ? '' : entry?.name ?? '')
  const [category, setCategory] = useState(calculated ? '' : entry?.category ?? '')
  const [unit, setUnit] = useState(entry?.unit ?? 'г')
  const [quantity, setQuantity] = useState(String(entry?.quantity ?? ''))
  const [errors, setErrors] = useState({ name: '', quantity: '' })
  const nameRef = useRef(null)
  const quantityRef = useRef(null)

  function validateQuantity(raw, currentUnit) {
    if (calculated) return !/[^0-9.eE+-]/.test(raw.trim()) && isPurchaseQuantity(Number(raw.trim())) ? '' : 'Введите число больше нуля.'
    return quantityInputError(raw, currentUnit, false, 1000000)
  }

  function changeName(event) {
    const value = event.target.value
    setName(value)
    if (errors.name) setErrors(current => ({ ...current, name: purchaseNameError(value) }))
  }

  function changeQuantity(raw) {
    setQuantity(raw)
    if (errors.quantity) setErrors(current => ({ ...current, quantity: validateQuantity(raw, unit) }))
  }

  function changeUnit(event) {
    const value = event.target.value
    setUnit(value)
    if (errors.quantity) setErrors(current => ({ ...current, quantity: validateQuantity(quantity, value) }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const nextErrors = { name: calculated ? '' : purchaseNameError(name), quantity: validateQuantity(quantity, unit) }
    setErrors(nextErrors)
    if (nextErrors.name) nameRef.current?.focus()
    else if (nextErrors.quantity) quantityRef.current?.focus()
    else onSave({ name: name.trim(), category: category.trim(), unit, quantity: Number(quantity.trim()) })
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-4 sm:max-w-[30rem] sm:p-6" onOpenAutoFocus={event => { event.preventDefault(); if (calculated) quantityRef.current?.focus(); else nameRef.current?.focus() }}>
        <DialogHeader className="text-left">
          <DialogTitle className="text-headline">{calculated ? 'Изменить количество' : entry ? 'Изменить товар' : 'Добавить товар'}</DialogTitle>
          <DialogDescription>{calculated ? entry.name + ' · по меню ' + formatProductAmount(entry.deficit, entry.unit) : 'Укажите название, количество и единицу измерения.'}</DialogDescription>
        </DialogHeader>
        <form id="purchase-editor-form" onSubmit={handleSubmit} noValidate className="grid min-w-0 gap-4">
          {!calculated && <fieldset className="grid min-w-0 gap-4">
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="purchase-name">Название</Label>
              <Input ref={nameRef} id="purchase-name" type="text" value={name} onChange={changeName} required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'purchase-name-error' : undefined} className="min-h-11 border-outline px-4 text-body" />
              {errors.name && <p id="purchase-name-error" role="alert" className="text-label text-error">{errors.name}</p>}
            </div>
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="purchase-category">Категория (необязательно)</Label>
              <Input id="purchase-category" type="text" value={category} onChange={e => setCategory(e.target.value)} list="purchase-categories" className="min-h-11 border-outline px-4 text-body" />
              <datalist id="purchase-categories">{categories.map(item => <option key={item} value={item} />)}</datalist>
            </div>
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="purchase-unit">Единица измерения</Label>
              <select id="purchase-unit" value={unit} onChange={changeUnit} className="min-h-11 w-full min-w-0 rounded-md border border-outline bg-card px-4 py-2 text-body">
                <option value="г">Граммы (г)</option>
                <option value="мл">Миллилитры (мл)</option>
                <option value="шт.">Штуки (шт.)</option>
              </select>
            </div>
          </fieldset>}
          <QuantityField ref={quantityRef} id="purchase-quantity" label={'Количество, ' + unit} value={quantity} onChange={changeQuantity} error={errors.quantity} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="min-h-11 px-4">Сохранить</Button>
            <Button type="button" variant="outline" className="min-h-11 px-4" onClick={onClose}>Отмена</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
