import { Button } from './ui/button.jsx'
import { formatProductAmount } from '../lib/format.js'
import PriceOfferDetails from './PriceOfferDetails.jsx'

export default function PriceOfferRow({ offer, store, onEdit, onRemove }) {
  return (
    <li data-store={store.id} className="grid min-w-0 gap-2 rounded-lg border border-outline-variant p-4">
      <strong className="text-title">{store.name}</strong>
      <p className="text-body text-on-surface-variant">{formatProductAmount(offer.packageSize, offer.unit)} · {formatProductAmount(offer.priceKzt, '₸')} за упаковку</p>
      <PriceOfferDetails offer={offer} />
      <div className="flex min-w-0 flex-wrap gap-2">
        <Button type="button" variant="outline" className="min-h-11 px-4 text-primary" aria-label={'Изменить предложение — ' + store.name} onClick={onEdit}>Изменить</Button>
        <Button type="button" variant="outline" className="min-h-11 px-4 text-primary" aria-label={'Удалить предложение — ' + store.name} onClick={onRemove}>Удалить</Button>
      </div>
    </li>
  )
}
