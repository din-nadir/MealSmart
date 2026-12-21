"use strict";

// Значения per100g относятся к 100 г съедобной части. basis задаёт массу
// справочной порции в единице каталога. null означает отсутствие данных.
const nutritionGramBasis = { quantity: 100, unit: "г", gramsPerUnit: 1 };
const nutritionDensitySource = "https://www.fao.org/4/ap815e/ap815e.pdf#page=13";
const nutritionOilDensitySource = "https://www.fao.org/fao-who-codexalimentarius/sh-proxy/en/?lnk=1&url=https%3A%2F%2Fworkspace.fao.org%2Fsites%2Fcodex%2FStandards%2FCXS+210-1999%2FCXS_210e.pdf#page=15";

function usdaNutrition(fdcId, variant, per100g, basis = nutritionGramBasis) {
  return {
    variant,
    per100g,
    basis,
    source: {
      name: "USDA FoodData Central, SR Legacy (2018)",
      fdcId,
      url: `https://fdc.nal.usda.gov/food-details/${fdcId}/nutrients`,
    },
  };
}

const ingredientNutrition = {
  chicken: usdaNutrition(171077, "Сырое филе куриной грудки без кожи и костей",
    { kcal: 120, protein: 22.5, fat: 2.62, carbs: 0 }),
  turkey: usdaNutrition(174515, "Сырое филе грудки индейки",
    { kcal: 114, protein: 23.34, fat: 2.33, carbs: 0 }),
  fish: usdaNutrition(171955, "Сырая атлантическая треска как справочный вариант белого филе",
    { kcal: 82, protein: 17.81, fat: 0.67, carbs: 0 }),
  seafood: {
    variant: "Смесь морепродуктов до приготовления",
    per100g: { kcal: null, protein: null, fat: null, carbs: null },
    basis: nutritionGramBasis,
    source: null,
    missingReason: "Состав смеси и доли компонентов не указаны.",
  },
  eggs: usdaNutrition(171287, "Сырое цельное куриное яйцо, размер Large",
    { kcal: 143, protein: 12.56, fat: 9.51, carbs: 0.72 },
    {
      quantity: 1, unit: "шт.", gramsPerUnit: 50,
      conversionNote: "50 г без скорлупы за яйцо размера Large из той же записи USDA.",
    }),
  milk: usdaNutrition(172217, "Цельное коровье молоко, 3,25 % жирности, без добавленных витаминов A и D",
    { kcal: 61, protein: 3.15, fat: 3.27, carbs: 4.78 },
    {
      quantity: 100, unit: "мл", gramsPerUnit: 1.03,
      conversionSource: nutritionDensitySource,
      conversionNote: "FAO/INFOODS, справочное значение для жидкого коровьего молока.",
    }),
  oats: usdaNutrition(173904, "Сухие овсяные хлопья без обогащения",
    { kcal: 379, protein: 13.15, fat: 6.52, carbs: 67.7 }),
  rice: usdaNutrition(169756, "Сухой белый длиннозёрный рис без обогащения",
    { kcal: 365, protein: 7.13, fat: 0.66, carbs: 79.95 }),
  potatoes: usdaNutrition(170026, "Сырой картофель с кожурой",
    { kcal: 77, protein: 2.05, fat: 0.09, carbs: 17.49 }),
  tomatoes: usdaNutrition(170457, "Сырые спелые красные помидоры",
    { kcal: 18, protein: 0.88, fat: 0.2, carbs: 3.89 }),
  carrots: usdaNutrition(170393, "Сырая морковь",
    { kcal: 41, protein: 0.93, fat: 0.24, carbs: 9.58 }),
  beans: usdaNutrition(174285, "Консервированная красная фасоль после слива жидкости",
    { kcal: 124, protein: 7.98, fat: 1.05, carbs: 21.49 }),
  buckwheat: usdaNutrition(170685, "Сухая обжаренная гречневая крупа",
    { kcal: 346, protein: 11.73, fat: 2.71, carbs: 74.95 }),
  pasta: usdaNutrition(168927, "Сухие макароны без обогащения",
    { kcal: 371, protein: 13.04, fat: 1.51, carbs: 74.67 }),
  lentils: usdaNutrition(174284, "Сухая красная или розовая чечевица до варки",
    { kcal: 358, protein: 23.91, fat: 2.17, carbs: 63.1 }),
  chickpeas: usdaNutrition(173800, "Консервированный нут после слива жидкости",
    { kcal: 139, protein: 7.05, fat: 2.77, carbs: 22.53 }),
  bread: usdaNutrition(174924, "Готовый белый хлеб до подсушивания",
    { kcal: 266, protein: 8.85, fat: 3.33, carbs: 49.42 }),
  "cottage-cheese": {
    variant: "Готовый творог «Восток-Молоко», 5 % жирности",
    per100g: { kcal: 120, protein: 17, fat: 5, carbs: 1.8 },
    basis: nutritionGramBasis,
    source: {
      name: "Восток-Молоко, пищевая ценность продукта",
      url: "https://vostok-moloko.kz/produkcziya/tvorog/tvorog-5-250-gr.html",
    },
  },
  yogurt: usdaNutrition(171284, "Натуральный йогурт из цельного молока",
    { kcal: 61, protein: 3.47, fat: 3.25, carbs: 4.66 }),
  cheese: usdaNutrition(173414, "Готовый чеддер как справочный вариант твёрдого сыра",
    { kcal: 403, protein: 22.87, fat: 33.31, carbs: 3.37 }),
  apple: usdaNutrition(171688, "Сырое яблоко с кожурой",
    { kcal: 52, protein: 0.26, fat: 0.17, carbs: 13.81 }),
  banana: usdaNutrition(173944, "Сырой банан без кожуры",
    { kcal: 89, protein: 1.09, fat: 0.33, carbs: 22.84 }),
  berries: {
    variant: "Свежие ягоды без уточнения вида",
    per100g: { kcal: null, protein: null, fat: null, carbs: null },
    basis: nutritionGramBasis,
    source: null,
    missingReason: "Вид ягод или состав смеси не указан.",
  },
  cucumber: usdaNutrition(168409, "Сырой огурец с кожурой",
    { kcal: 15, protein: 0.65, fat: 0.11, carbs: 3.63 }),
  onion: usdaNutrition(170000, "Сырой репчатый лук",
    { kcal: 40, protein: 1.1, fat: 0.1, carbs: 9.34 }),
  garlic: usdaNutrition(169230, "Сырой чеснок",
    { kcal: 149, protein: 6.36, fat: 0.5, carbs: 33.06 }),
  cabbage: usdaNutrition(169975, "Сырая кочанная капуста",
    { kcal: 25, protein: 1.28, fat: 0.1, carbs: 5.8 }),
  zucchini: usdaNutrition(169291, "Сырой цукини с кожурой",
    { kcal: 17, protein: 1.21, fat: 0.32, carbs: 3.11 }),
  mushrooms: usdaNutrition(169251, "Сырые белые шампиньоны",
    { kcal: 22, protein: 3.09, fat: 0.34, carbs: 3.26 }),
  "bell-pepper": usdaNutrition(170108, "Сырой красный сладкий перец",
    { kcal: 26, protein: 0.99, fat: 0.3, carbs: 6.03 }),
  lemon: usdaNutrition(167747, "Свежевыжатый лимонный сок, используемый в рецептах",
    { kcal: 22, protein: 0.35, fat: 0.24, carbs: 6.9 }),
  broccoli: usdaNutrition(170379, "Сырая брокколи",
    { kcal: 34, protein: 2.82, fat: 0.37, carbs: 6.64 }),
  oil: usdaNutrition(171025, "Обычное подсолнечное масло, около 65 % линолевой кислоты",
    { kcal: 884, protein: 0, fat: 100, carbs: 0 },
    {
      quantity: 100, unit: "мл", gramsPerUnit: 0.92,
      conversionSource: nutritionOilDensitySource,
      conversionNote: "Приближение по относительной плотности 0,916–0,923 при 20 °C (Codex CXS 210-1999).",
    }),
  salt: usdaNutrition(173468, "Поваренная соль",
    { kcal: 0, protein: 0, fat: 0, carbs: 0 }),
  water: usdaNutrition(173647, "Обычная питьевая вода",
    { kcal: 0, protein: 0, fat: 0, carbs: 0 },
    {
      quantity: 100, unit: "мл", gramsPerUnit: 1,
      conversionSource: "https://www.usgs.gov/water-science-school/properties-water",
      conversionNote: "Справочное приближение USGS для плотности воды.",
    }),
};

export const nutritionMetrics = {
  kcal: { label: "Калории", unit: "ккал" },
  protein: { label: "Белки", unit: "г" },
  fat: { label: "Жиры", unit: "г" },
  carbs: { label: "Углеводы", unit: "г" },
};

// Источник демонстрационного значения помечается source.demonstration = true.
export function calculateRecipeNutrition(recipe, servings, catalog = ingredientNutrition) {
  const metrics = {};
  for (const metric of Object.keys(nutritionMetrics)) {
    let sum = null;
    let incomplete = false;
    let demonstration = false;
    for (const { productId, quantity } of recipe.ingredients) {
      if (quantity === 0) {
        continue;
      }
      const entry = catalog[productId];
      const value = entry?.per100g?.[metric];
      const gramsPerUnit = entry?.basis?.gramsPerUnit;
      if (!Number.isFinite(value) || !Number.isFinite(gramsPerUnit)) {
        incomplete = true;
        continue;
      }
      sum = (sum ?? 0) + value * quantity * gramsPerUnit / 100;
      demonstration ||= entry.source?.demonstration === true;
    }
    const perServing = sum === null ? null : sum / recipe.baseServings;
    metrics[metric] = {
      perServing,
      total: perServing === null ? null : perServing * servings,
      incomplete,
      demonstration,
    };
  }
  return metrics;
}

export function validNutritionValue(value) {
  return Number.isFinite(value) && value >= 0;
}

export function nutritionChartWidth(value, maximum) {
  if (!validNutritionValue(value) || !validNutritionValue(maximum) || maximum === 0) {
    return 0;
  }
  return Math.min(value / maximum, 1) * 100;
}

export function sumNutrition(meals) {
  return Object.fromEntries(Object.keys(nutritionMetrics).map((key) => {
    const metrics = meals.map((meal) => meal?.[key]);
    const known = metrics.filter((metric) => validNutritionValue(metric?.total));
    const sum = known.reduce((total, metric) => total + metric.total, 0);
    const overflow = !Number.isFinite(sum) || metrics.some((metric) => metric?.overflow);
    return [key, {
      total: known.length && !overflow ? sum : null,
      incomplete: overflow || known.length < metrics.length || metrics.some((metric) => metric?.incomplete),
      demonstration: known.some((metric) => metric.demonstration),
      overflow,
    }];
  }));
}

export function averageCompleteNutrition(days, key) {
  const complete = days.map((day) => day?.[key]).filter((metric) =>
    validNutritionValue(metric?.total) && !metric.incomplete && !metric.overflow);
  const sum = complete.reduce((total, metric) => total + metric.total, 0);
  // A mean can fit within the numeric range even when the sum does not.
  const mean = !complete.length ? null : Number.isFinite(sum) ? sum / complete.length : complete.reduce(
    (average, { total }, index) => average + (total - average) / (index + 1), 0,
  );
  return {
    value: mean,
    dayCount: complete.length,
    demonstration: complete.some((metric) => metric.demonstration),
  };
}

export function analyzePlannedNutrition(entries, recipesById, mealsPerDay) {
  const days = [];
  for (let start = 0; start < entries.length; start += mealsPerDay) {
    const meals = entries.slice(start, start + mealsPerDay).map((id) => {
      const recipe = recipesById.get(id);
      return recipe ? { recipe, nutrition: calculateRecipeNutrition(recipe, 1) } : null;
    });
    const plannedMeals = meals.filter(Boolean);
    days.push({
      meals,
      mealCount: plannedMeals.length,
      nutrition: sumNutrition(plannedMeals.map((meal) => meal.nutrition)),
    });
  }

  const plannedDays = days.filter((day) => day.mealCount > 0);
  const dailyTotals = plannedDays.map((day) => day.nutrition);
  const week = sumNutrition(dailyTotals);
  const averages = Object.fromEntries(Object.keys(nutritionMetrics).map((key) =>
    [key, averageCompleteNutrition(dailyTotals, key)]));
  return { days, week, averages, plannedDayCount: plannedDays.length };
}

export function loggedProductBasis(productId) {
  const entry = ingredientNutrition[productId];
  return Object.fromEntries(Object.keys(nutritionMetrics).map((key) => {
    const value = entry.per100g[key];
    return [key, {
      total: value === null ? null : value * entry.basis.gramsPerUnit / 100,
      incomplete: value === null,
      demonstration: value !== null && entry.source?.demonstration === true,
    }];
  }));
}

export function scaleLoggedNutrition(basis, quantity) {
  return Object.fromEntries(Object.entries(basis).map(([key, metric]) => [
    key, { ...metric, total: metric.total === null ? null : metric.total * quantity },
  ]));
}

export function manualLoggedNutrition(values) {
  return Object.fromEntries(Object.keys(nutritionMetrics).map((key) => [
    key, { total: values[key], incomplete: values[key] === null, demonstration: false },
  ]));
}
