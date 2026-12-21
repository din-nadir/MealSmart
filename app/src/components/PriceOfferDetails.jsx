import { priceStores } from '../lib/prices.js'
import StoreCatalogLink from './StoreCatalogLink.jsx'

export default function PriceOfferDetails({ offer }) {
  const store = priceStores.find(item => item.id === offer.storeId)
  const metadata = [offer.city, offer.updatedOn.split('-').reverse().join('.'), offer.source].filter(Boolean).join(' · ')
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 text-body text-on-surface-variant wrap-anywhere">
      {metadata && <span className="min-w-0">{metadata}</span>}
      <StoreCatalogLink store={store} label="Сверить цену" />
    </div>
  )
}
