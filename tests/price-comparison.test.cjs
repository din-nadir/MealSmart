"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const city = "Проверка";
const magnum = { id: "magnum", name: "Magnum" };
const small = { id: "small", name: "SMALL" };
const priceOfferKey = (product, store, city) => JSON.stringify([product, store, city]);

function setup() {
  const priceOffers = new Map();
  const deliverySettings = { [city]: { magnum: { fee: 700 }, small: { fee: 900 } } };
  const checkoutFields = new Map();
  const context = vm.createContext({
    document: {
      addEventListener() {},
      querySelector: () => ({
        replaceChildren() {},
        content: { cloneNode: () => ({
          querySelector(selector) {
            const field = {};
            checkoutFields.set(selector, field);
            return field;
          },
        }) },
      }),
    },
    groupedPurchases: [],
    priceCity: { value: "" },
    priceStores: [],
    readSettings: () => deliverySettings,
    priceOfferKey,
    priceOffers,
    weekSettings: { budget: 5000 },
    formatProductAmount: (amount, unit) => `${amount} ${unit}`,
  });
  for (const file of ["delivery.js", "price-comparison.js"]) {
    vm.runInContext(readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
  }
  const addOffer = (product, store, packageSize, priceKzt) => {
    priceOffers.set(priceOfferKey(product, store.id, city), {
      storeId: store.id, unit: "г", packageSize, priceKzt,
    });
  };
  return { ...context, addOffer, deliverySettings, checkoutFields };
}

test("fractional packs cover the exact quantity and round up above the boundary", () => {
  const { addOffer, assessStoreBasket } = setup();
  addOffer("chicken", magnum, 0.03, 100);
  const cases = [
    [0.329, 11, 1100],
    [0.33, 11, 1100],
    [0.33000000000000007, 12, 1200],
    [0.331, 12, 1200],
  ];
  for (const [quantity, packages, cost] of cases) {
    const basket = assessStoreBasket([{ productId: "chicken", quantity, unit: "г" }], magnum, city);
    assert.deepEqual(
      [basket.rows[0].packages, basket.rows[0].cost, basket.subtotal],
      [packages, cost, cost],
      `Количество товара: ${quantity} г`,
    );
  }
});

test("whole pack sizes retain exact and partial package pricing", () => {
  const { addOffer, assessStoreBasket } = setup();
  addOffer("chicken", magnum, 500, 1200);
  for (const [quantity, packages, cost] of [[500, 1, 1200], [700, 2, 2400], [1000, 2, 2400]]) {
    const basket = assessStoreBasket([{ productId: "chicken", quantity, unit: "г" }], magnum, city);
    assert.equal(basket.rows[0].packages, packages);
    assert.equal(basket.subtotal, cost);
  }
});

test("store and mixed baskets preserve merchandise, delivery and budget breakdowns", () => {
  const {
    addOffer, assessStoreBasket, assessMultiStoreBasket, assessBasketCheckout,
    renderBasketCheckout, checkoutFields, deliverySettings,
  } = setup();
  const entries = [
    { productId: "chicken", quantity: 700, unit: "г" },
    { productId: "rice", quantity: 140, unit: "г" },
  ];
  addOffer("chicken", magnum, 500, 1200);
  addOffer("rice", magnum, 800, 1600);
  addOffer("chicken", small, 700, 1900);
  addOffer("rice", small, 800, 2600);
  const baskets = [magnum, small].map((store) => assessStoreBasket(entries, store, city));
  const mixed = assessMultiStoreBasket(entries, baskets);
  const card = { querySelector: () => ({ replaceChildren() {} }) };

  const singleCheckout = assessBasketCheckout(baskets[0], city, [magnum]);
  assert.deepEqual([singleCheckout.subtotal, singleCheckout.delivery, singleCheckout.total], [4000, 700, 4700]);
  renderBasketCheckout(card, singleCheckout, 4700);
  assert.equal(checkoutFields.get(".basket-budget").textContent, "Остаток бюджета — 300 ₸");

  const mixedCheckout = assessBasketCheckout(mixed, city, [magnum, small]);
  assert.deepEqual([mixedCheckout.subtotal, mixedCheckout.delivery, mixedCheckout.total], [3500, 1600, 5100]);
  renderBasketCheckout(card, mixedCheckout, 4700, true);
  assert.equal(checkoutFields.get(".basket-budget").textContent, "Перерасход бюджета — 100 ₸");

  delete deliverySettings[city].small;
  assert.equal(assessBasketCheckout(mixed, city, [magnum, small]).total, null);
  deliverySettings[city].small = { noDelivery: true };
  assert.equal(assessBasketCheckout(mixed, city, [magnum, small]).total, 4200);
});
