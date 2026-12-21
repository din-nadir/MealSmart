import { useRef, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog.jsx'
import { Button } from './ui/button.jsx'
import { Label } from './ui/label.jsx'
import EntryCheck from './EntryCheck.jsx'
import QuantityField from './QuantityField.jsx'
import { productsById, productsByName, quantityInputError } from '../lib/shopping.js'

export default function PantryEditor({ pantry, initialId, forceAvailable, onSave, onClose }) {
  const [productId, setProductId] = useState(initialId)
  const [quantity, setQuantity] = useState(String(pantry[initialId]?.quantity ?? ''))
  const [available, setAvailable] = useState(forceAvailable || (pantry[initialId]?.available ?? true))
  const [errors, setErrors] = useState(() => ({ product: '', quantity: forceAvailable ? 'Введите число больше нуля.' : '' }))
  const productRef = useRef(null)
  const quantityRef = useRef(null)
  const product = productsById.get(productId)

  function validateQuantity(raw, id, inStock) {
    return quantityInputError(raw, productsById.get(id)?.unit, Boolean(pantry[id]) && !inStock)
  }

  function changeProduct(event) {
    const id = event.target.value
    const entry = pantry[id]
    setProductId(id)
    if (errors.product) {
      setErrors({ product: '', quantity: errors.quantity ? validateQuantity(quantity, id, available) : '' })
    } else {
      setQuantity(String(entry?.quantity ?? ''))
      setAvailable(entry?.available ?? true)
      setErrors({ product: '', quantity: '' })
    }
  }

  function changeQuantity(raw) {
    setQuantity(raw)
    if (errors.quantity) setErrors(current => ({ ...current, quantity: validateQuantity(raw, productId, available) }))
  }

  function changeAvailable(event) {
    const checked = event.target.checked
    setAvailable(checked)
    if (errors.quantity) setErrors(current => ({ ...current, quantity: validateQuantity(quantity, productId, checked) }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const nextErrors = { product: product ? '' : 'Выберите продукт.', quantity: validateQuantity(quantity, productId, available) }
    setErrors(nextErrors)
    if (nextErrors.product) productRef.current?.focus()
    else if (nextErrors.quantity) quantityRef.current?.focus()
    else onSave(productId, { quantity: Number(quantity.trim()), unit: product.unit, available })
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-4 sm:max-w-[30rem] sm:p-6" onOpenAutoFocus={event => { event.preventDefault(); if (initialId) quantityRef.current?.focus(); else productRef.current?.focus() }}>
        <DialogHeader className="text-left">
          <DialogTitle className="text-headline">{pantry[productId] ? 'Изменить запас' : 'Добавить запас'}</DialogTitle>
          <DialogDescription>Укажите продукт, количество и наличие.</DialogDescription>
        </DialogHeader>
        <form id="pantry-form" onSubmit={handleSubmit} noValidate className="grid min-w-0 gap-4">
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="pantry-product">Продукт</Label>
            <select ref={productRef} id="pantry-product" value={productId} onChange={changeProduct} required aria-invalid={Boolean(errors.product)} aria-describedby={errors.product ? 'pantry-product-error' : undefined} className="min-h-11 w-full min-w-0 rounded-md border border-outline bg-card px-4 py-2 text-body aria-invalid:border-error">
              <option value="">Выберите продукт</option>
              {productsByName.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            {errors.product && <p id="pantry-product-error" role="alert" className="text-label text-error">{errors.product}</p>}
          </div>
          <QuantityField ref={quantityRef} id="pantry-quantity" label={product ? 'Количество, ' + product.unit : 'Количество'} value={quantity} onChange={changeQuantity} error={errors.quantity} />
          <div className="justify-self-start"><EntryCheck id="pantry-available" label="В наличии" checked={available} onChange={changeAvailable} /></div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="min-h-11 px-4">{pantry[productId] ? 'Сохранить запас' : 'Добавить запас'}</Button>
            <Button type="button" variant="outline" className="min-h-11 px-4" onClick={onClose}>Отмена</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
