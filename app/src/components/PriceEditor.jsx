import { useRef, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog.jsx'
import { Button } from './ui/button.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import { priceStores } from '../lib/prices.js'
import { normalizePriceCity, priceOfferKey, validPackageSize } from '../lib/priceCatalog.js'

export default function PriceEditor({ product, productId, offer, city, cities, offers, onSave, onClose }) {
  const unusedStore = priceStores.find(({ id }) => !offers.has(priceOfferKey(productId, id, city)))
  const [fields, setFields] = useState(() => ({
    store: offer?.storeId ?? unusedStore?.id ?? priceStores[0].id,
    city: offer?.city ?? cities.get(city) ?? '',
    package: offer?.unit === product.unit ? String(offer.packageSize) : '',
    price: String(offer?.priceKzt ?? ''),
    date: offer?.updatedOn ?? '',
    source: offer?.source ?? '',
  }))
  const [error, setError] = useState(null)
  const formRef = useRef(null)

  function update(event, field) {
    const value = event.target.value
    setFields(current => ({ ...current, [field]: value }))
    if (error?.field === field || (error?.field === 'store' && field === 'city')) setError(null)
  }

  function showError(field, message) {
    setError({ field, message })
    formRef.current?.querySelector('#offer-' + field)?.focus()
  }

  function handleSubmit(e) {
    e.preventDefault()
    const packageSize = Number(fields.package)
    const priceKzt = Number(fields.price)
    if (!validPackageSize(packageSize, product.unit)) {
      showError('package', product.unit === 'шт.' ? 'Введите целое число штук больше нуля.' : 'Введите размер упаковки больше нуля.')
    } else if (!Number.isFinite(priceKzt) || priceKzt <= 0) {
      showError('price', 'Введите цену больше 0 ₸.')
    } else if (!formRef.current.querySelector('#offer-date').validity.valid) {
      showError('date', 'Введите дату полностью или оставьте поле пустым.')
    } else {
      const normalizedCity = normalizePriceCity(fields.city)
      const key = priceOfferKey(productId, fields.store, normalizedCity)
      const previousKey = offer && priceOfferKey(productId, offer.storeId, offer.city)
      if (key !== previousKey && offers.has(key)) {
        showError('store', 'Для этого продукта, магазина и города уже есть предложение.')
      } else {
        onSave({ productId, storeId: fields.store, city: normalizedCity, unit: product.unit, packageSize, priceKzt, updatedOn: fields.date, source: fields.source.trim() })
      }
    }
  }

  const inputFields = [
    { name: 'city', label: 'Город (необязательно)', type: 'text', list: 'offer-cities' },
    { name: 'package', label: 'Размер упаковки, ' + product.unit, type: 'number', min: 0, step: product.unit === 'шт.' ? 1 : 'any', required: true },
    { name: 'price', label: 'Цена за упаковку, ₸', type: 'number', min: 0, step: 'any', required: true },
    { name: 'date', label: 'Дата обновления (необязательно)', type: 'date' },
    { name: 'source', label: 'Источник цены (необязательно)', type: 'text' },
  ]

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-4 sm:max-w-[30rem] sm:p-6" onOpenAutoFocus={event => { event.preventDefault(); formRef.current?.querySelector(offer ? '#offer-package' : '#offer-store')?.focus() }}>
        <DialogHeader className="text-left">
          <DialogTitle className="text-headline">{offer ? 'Изменить предложение' : 'Добавить предложение'}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{product.name}</DialogDescription>
        </DialogHeader>
        <form ref={formRef} id="price-editor-form" onSubmit={handleSubmit} noValidate className="grid min-w-0 gap-4">
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="offer-store">Магазин</Label>
            <select id="offer-store" value={fields.store} onChange={event => update(event, 'store')} required className="min-h-11 w-full min-w-0 rounded-md border border-outline bg-card px-4 py-2 text-body aria-invalid:border-error" aria-invalid={error?.field === 'store'} aria-describedby={error?.field === 'store' ? 'offer-error' : undefined}>
              {priceStores.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}
            </select>
            {error?.field === 'store' && <p id="offer-error" role="alert" className="text-label text-error">{error.message}</p>}
          </div>
          {inputFields.map(({ name, label, ...props }) => (
            <div key={name} className="grid min-w-0 gap-2">
              <Label htmlFor={'offer-' + name}>{label}</Label>
              <Input id={'offer-' + name} {...props} value={fields[name]} onChange={event => update(event, name)} className="min-h-11 border-outline px-4 text-body" aria-invalid={error?.field === name} aria-describedby={error?.field === name ? 'offer-error' : undefined} />
              {error?.field === name && <p id="offer-error" role="alert" className="text-label text-error">{error.message}</p>}
            </div>
          ))}
          <datalist id="offer-cities">{[...cities.values()].map(name => <option key={name} value={name} />)}</datalist>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="min-h-11 px-4">Сохранить</Button>
            <Button type="button" variant="outline" className="min-h-11 px-4" onClick={onClose}>Отмена</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
