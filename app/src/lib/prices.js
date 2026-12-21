import { products } from './recipes.js'

// Размер упаковки задан в единице соответствующего продукта из recipes.js.
export const budgetPriceCatalog = {
  label: "Ориентировочно. Демонстрационные цены",
  packages: {
    chicken: { packageSize: 500, priceKzt: 1200 },
    turkey: { packageSize: 500, priceKzt: 1750 },
    fish: { packageSize: 500, priceKzt: 1800 },
    seafood: { packageSize: 400, priceKzt: 1950 },
    eggs: { packageSize: 10, priceKzt: 820 },
    milk: { packageSize: 1000, priceKzt: 540 },
    oats: { packageSize: 400, priceKzt: 480 },
    rice: { packageSize: 800, priceKzt: 780 },
    potatoes: { packageSize: 1000, priceKzt: 320 },
    tomatoes: { packageSize: 500, priceKzt: 540 },
    carrots: { packageSize: 1000, priceKzt: 310 },
    beans: { packageSize: 240, priceKzt: 580 },
    buckwheat: { packageSize: 800, priceKzt: 720 },
    pasta: { packageSize: 450, priceKzt: 510 },
    lentils: { packageSize: 450, priceKzt: 720 },
    chickpeas: { packageSize: 240, priceKzt: 670 },
    bread: { packageSize: 400, priceKzt: 430 },
    "cottage-cheese": { packageSize: 350, priceKzt: 890 },
    yogurt: { packageSize: 300, priceKzt: 620 },
    cheese: { packageSize: 200, priceKzt: 1090 },
    apple: { packageSize: 1000, priceKzt: 670 },
    banana: { packageSize: 500, priceKzt: 480 },
    berries: { packageSize: 250, priceKzt: 950 },
    cucumber: { packageSize: 500, priceKzt: 470 },
    onion: { packageSize: 1000, priceKzt: 300 },
    garlic: { packageSize: 100, priceKzt: 330 },
    cabbage: { packageSize: 1000, priceKzt: 365 },
    zucchini: { packageSize: 500, priceKzt: 475 },
    mushrooms: { packageSize: 300, priceKzt: 690 },
    "bell-pepper": { packageSize: 500, priceKzt: 740 },
    lemon: { packageSize: 250, priceKzt: 430 },
    broccoli: { packageSize: 400, priceKzt: 930 },
    oil: { packageSize: 500, priceKzt: 740 },
    salt: { packageSize: 500, priceKzt: 170 },
    water: { packageSize: 1500, priceKzt: 250 },
  },
};

export const demoPriceCity = "Астана";
export const priceStores = [
  { id: "magnum", name: "Magnum", catalogUrl: "https://magnum.kz/catalog?city=astana", demoFactors: [1, 1, 1] },
  { id: "small", name: "SMALL", catalogUrl: "https://small.kz/ru/astana", demoFactors: [0.9, 1.05, 1.1] },
  { id: "anvar", name: "Анвар", catalogUrl: "https://anvar.kz/stock/product/super-tsena/", demoFactors: [1.05, 0.9, 0.95] },
  { id: "arbuz", name: "Arbuz", catalogUrl: "https://arbuz.kz/catalog/", demoFactors: [1.15, 1.1, 0.9] },
];

export const demoPriceOffers = products.flatMap((product, index) => {
  const { packageSize, priceKzt } = budgetPriceCatalog.packages[product.id];
  return priceStores.map(({ id, demoFactors }) => ({
    productId: product.id,
    storeId: id,
    city: demoPriceCity,
    unit: product.unit,
    packageSize,
    priceKzt: Math.round(priceKzt * demoFactors[index % demoFactors.length]),
    updatedOn: "",
    source: "Демонстрационные данные",
  }));
});
