"use strict";

const basketCity = document.querySelector("#basket-city");
const basketSummary = document.querySelector("#basket-summary");
const basketStores = document.querySelector("#basket-stores");
const storeBasketTemplate = document.querySelector("#store-basket-template");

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

function basketPackageCount(quantity, size) {
  const count = Math.max(1, Math.ceil(quantity / size));
  // A floating-point quotient can be just above an integer even when those packages suffice.
  return count > 1 && (count - 1) * size >= quantity ? count - 1 : count;
}

function basketPrice(amount) {
  const rounded = Number(amount.toPrecision(15));
  return Number.isFinite(rounded) ? rounded : amount;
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
    rows.push({ entry, offer, packages, cost });
  }

  const total = rows.reduce((sum, { cost }) => sum + cost, 0);
  const subtotal = rows.length && Number.isFinite(total) ? basketPrice(total) : null;
  const complete = subtotal !== null && !missing.length && !unavailable.length;
  return { store, rows, missing, unavailable, subtotal, complete };
}

function createBasketRow({ entry, offer, packages, cost }) {
  const row = document.createElement("li");
  row.className = "entry-row";
  const details = document.createElement("div");
  details.className = "entry-details";
  const name = document.createElement("strong");
  name.textContent = entry.name;
  const calculation = document.createElement("p");
  calculation.className = "entry-amount";
  const quantity = formatProductAmount(entry.quantity, entry.unit);
  const packageSize = formatProductAmount(offer.packageSize, offer.unit);
  const packagePrice = formatProductAmount(offer.priceKzt, "₸");
  const rowPrice = formatProductAmount(cost, "₸");
  calculation.textContent = `К покупке ${quantity} · ${formatProductAmount(packages, "уп.")} по ${packageSize} · ${packagePrice} за упаковку = ${rowPrice}`;
  const source = document.createElement("p");
  source.className = "entry-amount";
  source.textContent = formatPriceOfferDetails(offer);
  source.hidden = !source.textContent;
  details.append(name, calculation, source);
  row.append(details);
  return row;
}

function basketItemNames(entries) {
  return entries.map(({ name, unit, quantity }) => `${name} (${formatProductAmount(quantity, unit)})`).join(", ");
}

function createStoreBasket(basket, minimum, isExpanded) {
  const card = storeBasketTemplate.content.firstElementChild.cloneNode(true);
  card.dataset.store = basket.store.id;
  card.querySelector("h3").textContent = basket.store.name;

  const note = card.querySelector(".basket-store-note");
  note.textContent = basket.complete
    ? `Разница с минимумом — ${formatProductAmount(basketPrice(basket.subtotal - minimum), "₸")}`
    : "Неполная корзина";

  const total = card.querySelector(".basket-store-total");
  if (basket.subtotal !== null) {
    const label = basket.complete ? "Стоимость товаров" : "Сумма по оценённым позициям";
    total.textContent = `${label} — ${formatProductAmount(basket.subtotal, "₸")}`;
    total.hidden = false;
  }

  const missing = card.querySelector(".basket-store-missing");
  if (basket.missing.length) {
    missing.textContent = `Нет цены: ${basketItemNames(basket.missing)}.`;
    missing.hidden = false;
  }

  const unavailable = card.querySelector(".basket-store-unavailable");
  if (basket.unavailable.length || (basket.rows.length && basket.subtotal === null)) {
    unavailable.textContent = basket.unavailable.length
      ? `Не удалось оценить: ${basketItemNames(basket.unavailable)}.`
      : "Сумма товаров выходит за пределы расчёта.";
    unavailable.hidden = false;
  }

  const details = card.querySelector("details");
  details.hidden = !basket.rows.length;
  details.open = isExpanded;
  details.querySelector("ul").append(...basket.rows.map(createBasketRow));
  return card;
}

function renderBasketComparison() {
  const entries = basketQuantities(groupedPurchases.flatMap(([, purchases]) => purchases));
  basketCity.textContent = priceCity.value ? `Город — ${priceCity.selectedOptions[0].text}` : "Город не указан.";
  if (!entries.length) {
    basketSummary.textContent = "Нет товаров для сравнения";
    basketStores.replaceChildren();
    return;
  }

  const baskets = priceStores.map((store) => assessStoreBasket(entries, store, priceCity.value));
  const completeBaskets = baskets.filter(({ complete }) => complete);
  const minimum = Math.min(...completeBaskets.map(({ subtotal }) => subtotal));
  const leaders = completeBaskets.filter(({ subtotal }) => subtotal === minimum).map(({ store }) => store.name);
  if (leaders.length) {
    const label = leaders.length > 1 ? "Самые выгодные магазины" : "Самый выгодный магазин";
    basketSummary.textContent = `${label} по стоимости товаров — ${leaders.join(", ")}.`;
  } else {
    basketSummary.textContent = "Полных корзин нет.";
  }

  const expandedStores = new Set([...basketStores.querySelectorAll("details[open]")].map((details) =>
    details.closest(".basket-store").dataset.store,
  ));
  basketStores.replaceChildren(...baskets.map((basket) =>
    createStoreBasket(basket, minimum, expandedStores.has(basket.store.id)),
  ));
}

document.addEventListener("mealsmart:prices-updated", renderBasketComparison);
document.addEventListener("mealsmart:shopping-updated", renderBasketComparison);
renderBasketComparison();
