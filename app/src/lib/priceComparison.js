import { priceOfferKey, deliveryFee } from './priceCatalog.js'

export function basketQuantities(entries) {
  const quantities = new Map();
  for (const { id, manualId, name, unit, quantity } of entries) {
    const productId = id ?? manualId;
    const key = JSON.stringify([productId, unit]);
    const current = quantities.get(key);
    if (current) {
      current.quantity += quantity;
    } else {
      quantities.set(key, { productId, name, unit, quantity });
    }
  }
  return [...quantities.values()];
}

function decimalParts(value) {
  const [coefficient, exponent] = value.toExponential().split("e");
  const [whole, fraction = ""] = coefficient.split(".");
  return { digits: BigInt(whole + fraction), power: Number(exponent) - fraction.length };
}

export function basketPackageCount(quantity, size) {
  if (!Number.isFinite(quantity)) {
    return Infinity;
  }

  // Align the decimal places before dividing to preserve exact package boundaries.
  const amount = decimalParts(quantity);
  const pack = decimalParts(size);
  const power = Math.min(amount.power, pack.power);
  const unitsNeeded = amount.digits * 10n ** BigInt(amount.power - power);
  const unitsPerPack = pack.digits * 10n ** BigInt(pack.power - power);
  const count = (unitsNeeded + unitsPerPack - 1n) / unitsPerPack;
  return Math.max(1, Number(count));
}

export function basketPrice(amount) {
  const rounded = Number(amount.toPrecision(15));
  return Number.isFinite(rounded) ? rounded : amount;
}

function summarizeBasket(rows, missing, unavailable) {
  const total = rows.reduce((sum, { cost }) => sum + cost, 0);
  const subtotal = rows.length && Number.isFinite(total) ? basketPrice(total) : null;
  const complete = subtotal !== null && !missing.length && !unavailable.length;
  return { rows, missing, unavailable, subtotal, complete };
}

export function assessStoreBasket(entries, store, city, priceOffers) {
  const rows = [];
  const missing = [];
  const unavailable = [];

  for (const entry of entries) {
    const offer = city && priceOffers.get(priceOfferKey(entry.productId, store.id, city));
    if (!offer || offer.unit !== entry.unit) {
      missing.push(entry);
      continue;
    }

    const packages = basketPackageCount(entry.quantity, offer.packageSize);
    const cost = packages * offer.priceKzt;
    if (!Number.isFinite(cost)) {
      unavailable.push(entry);
      continue;
    }
    rows.push({ entry, offer, packages, cost: basketPrice(cost) });
  }

  return { store, ...summarizeBasket(rows, missing, unavailable) };
}

export function assessMultiStoreBasket(entries, baskets) {
  const bestRows = new Map();
  const unavailableEntries = new Set();
  // Baskets follow priceStores order, so an equal cost keeps the first store.
  for (const basket of baskets) {
    for (const row of basket.rows) {
      const current = bestRows.get(row.entry);
      if (!current || row.cost < current.cost) {
        bestRows.set(row.entry, row);
      }
    }
    for (const entry of basket.unavailable) {
      unavailableEntries.add(entry);
    }
  }

  const rows = [];
  const missing = [];
  const unavailable = [];
  for (const entry of entries) {
    const row = bestRows.get(entry);
    if (row) {
      rows.push(row);
    } else if (unavailableEntries.has(entry)) {
      unavailable.push(entry);
    } else {
      missing.push(entry);
    }
  }
  return summarizeBasket(rows, missing, unavailable);
}

export function assessBasketCheckout(basket, city, stores, deliveryByCity) {
  let feeSum = 0;
  const missingDelivery = [];
  for (const store of stores) {
    const fee = deliveryFee(deliveryByCity, city, store.id);
    if (fee === null) {
      missingDelivery.push(store.name);
    } else {
      feeSum += fee;
    }
  }

  const hasDeliveryStores = stores.length > 0;
  const delivery = hasDeliveryStores && !missingDelivery.length && Number.isFinite(feeSum) ? basketPrice(feeSum) : null;
  let total = null;
  if (basket.complete && delivery !== null) {
    const sum = basket.subtotal + delivery;
    if (Number.isFinite(sum)) {
      total = basketPrice(sum);
    }
  }
  return { ...basket, hasDeliveryStores, missingDelivery, delivery, total };
}
