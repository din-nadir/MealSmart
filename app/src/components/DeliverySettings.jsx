import { priceStores } from '../lib/prices.js'
import { deliveryPreference } from '../lib/priceCatalog.js'
import DeliveryField from './DeliveryField.jsx'

export default function DeliverySettings({ city, delivery, onChange }) {
  function update(storeId, preference) {
    onChange(current => ({ ...current, [city]: { ...current[city], [storeId]: preference } }))
  }

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-label">Доставка</legend>
      {city ? <div id="delivery-stores" className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-4">{priceStores.map(store => <DeliveryField key={city + ':' + store.id} store={store} preference={deliveryPreference(delivery, city, store.id)} onChange={preference => update(store.id, preference)} />)}</div> : <p className="text-body text-on-surface-variant">Выберите город, чтобы указать доставку.</p>}
    </fieldset>
  )
}
