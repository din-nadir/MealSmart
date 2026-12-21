import { formatProductAmount } from '../lib/format.js'
import { basketPrice } from '../lib/priceComparison.js'

export default function BasketCheckout({ basket, minimumTotal, budget, multiStore = false }) {
  let deliveryText
  if (basket.delivery !== null) {
    deliveryText = (multiStore && !basket.complete ? 'Доставка по оценённым позициям' : 'Доставка') + ' — ' + formatProductAmount(basket.delivery, '₸')
  } else if (basket.missingDelivery.length) {
    deliveryText = 'Стоимость доставки не указана' + (multiStore ? ' — ' + basket.missingDelivery.join(', ') : '') + '.'
  } else {
    deliveryText = basket.hasDeliveryStores ? 'Не удалось рассчитать стоимость доставки.' : 'Доставка недоступна.'
  }

  let differenceText = ''
  if (basket.total !== null && Number.isFinite(minimumTotal)) {
    const delta = basketPrice(basket.total - minimumTotal)
    const difference = formatProductAmount(Math.abs(delta), '₸')
    if (!multiStore) differenceText = 'Разница с лучшим итогом — ' + difference
    else if (delta === 0) differenceText = 'Итог совпадает с лучшим итогом в одном магазине.'
    else differenceText = 'С доставкой на ' + difference + (delta < 0 ? ' дешевле' : ' дороже') + ' лучшей корзины в одном магазине.'
  }

  let budgetText = ''
  let remainder = null
  if (basket.total !== null && budget !== null) {
    remainder = basketPrice(budget - basket.total)
    budgetText = remainder === 0 ? 'Ровно по бюджету' : (remainder > 0 ? 'Остаток бюджета' : 'Перерасход бюджета') + ' — ' + formatProductAmount(Math.abs(remainder), '₸')
  }

  return (
    <div className="grid min-w-0 gap-2 border-t border-outline-variant pt-4 wrap-anywhere">
      <p className="basket-delivery text-body text-on-surface-variant">{deliveryText}</p>
      <p className="basket-final-total text-title font-bold tabular-nums">{basket.total === null ? (budget === null ? 'Итог недоступен.' : 'Итог и результат по бюджету недоступны.') : 'Итог с доставкой — ' + formatProductAmount(basket.total, '₸')}</p>
      {differenceText && <p className="text-body text-on-surface-variant">{differenceText}</p>}
      {budgetText && <p className={remainder < 0 ? 'basket-budget text-body text-error' : 'basket-budget text-body text-on-surface-variant'}>{budgetText}</p>}
    </div>
  )
}
