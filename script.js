"use strict";

const products = [
  { id: "chicken", name: "Курица" },
  { id: "pork", name: "Свинина" },
  { id: "fish", name: "Рыба" },
  { id: "seafood", name: "Морепродукты" },
  { id: "eggs", name: "Яйца" },
  { id: "milk", name: "Молоко" },
  { id: "oats", name: "Овсяные хлопья" },
  { id: "rice", name: "Рис" },
  { id: "potatoes", name: "Картофель" },
  { id: "tomatoes", name: "Помидоры" },
  { id: "carrots", name: "Морковь" },
  { id: "beans", name: "Фасоль" },
];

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
  const selectedIds = new Set(Array.isArray(savedProducts) ? savedProducts : []);

  return products.map((product) => {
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
    container.append(label);
    return input;
  });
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
