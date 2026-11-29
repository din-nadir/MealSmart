"use strict";

const basketCity = document.querySelector("#basket-city");
const basketSummary = document.querySelector("#basket-summary");
const basketStores = document.querySelector("#basket-stores");
const storeBasketTemplate = document.querySelector("#store-basket-template");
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

function basketPackageCount(quantity, size) {
  const count = Math.max(1, Math.ceil(quantity / size));
  // A floating-point quotient can be just above an integer even when those packages suffice.
  return count > 1 && (count - 1) * size >= quantity ? count - 1 : count;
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

function createStoreBasket(basket, minimum, isExpanded) {
  const card = storeBasketTemplate.content.firstElementChild.cloneNode(true);
  card.dataset.store = basket.store.id;
  card.querySelector("h3").textContent = basket.store.name;
  renderBasketAmounts(card, basket);

  const note = card.querySelector(".basket-store-note");
  note.textContent = basket.complete
    ? `Разница с минимумом — ${formatProductAmount(basketPrice(basket.subtotal - minimum), "₸")}`
    : "Неполная корзина";

  const details = card.querySelector("details");
  details.hidden = !basket.rows.length;
  details.open = isExpanded;
  details.querySelector("ul").append(...basket.rows.map(createBasketRow));
  return card;
}

function renderMultiStoreBasket(basket, minimum) {
  multiStoreBasket.hidden = false;
  renderBasketAmounts(multiStoreBasket, basket);
  multiStoreNote.hidden = basket.complete && !Number.isFinite(minimum);
  if (!basket.complete) {
    multiStoreNote.textContent = "Неполная корзина";
  } else if (!multiStoreNote.hidden) {
    const difference = formatProductAmount(basketPrice(minimum - basket.subtotal), "₸");
    multiStoreNote.textContent = `Экономия по сравнению с лучшей корзиной в одном магазине — ${difference}`;
  }

  multiStoreGroups.replaceChildren();
  for (const store of priceStores) {
    const rows = basket.rows.filter(({ offer }) => offer.storeId === store.id);
    if (!rows.length) {
      continue;
    }
    const group = document.createElement("section");
    group.className = "basket-store";
    group.dataset.store = store.id;
    const heading = document.createElement("h4");
    heading.textContent = store.name;
    const list = document.createElement("ul");
    list.className = "entry-list";
    list.append(...rows.map(createBasketRow));
    group.append(heading, list);
    multiStoreGroups.append(group);
  }
}

function renderBasketComparison() {
  const entries = basketQuantities(groupedPurchases.flatMap(([, purchases]) => purchases));
  basketCity.textContent = priceCity.value ? `Город — ${priceCity.selectedOptions[0].text}` : "Город не указан.";
  if (!entries.length) {
    basketSummary.textContent = "Нет товаров для сравнения";
    basketStores.replaceChildren();
    multiStoreBasket.hidden = true;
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
    basketSummary.textContent = "Полных корзин в одном магазине нет.";
  }

  const expandedStores = new Set([...basketStores.querySelectorAll("details[open]")].map((details) =>
    details.closest(".basket-store").dataset.store,
  ));
  basketStores.replaceChildren(...baskets.map((basket) =>
    createStoreBasket(basket, minimum, expandedStores.has(basket.store.id)),
  ));
  renderMultiStoreBasket(assessMultiStoreBasket(entries, baskets), minimum);
}

document.addEventListener("mealsmart:prices-updated", renderBasketComparison);
document.addEventListener("mealsmart:shopping-updated", renderBasketComparison);
renderBasketComparison();
