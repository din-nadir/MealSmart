"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Load the same classic scripts as index.html without a browser or dependencies.
const context = vm.createContext({});
for (const file of ["recipes.js", "nutrition.js"]) {
  vm.runInContext(readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
}
const {
  recipes, ingredientNutrition, calculateRecipeNutrition, analyzePlannedNutrition,
  sumNutrition, averageCompleteNutrition, loggedProductBasis, scaleLoggedNutrition, manualLoggedNutrition, nutritionChartWidth,
} = vm.runInContext(
  "({ recipes, ingredientNutrition, calculateRecipeNutrition, analyzePlannedNutrition, sumNutrition, averageCompleteNutrition, loggedProductBasis, scaleLoggedNutrition, manualLoggedNutrition, nutritionChartWidth })", context,
);

const nutrientKeys = ["kcal", "protein", "fat", "carbs"];

test("overflow is isolated by nutrient and propagated from the day to the week", () => {
  const record = manualLoggedNutrition({ kcal: 1e308, protein: 5, fat: 0, carbs: null });
  const day = sumNutrition([record, record]);
  assert.equal(day.kcal.total, null);
  assert.equal(day.kcal.overflow, true);
  assert.equal(day.kcal.incomplete, true);
  assert.equal(day.protein.total, 10);
  assert.equal(day.fat.total, 0);
  assert.equal(day.carbs.total, null);
  assert.equal(sumNutrition([day, record]).kcal.overflow, true);
});

test("corrupt amounts are excluded and known zero remains distinguishable", () => {
  const calories = (kcal) => manualLoggedNutrition({ kcal });
  for (const amount of [NaN, Infinity, -Infinity, -1, undefined, "10", null]) {
    const result = sumNutrition([calories(amount), calories(0)]).kcal;
    assert.equal(result.total, 0);
    assert.equal(result.incomplete, true);
    assert.equal(result.overflow, false);
    assert.equal(averageCompleteNutrition([calories(amount)], "kcal").value, null);
  }
});

test("weekly averages remain finite when complete days overflow the weekly sum", () => {
  const first = manualLoggedNutrition({ kcal: 1e308 });
  const second = manualLoggedNutrition({ kcal: 1.6e308 });
  assert.equal(sumNutrition([first, second]).kcal.overflow, true);
  const average = averageCompleteNutrition([first, second], "kcal");
  assert.equal(average.dayCount, 2);
  assert.equal(average.value / 1e308, 1.3);
});

test("chart widths stay finite for zero, missing, invalid and huge values", () => {
  for (const value of [null, undefined, NaN, Infinity, -Infinity, -1, 0]) {
    assert.equal(nutritionChartWidth(value, 1e308), 0);
    assert.equal(nutritionChartWidth(10, value), 0);
  }
  assert.equal(nutritionChartWidth(5e307, 1e308), 50);
  assert.equal(nutritionChartWidth(1e308, 1e308), 100);
});
const recipeById = (id) => recipes.find((recipe) => recipe.id === id);
const almostEqual = (actual, expected) => {
  assert.equal(typeof actual, "number");
  assert.ok(Math.abs(actual - expected) < 1e-9, `Expected ${expected}, got ${actual}`);
};

function assertNutrition(results, totals, portions) {
  for (const [index, key] of nutrientKeys.entries()) {
    almostEqual(results[key].total, totals[index]);
    almostEqual(results[key].perServing, portions[index]);
  }
}

test("apple oatmeal uses 257.5 g of milk for 250 ml and keeps calculation precision", () => {
  const recipe = recipeById("apple-oatmeal");
  assertNutrition(
    calculateRecipeNutrition(recipe, 2),
    [619.275, 21.67725, 15.21225, 102.1045],
    [309.6375, 10.838625, 7.606125, 51.05225],
  );
});

test("changing oatmeal from two servings to four doubles the whole dish", () => {
  const recipe = recipeById("apple-oatmeal");
  const two = calculateRecipeNutrition(recipe, 2);
  const four = calculateRecipeNutrition(recipe, 4);
  for (const key of nutrientKeys) {
    almostEqual(four[key].total, two[key].total * 2);
    almostEqual(four[key].perServing, two[key].perServing);
  }
});

test("an omelet converts four eggs to 200 g and 8 ml of oil to 7.36 g", () => {
  assertNutrition(
    calculateRecipeNutrition(recipeById("tomato-cheese-omelet"), 2),
    [617.2604, 39.8217, 45.35586, 11.91404],
    [308.6302, 19.91085, 22.67793, 5.95702],
  );
});

test("yogurt with unspecified berries retains the known sum for each nutrient", () => {
  const result = calculateRecipeNutrition(recipeById("berry-yogurt"), 2);
  assertNutrition(result, [479.3, 18.293, 13.406, 75.238], [239.65, 9.1465, 6.703, 37.619]);
  for (const key of nutrientKeys) {
    assert.equal(result[key].incomplete, true);
  }
});

test("150 g of demonstration oats contributes 300 kcal and missing milk kcal stays missing", () => {
  const base = recipeById("apple-oatmeal");
  const recipe = {
    ...base,
    ingredients: base.ingredients.map((item) => item.productId === "oats" ? { ...item, quantity: 150 } : item),
  };
  const catalog = {
    ...ingredientNutrition,
    oats: {
      ...ingredientNutrition.oats,
      per100g: { ...ingredientNutrition.oats.per100g, kcal: 200 },
      source: { demonstration: true },
    },
    milk: {
      ...ingredientNutrition.milk,
      per100g: { ...ingredientNutrition.milk.per100g, kcal: null },
    },
  };
  const result = calculateRecipeNutrition(recipe, 2, catalog);
  almostEqual(result.kcal.total, 300 + 83.2);
  almostEqual(result.kcal.perServing, 191.6);
  assert.equal(result.kcal.incomplete, true);
  assert.equal(result.kcal.demonstration, true);
  almostEqual(result.protein.total, 28.25225);
  assert.equal(result.protein.incomplete, false);
});

test("known zero and entirely unavailable data stay distinct", () => {
  const salt = { baseServings: 1, ingredients: [{ productId: "salt", quantity: 1 }] };
  const berries = { baseServings: 1, ingredients: [{ productId: "berries", quantity: 1 }] };
  const known = calculateRecipeNutrition(salt, 1);
  const missing = calculateRecipeNutrition(berries, 1);
  for (const key of nutrientKeys) {
    assert.equal(known[key].total, 0);
    assert.equal(known[key].incomplete, false);
    assert.equal(missing[key].total, null);
    assert.equal(missing[key].perServing, null);
    assert.equal(missing[key].incomplete, true);
  }
});

test("every catalog recipe gets four numeric totals and preserves the one-portion values", () => {
  for (const recipe of recipes) {
    const base = calculateRecipeNutrition(recipe, recipe.baseServings);
    const single = calculateRecipeNutrition(recipe, 1);
    for (const key of nutrientKeys) {
      almostEqual(base[key].total, single[key].perServing * recipe.baseServings);
      almostEqual(single[key].total, base[key].perServing);
    }
  }
});

test("weekly planning counts one portion, excludes empty days and updates after replacement and removal", () => {
  const catalog = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const menu = Array(21).fill(null);
  menu[0] = "apple-oatmeal";
  menu[2] = "tomato-cheese-omelet";
  menu[3] = "apple-oatmeal";
  let plan = analyzePlannedNutrition(menu, catalog, 3);
  assert.equal(plan.days.length, 7);
  assert.equal(plan.days[0].mealCount, 2);
  assert.equal(plan.days[2].nutrition.kcal.total, null);
  almostEqual(plan.days[0].nutrition.kcal.total, 618.2677);
  almostEqual(plan.week.kcal.total, 927.9052);
  almostEqual(plan.averages.kcal.value, 463.9526);
  assert.equal(plan.averages.kcal.dayCount, 2);

  menu[3] = "tomato-cheese-omelet";
  plan = analyzePlannedNutrition(menu, catalog, 3);
  almostEqual(plan.week.kcal.total, 926.8979);
  menu[3] = null;
  plan = analyzePlannedNutrition(menu, catalog, 3);
  assert.equal(plan.plannedDayCount, 1);
  almostEqual(plan.week.kcal.total, 618.2677);
  almostEqual(plan.averages.kcal.value, 618.2677);
});

test("weekly sums retain partial contributions but exclude incomplete days from each affected average", () => {
  const catalog = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const menu = ["apple-oatmeal", null, null, "berry-yogurt", null, null, null, null, null];
  const plan = analyzePlannedNutrition(menu, catalog, 3);
  almostEqual(plan.week.kcal.total, 549.2875);
  assert.equal(plan.week.kcal.incomplete, true);
  assert.equal(plan.days[1].nutrition.kcal.incomplete, true);
  assert.equal(plan.days[2].nutrition.kcal.incomplete, false);
  almostEqual(plan.averages.kcal.value, 309.6375);
  assert.equal(plan.averages.kcal.dayCount, 1);
});

test("an empty plan has no totals or averages", () => {
  const plan = analyzePlannedNutrition(Array(21).fill(null), new Map(), 3);
  assert.equal(plan.plannedDayCount, 0);
  for (const key of nutrientKeys) {
    assert.equal(plan.week[key].total, null);
    assert.equal(plan.averages[key].value, null);
    assert.equal(plan.averages[key].dayCount, 0);
  }
});

test("diary saves 1.5 portions and a manual snack with their own nutrition basis", () => {
  const serving = manualLoggedNutrition({ kcal: 400, protein: 20, fat: 12, carbs: 53 });
  const dish = scaleLoggedNutrition(serving, 1.5);
  const snack = manualLoggedNutrition({ kcal: 150, protein: 5, fat: 6, carbs: 19 });
  const day = sumNutrition([dish, snack]);
  for (const [index, expected] of [750, 35, 24, 98.5].entries()) {
    almostEqual(day[nutrientKeys[index]].total, expected);
  }
  assert.equal(serving.protein.total, 20);

  const missingProtein = manualLoggedNutrition({ kcal: 150, protein: null, fat: 6, carbs: 19 });
  const partial = sumNutrition([dish, missingProtein]);
  almostEqual(partial.kcal.total, 750);
  assert.equal(partial.kcal.incomplete, false);
  almostEqual(partial.protein.total, 30);
  assert.equal(partial.protein.incomplete, true);
});

test("diary product entries use their catalog units and preserve missing values", () => {
  almostEqual(scaleLoggedNutrition(loggedProductBasis("milk"), 250).kcal.total, 157.075);
  almostEqual(scaleLoggedNutrition(loggedProductBasis("eggs"), 2).kcal.total, 143);
  assert.equal(scaleLoggedNutrition(loggedProductBasis("berries"), 50).kcal.total, null);
  assert.equal(scaleLoggedNutrition(loggedProductBasis("water"), 100).kcal.total, 0);
});

test("weekly diary average uses complete recorded days and distinguishes missing from zero", () => {
  const calories = (kcal) => sumNutrition([manualLoggedNutrition({ kcal, protein: null, fat: null, carbs: null })]);
  const monday = calories(750);
  const wednesday = calories(1250);
  const empty = sumNutrition([]);
  const days = [monday, empty, wednesday, empty, empty, empty, empty];
  almostEqual(sumNutrition(days).kcal.total, 2000);
  const average = averageCompleteNutrition(days, "kcal");
  almostEqual(average.value, 1000);
  assert.equal(average.dayCount, 2);
  assert.equal(averageCompleteNutrition([empty, calories(0)], "kcal").dayCount, 1);
});
