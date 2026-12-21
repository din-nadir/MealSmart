import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { priceStores } from '../lib/prices.js'
import { formatProductAmount } from '../lib/format.js'
import { basketPrice } from '../lib/priceComparison.js'
import BasketAmounts from './BasketAmounts.jsx'
import BasketCheckout from './BasketCheckout.jsx'
import BasketRows from './BasketRows.jsx'

export default function MultiStoreBasket({ basket, minimum, minimumTotal, budget }) {
  return (
    <section id="multi-store-basket" aria-labelledby="multi-store-heading" className="grid min-w-0 gap-4 border-t border-outline-variant pt-4">
      <h3 id="multi-store-heading" className="text-title font-semibold">Покупка в нескольких магазинах</h3>
      <p className="text-body text-on-surface-variant">Магазины выбираются по стоимости всех нужных упаковок каждого товара.</p>
      <BasketAmounts basket={basket} />
      {!basket.complete && <p className="text-body text-on-surface-variant">Неполная корзина</p>}
      {basket.complete && Number.isFinite(minimum) && <p className="text-body text-on-surface-variant">Экономия по сравнению с лучшей корзиной в одном магазине — {formatProductAmount(basketPrice(minimum - basket.subtotal), '₸')}</p>}
      <BasketCheckout basket={basket} minimumTotal={minimumTotal} budget={budget} multiStore />
      <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-4">
        {priceStores.map(store => {
          const rows = basket.rows.filter(({ offer }) => offer.storeId === store.id)
          return rows.length ? <Card key={store.id} data-store={store.id} className="min-w-0 bg-surface-container shadow-level-1"><CardHeader><h4 className="text-title font-semibold text-primary">{store.name}</h4></CardHeader><CardContent><BasketRows rows={rows} /></CardContent></Card> : null
        })}
      </div>
    </section>
  )
}
