"use strict";

const basketCity = document.querySelector("#basket-city");
const basketSummary = document.querySelector("#basket-summary");
const basketDeliverySummary = document.querySelector("#basket-delivery-summary");
const basketBudgetNote = document.querySelector("#basket-budget-note");
const basketStores = document.querySelector("#basket-stores");
const storeBasketTemplate = document.querySelector("#store-basket-template");
const basketCheckoutTemplate = document.querySelector("#basket-checkout-template");
const multiStoreBasket = document.querySelector("#multi-store-basket");
const multiStoreNote = document.querySelector("#multi-store-note");
const multiStoreGroups = document.querySelector("#multi-store-groups");

function basketQuantities(entries) {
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

function basketPackageCount(quantity, size) {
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

function basketPrice(amount) {
  const rounded = Number(amount.toPrecision(15));
  return Number.isFinite(rounded) ? rounded : amount;
}

function summarizeBasket(rows, missing, unavailable) {
  const total = rows.reduce((sum, { cost }) => sum + cost, 0);
  const subtotal = rows.length && Number.isFinite(total) ? basketPrice(total) : null;
  const complete = subtotal !== null && !missing.length && !unavailable.length;
  return { rows, missing, unavailable, subtotal, complete };
}

function assessStoreBasket(entries, store, city) {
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

function assessMultiStoreBasket(entries, baskets) {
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

function assessBasketCheckout(basket, city, stores) {
  let feeSum = 0;
  const missingDelivery = [];
  for (const store of stores) {
    const fee = deliveryFee(city, store.id);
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

const basketProductTemplate = document.querySelector("#basket-product-template");
const multiStoreGroupTemplate = document.querySelector("#multi-store-group-template");

function createBasketRow({ entry, offer, packages, cost }) {
  const row = basketProductTemplate.content.firstElementChild.cloneNode(true);
  const [calculation, source] = row.querySelectorAll(".entry-amount");
  row.querySelector("strong").textContent = entry.name;
  const quantity = formatProductAmount(entry.quantity, entry.unit);
  const packageSize = formatProductAmount(offer.packageSize, offer.unit);
  const packagePrice = formatProductAmount(offer.priceKzt, "₸");
  const rowPrice = formatProductAmount(cost, "₸");
  calculation.textContent = `К покупке ${quantity} · ${formatProductAmount(packages, "уп.")} по ${packageSize} · ${packagePrice} за упаковку = ${rowPrice}`;
  renderPriceOfferDetails(source, offer);
  return row;
}

function basketItemNames(entries) {
  return entries.map(({ name, unit, quantity }) => `${name} (${formatProductAmount(quantity, unit)})`).join(", ");
}

function renderBasketAmounts(card, basket) {
  const total = card.querySelector(".basket-store-total");
  total.hidden = basket.subtotal === null;
  if (basket.subtotal !== null) {
    const label = basket.complete ? "Стоимость товаров" : "Сумма по оценённым позициям";
    total.textContent = `${label} — ${formatProductAmount(basket.subtotal, "₸")}`;
  }

  const missing = card.querySelector(".basket-store-missing");
  missing.hidden = !basket.missing.length;
  if (basket.missing.length) {
    missing.textContent = `Нет цены: ${basketItemNames(basket.missing)}.`;
  }

  const unavailable = card.querySelector(".basket-store-unavailable");
  unavailable.hidden = !basket.unavailable.length && !(basket.rows.length && basket.subtotal === null);
  if (!unavailable.hidden) {
    unavailable.textContent = basket.unavailable.length
      ? `Не удалось оценить: ${basketItemNames(basket.unavailable)}.`
      : "Сумма товаров выходит за пределы расчёта.";
  }
}

function renderBasketCheckout(card, basket, minimumTotal, multiStore = false) {
  const checkout = basketCheckoutTemplate.content.cloneNode(true);
  const shipping = checkout.querySelector(".basket-delivery");
  if (basket.delivery !== null) {
    const label = multiStore && !basket.complete ? "Доставка по оценённым позициям" : "Доставка";
    shipping.textContent = `${label} — ${formatProductAmount(basket.delivery, "₸")}`;
  } else if (basket.missingDelivery.length) {
    const stores = multiStore ? ` — ${basket.missingDelivery.join(", ")}` : "";
    shipping.textContent = `Стоимость доставки не указана${stores}.`;
  } else {
    shipping.textContent = basket.hasDeliveryStores
      ? "Не удалось рассчитать стоимость доставки."
      : "Доставка недоступна.";
  }

  const total = checkout.querySelector(".basket-final-total");
  if (basket.total === null) {
    total.textContent = weekSettings.budget === null ? "Итог недоступен." : "Итог и результат по бюджету недоступны.";
  } else {
    total.textContent = `Итог с доставкой — ${formatProductAmount(basket.total, "₸")}`;

    if (Number.isFinite(minimumTotal)) {
      const comparison = checkout.querySelector(".basket-total-difference");
      const delta = basketPrice(basket.total - minimumTotal);
      const difference = formatProductAmount(Math.abs(delta), "₸");
      if (!multiStore) {
        comparison.textContent = `Разница с лучшим итогом — ${difference}`;
      } else if (delta === 0) {
        comparison.textContent = "Итог совпадает с лучшим итогом в одном магазине.";
      } else {
        const direction = delta < 0 ? "дешевле" : "дороже";
        comparison.textContent = `С доставкой на ${difference} ${direction} лучшей корзины в одном магазине.`;
      }
      comparison.hidden = false;
    }

    if (weekSettings.budget !== null) {
      const budget = checkout.querySelector(".basket-budget");
      const remainder = basketPrice(weekSettings.budget - basket.total);
      if (remainder === 0) {
        budget.textContent = "Ровно по бюджету";
      } else {
        const label = remainder > 0 ? "Остаток бюджета" : "Перерасход бюджета";
        budget.textContent = `${label} — ${formatProductAmount(Math.abs(remainder), "₸")}`;
      }
      budget.hidden = false;
    }
  }
  card.querySelector(".basket-checkout").replaceChildren(checkout);
}

function createStoreBasket(basket, minimum, minimumTotal, isExpanded) {
  const card = storeBasketTemplate.content.firstElementChild.cloneNode(true);
  card.dataset.store = basket.store.id;
  card.querySelector("h3").textContent = basket.store.name;
  renderBasketAmounts(card, basket);

  const note = card.querySelector(".basket-store-note");
  note.textContent = basket.complete
    ? `Разница с минимумом — ${formatProductAmount(basketPrice(basket.subtotal - minimum), "₸")}`
    : "Неполная корзина";
  renderBasketCheckout(card, basket, minimumTotal);

  const details = card.querySelector("details");
  details.hidden = !basket.rows.length;
  details.open = isExpanded;
  details.querySelector("ul").append(...basket.rows.map(createBasketRow));
  return card;
}

function renderMultiStoreBasket(basket, minimum, minimumTotal) {
  multiStoreBasket.hidden = false;
  renderBasketAmounts(multiStoreBasket, basket);
  multiStoreNote.hidden = basket.complete && !Number.isFinite(minimum);
  if (!basket.complete) {
    multiStoreNote.textContent = "Неполная корзина";
  } else if (!multiStoreNote.hidden) {
    const difference = formatProductAmount(basketPrice(minimum - basket.subtotal), "₸");
    multiStoreNote.textContent = `Экономия по сравнению с лучшей корзиной в одном магазине — ${difference}`;
  }
  renderBasketCheckout(multiStoreBasket, basket, minimumTotal, true);

  multiStoreGroups.replaceChildren();
  for (const store of priceStores) {
    const rows = basket.rows.filter(({ offer }) => offer.storeId === store.id);
    if (!rows.length) {
      continue;
    }
    const group = multiStoreGroupTemplate.content.firstElementChild.cloneNode(true);
    group.dataset.store = store.id;
    group.querySelector("h4").textContent = store.name;
    group.querySelector(".entry-list").append(...rows.map(createBasketRow));
    multiStoreGroups.append(group);
  }
}

function basketLeaderText(leaders, comparison, emptyMessage) {
  if (!leaders.length) {
    return emptyMessage;
  }
  const label = leaders.length > 1 ? "Самые выгодные магазины" : "Самый выгодный магазин";
  return `${label} ${comparison} — ${leaders.join(", ")}.`;
}

function renderBasketComparison() {
  const entries = basketQuantities(groupedPurchases.flatMap(([, purchases]) => purchases));
  const city = priceCity.value;
  basketCity.textContent = city ? `Город — ${priceCity.selectedOptions[0].text}` : "Город не указан.";
  basketDeliverySummary.hidden = !entries.length;
  basketBudgetNote.hidden = weekSettings.budget !== null;
  if (!entries.length) {
    basketSummary.textContent = "Нет товаров для сравнения";
    basketStores.replaceChildren();
    multiStoreBasket.hidden = true;
    return;
  }

  const baskets = priceStores.map((store) => assessBasketCheckout(assessStoreBasket(entries, store, city), city, [store]));
  const completeBaskets = baskets.filter(({ complete }) => complete);
  const minimum = Math.min(...completeBaskets.map(({ subtotal }) => subtotal));
  const leaders = completeBaskets.filter(({ subtotal }) => subtotal === minimum).map(({ store }) => store.name);
  basketSummary.textContent = basketLeaderText(leaders, "по стоимости товаров", "Полных корзин в одном магазине нет.");

  const pricedDeliveryBaskets = baskets.filter(({ total }) => total !== null);
  const minimumTotal = Math.min(...pricedDeliveryBaskets.map(({ total }) => total));
  const deliveryLeaders = pricedDeliveryBaskets.filter(({ total }) => total === minimumTotal).map(({ store }) => store.name);
  basketDeliverySummary.textContent = basketLeaderText(deliveryLeaders, "с учётом доставки", "Полных итогов с учётом доставки нет.");

  const expandedStores = new Set([...basketStores.querySelectorAll("details[open]")].map((details) =>
    details.closest(".basket-store").dataset.store,
  ));
  basketStores.replaceChildren(...baskets.map((basket) =>
    createStoreBasket(basket, minimum, minimumTotal, expandedStores.has(basket.store.id)),
  ));
  const multi = assessMultiStoreBasket(entries, baskets);
  const usedStores = new Set(multi.rows.map(({ offer }) => offer.storeId));
  const multiStores = priceStores.filter(({ id }) => usedStores.has(id));
  renderMultiStoreBasket(assessBasketCheckout(multi, city, multiStores), minimum, minimumTotal);
}

document.addEventListener("mealsmart:prices-updated", renderBasketComparison);
document.addEventListener("mealsmart:shopping-updated", renderBasketComparison);
document.addEventListener("mealsmart:delivery-updated", renderBasketComparison);
renderBasketComparison();
