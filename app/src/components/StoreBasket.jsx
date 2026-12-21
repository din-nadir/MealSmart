import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { formatProductAmount } from '../lib/format.js'
import { basketPrice } from '../lib/priceComparison.js'
import BasketAmounts from './BasketAmounts.jsx'
import BasketCheckout from './BasketCheckout.jsx'
import BasketRows from './BasketRows.jsx'

export default function StoreBasket({ basket, minimum, minimumTotal, budget }) {
  return (
    <Card data-store={basket.store.id} className="min-w-0 bg-surface-container shadow-level-1">
      <CardHeader><h3 className="text-title font-semibold text-primary">{basket.store.name}</h3></CardHeader>
      <CardContent className="grid min-w-0 gap-4">
        <BasketAmounts basket={basket} />
        <p className="text-body text-on-surface-variant">{basket.complete ? 'Разница с минимумом — ' + formatProductAmount(basketPrice(basket.subtotal - minimum), '₸') : 'Неполная корзина'}</p>
        <BasketCheckout basket={basket} minimumTotal={minimumTotal} budget={budget} />
        {basket.rows.length > 0 && <details><summary className="min-h-11 cursor-pointer py-2 text-label text-primary hover:underline">Упаковки и цены</summary><BasketRows rows={basket.rows} /></details>}
      </CardContent>
    </Card>
  )
}
