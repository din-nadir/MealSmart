import { useRef, useState } from 'react'
import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { Button } from './ui/button.jsx'
import { Label } from './ui/label.jsx'
import { budgetPriceCatalog, priceStores } from '../lib/prices.js'
import { productsByName, productsById } from '../lib/shopping.js'
import { formatProductAmount } from '../lib/format.js'
import { priceCityKey, priceOfferKey, selectedCity } from '../lib/priceCatalog.js'
import PriceOfferRow from './PriceOfferRow.jsx'
import PriceEditor from './PriceEditor.jsx'
import StoreCatalogLink from './StoreCatalogLink.jsx'

export default function PriceCatalog({ catalog, onChange, cities, offers, manual, productId, onProductChange }) {
  const [editor, setEditor] = useState(null)
  const [status, setStatus] = useState('')
  const addRef = useRef(null)
  const triggerRef = useRef(null)
  const listRef = useRef(null)
  const product = productsById.get(productId) ?? manual.find(entry => entry.manualId === productId)
  const visibleOffers = priceStores.flatMap(store => {
    const offer = offers.get(priceOfferKey(productId, store.id, catalog.city))
    return offer ? [{ store, offer }] : []
  })

  function openEditor(event, offer = null) {
    triggerRef.current = event.currentTarget
    setEditor({ offer })
  }

  function closeEditor() {
    setEditor(null)
    requestAnimationFrame(() => (triggerRef.current?.isConnected ? triggerRef.current : addRef.current)?.focus())
  }

  function saveOffer(offer) {
    const previous = editor.offer
    const previousKey = previous && priceOfferKey(previous.productId, previous.storeId, previous.city)
    const key = priceOfferKey(offer.productId, offer.storeId, offer.city)
    onChange(current => ({
      city: priceCityKey(offer.city),
      offers: [...current.offers.filter(item => {
        const itemKey = priceOfferKey(item.productId, item.storeId, item.city)
        return itemKey !== previousKey && itemKey !== key
      }), offer],
    }))
    setEditor(null)
    setStatus(previous ? 'Предложение изменено.' : 'Предложение добавлено.')
    requestAnimationFrame(() => (listRef.current?.querySelector('[data-store="' + offer.storeId + '"] button') ?? addRef.current)?.focus())
  }

  function removeOffer(offer) {
    const key = priceOfferKey(offer.productId, offer.storeId, offer.city)
    onChange(current => {
      const remaining = current.offers.filter(item => priceOfferKey(item.productId, item.storeId, item.city) !== key)
      return { city: selectedCity(remaining, current.city), offers: remaining }
    })
    setStatus('Предложение удалено.')
    addRef.current?.focus()
  }

  function changeCity(event) {
    const city = event.target.value
    onChange(current => ({ ...current, city }))
    setStatus('')
  }

  return (
    <section id="prices" aria-labelledby="prices-heading" className="min-w-0 scroll-mt-4">
      <Card className="min-w-0 shadow-level-1">
        <CardHeader className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="prices-heading" className="text-headline">Каталог цен</h2>
          <Button ref={addRef} id="add-price-offer" type="button" className="min-h-11 max-w-full px-4 whitespace-normal" onClick={event => openEditor(event)}>Добавить предложение</Button>
        </CardHeader>
        <CardContent className="grid min-w-0 gap-4">
          <p className="text-label font-normal text-on-surface-variant">{budgetPriceCatalog.label}</p>
          <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4">
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="price-city">Город</Label>
              <select id="price-city" value={catalog.city} onChange={changeCity} className="min-h-11 w-full min-w-0 rounded-md border border-outline bg-card px-4 py-2 text-body">
                {[...cities].map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                <option value="">Город не указан</option>
              </select>
            </div>
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="price-product">Продукт</Label>
              <select id="price-product" value={productId} onChange={event => { onProductChange(event.target.value); setStatus('') }} className="min-h-11 w-full min-w-0 rounded-md border border-outline bg-card px-4 py-2 text-body">
                {productsByName.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                {manual.length > 0 && <optgroup label="Товары, добавленные вручную">{manual.map(item => <option key={item.manualId} value={item.manualId}>{item.name} · {formatProductAmount(item.quantity, item.unit)}</option>)}</optgroup>}
              </select>
            </div>
          </div>
          {visibleOffers.length ? <ul ref={listRef} id="price-offers" className="grid min-w-0 gap-4 xl:grid-cols-2">{visibleOffers.map(({ store, offer }) => <PriceOfferRow key={store.id} store={store} offer={offer} onEdit={event => openEditor(event, offer)} onRemove={() => removeOffer(offer)} />)}</ul> : <p className="text-label text-on-surface-variant">Для этого продукта здесь пока нет предложений.</p>}
          {status && <p role="status" className="text-label text-on-surface-variant">{status}</p>}
          <div className="grid gap-2 border-t border-outline-variant pt-4">
            <p className="text-body">Проверьте город, цены и наличие на сайте магазина.</p>
            <nav aria-label="Официальные каталоги магазинов" className="flex flex-wrap gap-2">{priceStores.map(store => <StoreCatalogLink key={store.id} store={store} />)}</nav>
          </div>
        </CardContent>
      </Card>
      {editor && <PriceEditor product={product} productId={productId} offer={editor.offer} city={catalog.city} cities={cities} offers={offers} onSave={saveOffer} onClose={closeEditor} />}
    </section>
  )
}
