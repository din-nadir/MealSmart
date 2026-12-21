import { formatProductAmount } from '../lib/format.js'
import PriceOfferDetails from './PriceOfferDetails.jsx'

export default function BasketRows({ rows }) {
  return (
    <ul className="min-w-0">
      {rows.map(({ entry, offer, packages, cost }) => (
        <li key={JSON.stringify([entry.productId, entry.unit])} className="grid min-w-0 gap-2 border-t border-outline-variant py-4 wrap-anywhere">
          <strong>{entry.name}</strong>
          <p className="text-body text-on-surface-variant">К покупке {formatProductAmount(entry.quantity, entry.unit)} · {formatProductAmount(packages, 'уп.')} по {formatProductAmount(offer.packageSize, offer.unit)} · {formatProductAmount(offer.priceKzt, '₸')} за упаковку = {formatProductAmount(cost, '₸')}</p>
          <PriceOfferDetails offer={offer} />
        </li>
      ))}
    </ul>
  )
}
