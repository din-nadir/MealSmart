import { demoPriceCity, demoPriceOffers, priceStores } from './prices.js'
import { purchaseUnits } from './shopping.js'

export function normalizePriceCity(city) {
  return typeof city === 'string' ? city.trim().replace(/\s+/g, ' ') : ''
}

export function priceCityKey(city) {
  return normalizePriceCity(city).toLocaleLowerCase('ru')
}

export function priceOfferKey(productId, storeId, city) {
  return JSON.stringify([productId, storeId, priceCityKey(city)])
}

export function validPackageSize(size, unit) {
  return Number.isFinite(size) && size > 0 && (unit !== 'шт.' || Number.isInteger(size))
}

export function priceCities(offers) {
  const cities = new Map([[priceCityKey(demoPriceCity), demoPriceCity]])
  for (const { city } of offers) {
    const key = priceCityKey(city)
    if (key && !cities.has(key)) cities.set(key, city)
  }
  return new Map([...cities].sort(([, a], [, b]) => a.localeCompare(b, 'ru')))
}

export function selectedCity(offers, preferredCity) {
  return preferredCity === '' || priceCities(offers).has(preferredCity) ? preferredCity : priceCityKey(demoPriceCity)
}

export function loadPriceCatalog(saved) {
  const storeIds = new Set(priceStores.map(store => store.id))
  const offers = new Map()
  for (const offer of Array.isArray(saved.offers) ? saved.offers : demoPriceOffers) {
    if (typeof offer?.productId !== 'string' || !storeIds.has(offer.storeId) || !purchaseUnits.includes(offer.unit) ||
      !validPackageSize(offer.packageSize, offer.unit) || !Number.isFinite(offer.priceKzt) || offer.priceKzt <= 0) continue
    const city = normalizePriceCity(offer.city)
    offers.set(priceOfferKey(offer.productId, offer.storeId, city), {
      ...offer,
      city,
      updatedOn: typeof offer.updatedOn === 'string' ? offer.updatedOn : '',
      source: typeof offer.source === 'string' ? offer.source : '',
    })
  }
  const values = [...offers.values()]
  return { city: selectedCity(values, saved.city), offers: values }
}

export function deliveryPreference(deliveryByCity, city, storeId) {
  const { noDelivery, fee } = deliveryByCity[city]?.[storeId] ?? {}
  return { noDelivery: noDelivery === true, fee: Number.isFinite(fee) && fee >= 0 ? fee : null }
}

export function deliveryFee(deliveryByCity, city, storeId) {
  const { noDelivery, fee } = deliveryPreference(deliveryByCity, city, storeId)
  return noDelivery ? 0 : fee
}
