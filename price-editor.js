"use strict";

const priceCatalogKey = "mealsmart.priceCatalog";
const savedPriceCatalog = readSettings(priceCatalogKey);
const priceStoreIds = new Set(priceStores.map(({ id }) => id));
const priceCity = document.querySelector("#price-city");
const priceProduct = document.querySelector("#price-product");
const priceOffersList = document.querySelector("#price-offers");
const priceOffersEmpty = document.querySelector("#price-offers-empty");
const priceCatalogStatus = document.querySelector("#price-catalog-status");
const priceOfferTemplate = document.querySelector("#price-offer-template");
const addPriceOffer = document.querySelector("#add-price-offer");
const priceEditor = document.querySelector("#price-editor");
const priceEditorForm = document.querySelector("#price-editor-form");
const priceEditorHeading = document.querySelector("#price-editor-heading");
const priceEditorProduct = document.querySelector("#price-editor-product");
const offerStore = document.querySelector("#offer-store");
const offerCity = document.querySelector("#offer-city");
const offerCities = document.querySelector("#offer-cities");
const offerPackage = document.querySelector("#offer-package");
const offerPackageLabel = document.querySelector("#offer-package-label");
const offerPrice = document.querySelector("#offer-price");
const offerDate = document.querySelector("#offer-date");
const offerSource = document.querySelector("#offer-source");
const offerError = document.querySelector("#offer-error");
let editingPriceOffer = null;

function normalizePriceCity(city) {
  return typeof city === "string" ? city.trim().replace(/\s+/g, " ") : "";
}

function priceCityKey(city) {
  return normalizePriceCity(city).toLocaleLowerCase("ru");
}

function priceOfferKey(productId, storeId, city) {
  return JSON.stringify([productId, storeId, priceCityKey(city)]);
}

function validPackageSize(size, unit) {
  return Number.isFinite(size) && size > 0 && (unit !== "шт." || Number.isInteger(size));
}

const priceOffers = new Map();
for (const offer of Array.isArray(savedPriceCatalog.offers) ? savedPriceCatalog.offers : demoPriceOffers) {
  if (typeof offer?.productId !== "string" || !priceStoreIds.has(offer.storeId) ||
      !purchaseUnits.has(offer.unit) || !validPackageSize(offer.packageSize, offer.unit) ||
      !Number.isFinite(offer.priceKzt) || offer.priceKzt <= 0) {
    continue;
  }
  const city = normalizePriceCity(offer.city);
  priceOffers.set(priceOfferKey(offer.productId, offer.storeId, city), {
    ...offer,
    city,
    updatedOn: typeof offer.updatedOn === "string" ? offer.updatedOn : "",
    source: typeof offer.source === "string" ? offer.source : "",
  });
}

function savePriceCatalog() {
  writeSettings(priceCatalogKey, { city: priceCity.value, offers: [...priceOffers.values()] });
  document.dispatchEvent(new Event("mealsmart:prices-updated"));
}

function renderPriceCities(preferredCity) {
  const defaultCity = priceCityKey(demoPriceCity);
  const cities = new Map([[defaultCity, demoPriceCity]]);
  for (const { city } of priceOffers.values()) {
    const key = priceCityKey(city);
    if (key && !cities.has(key)) {
      cities.set(key, city);
    }
  }

  const orderedCities = [...cities].sort(([, a], [, b]) => a.localeCompare(b, "ru"));
  priceCity.replaceChildren(
    ...orderedCities.map(([key, city]) => new Option(city, key)),
    new Option("Город не указан", ""),
  );
  priceCity.value = preferredCity === "" || cities.has(preferredCity) ? preferredCity : defaultCity;
  offerCities.replaceChildren(...orderedCities.map(([, city]) => new Option(city)));
}

function renderPriceProducts() {
  const preferredProduct = priceProduct.value || products[0].id;
  const manualOptions = document.createElement("optgroup");
  manualOptions.label = "Товары, добавленные вручную";
  for (const entry of manualPurchases) {
    const label = `${entry.name} · ${formatProductAmount(entry.quantity, entry.unit)}`;
    manualOptions.append(new Option(label, entry.manualId));
  }
  priceProduct.replaceChildren(...productsByName.map(({ id, name }) => new Option(name, id)));
  if (manualOptions.childElementCount) {
    priceProduct.append(manualOptions);
  }
  priceProduct.value = preferredProduct;
  if (!priceProduct.value) {
    priceProduct.value = products[0].id;
  }
  renderPriceOffers();
}

function showPriceCatalogStatus(message) {
  priceCatalogStatus.textContent = message;
  priceCatalogStatus.hidden = !message;
}

const priceCatalogLinkTemplate = document.querySelector("#price-catalog-link-template");

function createStoreCatalogLink(store, label) {
  const link = priceCatalogLinkTemplate.content.firstElementChild.cloneNode(true);
  link.href = store.catalogUrl;
  link.textContent = label;
  return link;
}

function renderPriceOfferDetails(container, offer) {
  const date = offer.updatedOn.split("-").reverse().join(".");
  const metadata = document.createElement("span");
  metadata.textContent = [offer.city, date, offer.source].filter(Boolean).join(" · ");
  const store = priceStores.find(({ id }) => id === offer.storeId);
  const link = createStoreCatalogLink(store, "Сверить цену");
  link.setAttribute("aria-label", `Сверить цену на сайте ${store.name}`);
  if (metadata.textContent) {
    container.append(metadata);
  }
  container.append(link);
}

function renderPriceOffers() {
  priceOffersList.replaceChildren();
  for (const { id, name } of priceStores) {
    const key = priceOfferKey(priceProduct.value, id, priceCity.value);
    const offer = priceOffers.get(key);
    if (!offer) {
      continue;
    }

    const row = priceOfferTemplate.content.firstElementChild.cloneNode(true);
    row.dataset.store = id;
    row.querySelector(".entry-name").textContent = name;
    const size = formatProductAmount(offer.packageSize, offer.unit);
    const price = formatProductAmount(offer.priceKzt, "₸");
    row.querySelector(".entry-amount").textContent = `${size} · ${price} за упаковку`;
    renderPriceOfferDetails(row.querySelector(".price-offer-details"), offer);

    const edit = row.querySelector(".entry-edit");
    edit.setAttribute("aria-label", `Изменить предложение — ${name}`);
    edit.addEventListener("click", () => openPriceEditor(offer));
    const remove = row.querySelector(".entry-remove");
    remove.setAttribute("aria-label", `Удалить предложение — ${name}`);
    remove.addEventListener("click", () => {
      priceOffers.delete(key);
      renderPriceCities(priceCity.value);
      savePriceCatalog();
      renderPriceOffers();
      showPriceCatalogStatus("Предложение удалено.");
      addPriceOffer.focus();
    });
    priceOffersList.append(row);
  }
  priceOffersEmpty.hidden = priceOffersList.childElementCount > 0;
}

function selectedPriceProduct() {
  return productsById.get(priceProduct.value) ?? manualPurchases.find(({ manualId }) => manualId === priceProduct.value);
}

function clearOfferError() {
  offerError.hidden = true;
  for (const control of priceEditorForm.querySelectorAll('[aria-invalid="true"]')) {
    control.removeAttribute("aria-invalid");
  }
}

function showOfferError(control, message) {
  control.setAttribute("aria-invalid", "true");
  offerError.textContent = message;
  offerError.hidden = false;
  control.focus();
}

function openPriceEditor(offer = null) {
  const product = selectedPriceProduct();
  const unusedStore = priceStores.find(({ id }) => !priceOffers.has(priceOfferKey(priceProduct.value, id, priceCity.value)));
  editingPriceOffer = offer;
  priceEditorHeading.textContent = offer ? "Изменить предложение" : "Добавить предложение";
  priceEditorProduct.textContent = product.name;
  offerStore.value = offer?.storeId ?? unusedStore?.id ?? priceStores[0].id;
  offerCity.value = offer?.city ?? (priceCity.value ? priceCity.selectedOptions[0].text : "");
  offerPackageLabel.textContent = `Размер упаковки, ${product.unit}`;
  offerPackage.step = product.unit === "шт." ? "1" : "any";
  offerPackage.value = offer?.unit === product.unit ? offer.packageSize : "";
  offerPrice.value = offer?.priceKzt ?? "";
  offerDate.value = offer?.updatedOn ?? "";
  offerSource.value = offer?.source ?? "";
  clearOfferError();
  priceEditor.showModal();
  (offer ? offerPackage : offerStore).focus();
}

offerStore.append(...priceStores.map(({ id, name }) => new Option(name, id)));
addPriceOffer.addEventListener("click", () => openPriceEditor());
document.querySelector("#offer-cancel").addEventListener("click", () => priceEditor.close());
priceEditorForm.addEventListener("input", clearOfferError);
priceEditorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const product = selectedPriceProduct();
  const productId = priceProduct.value;
  const storeId = offerStore.value;
  const city = normalizePriceCity(offerCity.value);
  const packageSize = offerPackage.valueAsNumber;
  const priceKzt = offerPrice.valueAsNumber;
  if (!validPackageSize(packageSize, product.unit)) {
    const message = product.unit === "шт." ? "Введите целое число штук больше нуля." : "Введите размер упаковки больше нуля.";
    showOfferError(offerPackage, message);
    return;
  }
  if (!Number.isFinite(priceKzt) || priceKzt <= 0) {
    showOfferError(offerPrice, "Введите цену больше 0 ₸.");
    return;
  }
  if (!offerDate.validity.valid) {
    showOfferError(offerDate, "Введите дату полностью или оставьте поле пустым.");
    return;
  }

  const key = priceOfferKey(productId, storeId, city);
  const previousKey = editingPriceOffer && priceOfferKey(productId, editingPriceOffer.storeId, editingPriceOffer.city);
  if (key !== previousKey && priceOffers.has(key)) {
    showOfferError(offerStore, "Для этого продукта, магазина и города уже есть предложение.");
    return;
  }
  if (previousKey && previousKey !== key) {
    priceOffers.delete(previousKey);
  }
  priceOffers.set(key, {
    productId, storeId, city, unit: product.unit, packageSize, priceKzt,
    updatedOn: offerDate.value, source: offerSource.value.trim(),
  });
  priceEditor.close();
  renderPriceCities(priceCityKey(city));
  savePriceCatalog();
  renderPriceOffers();
  showPriceCatalogStatus(editingPriceOffer ? "Предложение изменено." : "Предложение добавлено.");
  priceOffersList.querySelector(`[data-store="${storeId}"] .entry-edit`)?.focus();
});

priceCity.addEventListener("change", () => {
  savePriceCatalog();
  showPriceCatalogStatus("");
  renderPriceOffers();
});
priceProduct.addEventListener("change", () => {
  showPriceCatalogStatus("");
  renderPriceOffers();
});
document.addEventListener("mealsmart:shopping-updated", renderPriceProducts);

document.querySelector("#price-catalog-label").textContent = budgetPriceCatalog.label;
document.querySelector("#store-catalog-links").append(...priceStores.map((store) => createStoreCatalogLink(store, store.name)));
renderPriceCities(savedPriceCatalog.city);
renderPriceProducts();
