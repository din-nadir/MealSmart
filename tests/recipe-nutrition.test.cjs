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
const { recipes, ingredientNutrition, calculateRecipeNutrition, analyzePlannedNutrition } = vm.runInContext(
  "({ recipes, ingredientNutrition, calculateRecipeNutrition, analyzePlannedNutrition })", context,
);

const nutrientKeys = ["kcal", "protein", "fat", "carbs"];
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
