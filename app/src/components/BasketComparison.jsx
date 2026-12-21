import { Card, CardContent, CardHeader } from './ui/card.jsx'
import { Button } from './ui/button.jsx'
import { priceStores } from '../lib/prices.js'
import { basketQuantities, assessStoreBasket, assessMultiStoreBasket, assessBasketCheckout } from '../lib/priceComparison.js'
import DeliverySettings from './DeliverySettings.jsx'
import StoreBasket from './StoreBasket.jsx'
import MultiStoreBasket from './MultiStoreBasket.jsx'

function leaderText(leaders, comparison, emptyMessage) {
  if (!leaders.length) return emptyMessage
  return (leaders.length > 1 ? 'Самые выгодные магазины' : 'Самый выгодный магазин') + ' ' + comparison + ' — ' + leaders.join(', ') + '.'
}

export default function BasketComparison({ shoppingEntries, city, cityName, offers, delivery, onDeliveryChange, budget }) {
  const entries = basketQuantities(shoppingEntries)
  const baskets = priceStores.map(store => assessBasketCheckout(assessStoreBasket(entries, store, city, offers), city, [store], delivery))
  const completeBaskets = baskets.filter(basket => basket.complete)
  const minimum = Math.min(...completeBaskets.map(basket => basket.subtotal))
  const leaders = completeBaskets.filter(basket => basket.subtotal === minimum).map(basket => basket.store.name)
  const pricedDeliveryBaskets = baskets.filter(basket => basket.total !== null)
  const minimumTotal = Math.min(...pricedDeliveryBaskets.map(basket => basket.total))
  const deliveryLeaders = pricedDeliveryBaskets.filter(basket => basket.total === minimumTotal).map(basket => basket.store.name)
  const multi = assessMultiStoreBasket(entries, baskets)
  const usedStores = new Set(multi.rows.map(row => row.offer.storeId))
  const multiCheckout = assessBasketCheckout(multi, city, priceStores.filter(store => usedStores.has(store.id)), delivery)

  return (
    <section id="price-comparison" aria-labelledby="price-comparison-heading" className="min-w-0 scroll-mt-4">
      <Card className="min-w-0 shadow-level-1">
        <CardHeader className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="price-comparison-heading" className="text-headline">Сравнение корзин по магазинам</h2>
          <Button asChild variant="outline" className="min-h-11 px-4 text-primary"><a href="#price-city">Изменить город</a></Button>
        </CardHeader>
        <CardContent className="grid min-w-0 gap-4">
          <p className="text-body text-on-surface-variant">{city ? 'Город — ' + cityName : 'Город не указан.'}</p>
          <DeliverySettings city={city} delivery={delivery} onChange={onDeliveryChange} />
          <p id="basket-summary" role="status" className="text-label text-on-surface-variant">{entries.length ? leaderText(leaders, 'по стоимости товаров', 'Полных корзин в одном магазине нет.') : 'Нет товаров для сравнения'}</p>
          {entries.length > 0 && <p id="basket-delivery-summary" role="status" className="text-label text-on-surface-variant">{leaderText(deliveryLeaders, 'с учётом доставки', 'Полных итогов с учётом доставки нет.')}</p>}
          {budget === null && <p className="text-body text-on-surface-variant">Бюджет на неделю не задан.</p>}
          {entries.length > 0 && <>
            <div id="basket-stores" className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-4">{baskets.map(basket => <StoreBasket key={basket.store.id} basket={basket} minimum={minimum} minimumTotal={minimumTotal} budget={budget} />)}</div>
            <MultiStoreBasket basket={multiCheckout} minimum={minimum} minimumTotal={minimumTotal} budget={budget} />
          </>}
        </CardContent>
      </Card>
    </section>
  )
}
