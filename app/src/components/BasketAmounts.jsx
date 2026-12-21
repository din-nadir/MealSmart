import { formatProductAmount } from '../lib/format.js'

function itemNames(entries) {
  return entries.map(({ name, unit, quantity }) => name + ' (' + formatProductAmount(quantity, unit) + ')').join(', ')
}

export default function BasketAmounts({ basket }) {
  return (
    <>
      {basket.subtotal !== null && <p className="basket-store-total text-title font-bold tabular-nums wrap-anywhere">{basket.complete ? 'Стоимость товаров' : 'Сумма по оценённым позициям'} — {formatProductAmount(basket.subtotal, '₸')}</p>}
      {basket.missing.length > 0 && <p className="text-body text-on-surface-variant wrap-anywhere">Нет цены: {itemNames(basket.missing)}.</p>}
      {(basket.unavailable.length > 0 || (basket.rows.length > 0 && basket.subtotal === null)) && <p className="text-body text-on-surface-variant wrap-anywhere">{basket.unavailable.length ? 'Не удалось оценить: ' + itemNames(basket.unavailable) + '.' : 'Сумма товаров выходит за пределы расчёта.'}</p>}
    </>
  )
}
