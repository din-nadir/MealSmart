import PriceCatalog from './PriceCatalog.jsx'
import BasketComparison from './BasketComparison.jsx'
import { priceCities, priceOfferKey } from '../lib/priceCatalog.js'
import { productsById } from '../lib/shopping.js'
import { products } from '../lib/recipes.js'

export default function PricePanel({ catalog, onCatalogChange, delivery, onDeliveryChange, calculated, manual, budget, selectedProduct, onProductChange }) {
  const cities = priceCities(catalog.offers)
  const offers = new Map(catalog.offers.map(offer => [priceOfferKey(offer.productId, offer.storeId, offer.city), offer]))
  const productId = productsById.has(selectedProduct) || manual.some(entry => entry.manualId === selectedProduct) ? selectedProduct : products[0].id
  return (
    <div id="price-panel" className="grid min-w-0 gap-6">
      <PriceCatalog catalog={catalog} onChange={onCatalogChange} cities={cities} offers={offers} manual={manual} productId={productId} onProductChange={onProductChange} />
      <BasketComparison shoppingEntries={[...calculated, ...manual]} city={catalog.city} cityName={cities.get(catalog.city)} offers={offers} delivery={delivery} onDeliveryChange={onDeliveryChange} budget={budget} />
    </div>
  )
}
