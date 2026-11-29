"use strict";

const preferencesKey = "mealsmart.preferences";
const weekSettingsKey = "mealsmart.weekSettings";
const saveNote = document.querySelector("#save-note");
const storageError = document.querySelector("#storage-error");

function showStorageError() {
  saveNote.hidden = true;
  storageError.hidden = false;
}

function readSettings(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      showStorageError();
    }
    return {};
  }
}

function writeSettings(key, settings) {
  try {
    localStorage.setItem(key, JSON.stringify(settings));
  } catch {
    showStorageError();
  }
}

function renderProductChoices(container, savedProducts) {
  const initialProductCount = 12;
  const [initialList, additionalList] = container.querySelectorAll(".product-list");
  const selectedIds = new Set(Array.isArray(savedProducts) ? savedProducts : []);

  const choices = products.map((product, index) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    const text = document.createElement("span");

    label.className = "product-choice";
    input.type = "checkbox";
    input.autocomplete = "off";
    input.value = product.id;
    input.checked = selectedIds.has(product.id);
    text.textContent = product.name;

    label.append(input, text);
    const productList = index < initialProductCount ? initialList : additionalList;
    productList.append(label);
    return input;
  });

  container.querySelector("details").open = additionalList.querySelector(":checked") !== null;
  return choices;
}

function selectedProductIds(choices) {
  return choices.filter((input) => input.checked).map((input) => input.value);
}

function showExcludedFavorites(excludedIds) {
  for (const input of favorites) {
    input.parentElement.classList.toggle("product-choice--excluded", excludedIds.includes(input.value));
  }
}

const savedPreferences = readSettings(preferencesKey);
const favorites = renderProductChoices(document.querySelector("#favorites"), savedPreferences.favorites);
const exclusions = renderProductChoices(document.querySelector("#exclusions"), savedPreferences.exclusions);

showExcludedFavorites(selectedProductIds(exclusions));

document.querySelector("#preferences").addEventListener("change", () => {
  const excludedIds = selectedProductIds(exclusions);
  showExcludedFavorites(excludedIds);
  writeSettings(preferencesKey, {
    favorites: selectedProductIds(favorites),
    exclusions: excludedIds,
  });
});

const mode = document.querySelector("#mode");
const savedWeekSettings = readSettings(weekSettingsKey);

if (Array.from(mode.options).some((option) => option.value === savedWeekSettings.mode)) {
  mode.value = savedWeekSettings.mode;
}

const weekSettings = { mode: mode.value };
const numberFields = {
  people: document.querySelector("#people"),
  budget: document.querySelector("#budget"),
  maxTime: document.querySelector("#max-time"),
};

mode.addEventListener("change", () => {
  weekSettings.mode = mode.value;
  writeSettings(weekSettingsKey, weekSettings);
});

for (const [name, input] of Object.entries(numberFields)) {
  if (Number.isFinite(savedWeekSettings[name])) {
    input.value = savedWeekSettings[name];
    if (!input.validity.valid) {
      input.value = input.defaultValue;
    }
  }

  weekSettings[name] = input.value === "" ? null : input.valueAsNumber;

  const error = document.getElementById(`${input.id}-error`);
  input.addEventListener("input", () => {
    const isValid = input.validity.valid;
    error.hidden = isValid;
    input.setAttribute("aria-invalid", String(!isValid));

    if (isValid) {
      weekSettings[name] = input.value === "" ? null : input.valueAsNumber;
      writeSettings(weekSettingsKey, weekSettings);
    }
  });
}

const productsById = new Map(products.map((product) => [product.id, product]));
const mealLabels = { breakfast: "Завтрак", lunch: "Обед", dinner: "Ужин" };
const servingLabels = { one: "порция", few: "порции", many: "порций", other: "порции" };
const servingPlural = new Intl.PluralRules("ru");
const quantityFormat = new Intl.NumberFormat("ru");
const recipeTemplate = document.querySelector("#recipe-template");
const recipeLists = new Map(
  Array.from(document.querySelectorAll(".recipe-list"), (list) => [list.dataset.meal, list]),
);

document.querySelector("#recipe-count").textContent = `${recipes.length} рецептов`;

for (const recipe of recipes) {
  const card = recipeTemplate.content.cloneNode(true);
  const servings = `${recipe.baseServings} ${servingLabels[servingPlural.select(recipe.baseServings)]}`;
  const metadata = [`${recipe.minutes} мин`, servings];
  if (recipe.tags.includes("healthy")) {
    metadata.push("ПП");
  }

  card.querySelector(".recipe-name").textContent = recipe.name;
  card.querySelector(".recipe-meta").textContent = metadata.join(" · ");
  card.querySelector(".recipe-meals").textContent = recipe.mealTypes.map((meal) => mealLabels[meal]).join(" · ");

  const ingredients = card.querySelector(".recipe-ingredients");
  for (const { productId, quantity } of recipe.ingredients) {
    const product = productsById.get(productId);
    const item = document.createElement("li");
    const amount = document.createElement("span");
    amount.textContent = `${quantityFormat.format(quantity)}\u00a0${product.unit}`;
    item.append(product.name, amount);
    ingredients.append(item);
  }

  const instructions = card.querySelector(".recipe-steps");
  for (const step of recipe.steps) {
    const item = document.createElement("li");
    item.textContent = step;
    instructions.append(item);
  }

  recipeLists.get(recipe.mealTypes[0]).append(card);
}
