"use strict";

const preferencesKey = "mealsmart.preferences";
const weekSettingsKey = "mealsmart.weekSettings";
const weekMenuKey = "mealsmart.weekMenu";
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
    return true;
  } catch {
    showStorageError();
    return false;
  }
}

const preferenceProductTemplate = document.querySelector("#preference-product-template");

function renderProductChoices(container, savedProducts) {
  const initialProductCount = 12;
  const [initialList, additionalList] = container.querySelectorAll(".product-list");
  const selectedIds = new Set(Array.isArray(savedProducts) ? savedProducts : []);

  const choices = products.map((product, index) => {
    const label = preferenceProductTemplate.content.firstElementChild.cloneNode(true);
    const input = label.querySelector("input");
    const text = label.querySelector("span");
    input.value = product.id;
    input.checked = selectedIds.has(product.id);
    text.textContent = product.name;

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
  renderWeekMenu();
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
  renderWeekMenu();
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
      renderWeekMenu();
    }
  });
}

const productsById = new Map(products.map((product) => [product.id, product]));
const servingLabels = { one: "порция", few: "порции", many: "порций", other: "порции" };
const servingPlural = new Intl.PluralRules("ru");
const quantityFormat = new Intl.NumberFormat("ru");
const weekDayTemplate = document.querySelector("#week-day-template");
const weekMealTemplate = document.querySelector("#week-meal-template");
const weekEmptyTemplate = document.querySelector("#week-empty-template");
const mealEditTemplate = document.querySelector("#meal-edit-template");
const recipeTemplate = document.querySelector("#recipe-template");
const recipeNutritionTemplate = document.querySelector("#recipe-nutrition-template");
const nutritionFormat = new Intl.NumberFormat("ru", { maximumFractionDigits: 1 });
const nutritionPercentFormat = new Intl.NumberFormat("ru", { style: "percent", maximumFractionDigits: 1 });
const recipeLists = new Map(
  Array.from(document.querySelectorAll(".recipe-list[data-meal]"), (list) => [list.dataset.meal, list]),
);

function formatServings(people) {
  return `${quantityFormat.format(people)} ${servingLabels[servingPlural.select(people)]}`;
}

function describeNutritionMetric({ total, incomplete, demonstration, overflow } = {}, unit) {
  if (overflow) {
    return "Сумма превышает предел расчёта";
  }
  if (!validNutritionValue(total)) {
    return "Нет данных";
  }
  const notes = [];
  if (incomplete) {
    notes.push("неполные данные");
  }
  if (demonstration) {
    notes.push("демонстрационные значения");
  }
  return [`${nutritionFormat.format(total)} ${unit}`, ...notes].join(" · ");
}

function renderNutritionProgress(progress, label, amount, goal, context) {
  const ratio = amount / goal;
  const percentage = Number.isFinite(ratio * 100) ? nutritionPercentFormat.format(ratio) : "больше 100 %";
  progress.value = Math.min(ratio, 1) * 100;
  progress.setAttribute("aria-label", `${label}: ${percentage} дневной цели, ${context}`);
  progress.hidden = false;
  return percentage;
}

function createRecipeNutrition(recipe, people) {
  const metrics = calculateRecipeNutrition(recipe, people);
  const card = recipeNutritionTemplate.content.cloneNode(true);
  const metricTemplate = card.querySelector(".nutrition-metric");
  const portion = card.querySelector(".nutrition-portion");
  const dish = card.querySelector(".nutrition-total");
  card.querySelector(".nutrition-servings").textContent = formatServings(people);
  const incomplete = [];
  let demonstration = false;

  for (const [key, { label, unit }] of Object.entries(nutritionMetrics)) {
    const { perServing, total, incomplete: isIncomplete, demonstration: isDemo } = metrics[key];
    for (const [list, value] of [[portion, perServing], [dish, total]]) {
      const item = metricTemplate.content.cloneNode(true);
      item.querySelector("dt").textContent = label;
      item.querySelector("dd").textContent = value === null ? "Нет данных" : `${nutritionFormat.format(value)} ${unit}`;
      list.append(item);
    }
    if (isIncomplete && total !== null) {
      incomplete.push(label.toLowerCase());
    }
    demonstration ||= isDemo;
  }

  const note = card.querySelector(".nutrition-warning");
  if (incomplete.length) {
    note.textContent = `Неполные данные: ${incomplete.join(", ")}.`;
    note.hidden = false;
  }
  card.querySelector(".nutrition-demo").hidden = !demonstration;
  return card;
}

function createRecipeCard(recipe, people) {
  const card = recipeTemplate.content.cloneNode(true);
  const metadata = [`${recipe.minutes} мин`, formatServings(people)];
  if (recipe.tags.includes("healthy")) {
    metadata.push("ПП");
  }

  card.querySelector(".recipe-name").textContent = recipe.name;
  card.querySelector(".recipe-meta").textContent = metadata.join(" · ");
  card.querySelector(".recipe-meals").textContent = recipe.mealTypes.map((meal) => mealLabels[meal]).join(" · ");
  card.querySelector(".recipe-nutrition").append(createRecipeNutrition(recipe, people));

  const ingredients = card.querySelector(".recipe-ingredients");
  for (const { productId, quantity } of recipe.ingredients) {
    const product = productsById.get(productId);
    const item = document.createElement("li");
    const amount = document.createElement("span");
    const scaled = ingredientQuantity(quantity, recipe, people);
    amount.textContent = `${quantityFormat.format(scaled)}\u00a0${product.unit}`;
    item.append(product.name, amount);
    ingredients.append(item);
  }

  const instructions = card.querySelector(".recipe-steps");
  for (const step of recipe.steps) {
    const item = document.createElement("li");
    item.textContent = step;
    instructions.append(item);
  }

  return card;
}

document.querySelector("#recipe-count").textContent = `${recipes.length} рецептов`;
for (const recipe of recipes) {
  recipeLists.get(recipe.mealTypes[0]).append(createRecipeCard(recipe, recipe.baseServings));
}

const weekGrid = document.querySelector("#week-grid");
const weekFilled = document.querySelector("#week-filled");
const weekCost = document.querySelector("#week-cost");
const weekPriceNote = document.querySelector("#week-price-note");
const weekBudget = document.querySelector("#week-budget");
const mealEditor = document.querySelector("#meal-editor");
const mealEditorForm = document.querySelector("#meal-editor-form");
const mealEditorHeading = document.querySelector("#meal-editor-heading");
const mealEditorContext = document.querySelector("#meal-editor-context");
const mealEditorRecipe = document.querySelector("#meal-editor-recipe");
const mealEditorNutrition = document.querySelector("#meal-editor-nutrition");
const mealEditorNote = document.querySelector("#meal-editor-note");
const mealEditorSubmit = document.querySelector("#meal-editor-submit");
const mealEditorCancel = document.querySelector("#meal-editor-cancel");
const mealEditorRemove = document.querySelector("#meal-editor-remove");
const storedMenu = readSettings(weekMenuKey);
let editingSlot = null;
let hasWeekMenu = Array.isArray(storedMenu);
let weekMenu = weekMealTypes.map((type, index) => {
  const id = storedMenu[index];
  return recipesById.get(id)?.mealTypes.includes(type) ? id : null;
});

function formatTenge(amount) {
  return `${quantityFormat.format(amount)}\u00a0₸`;
}

function getCurrentMealOptions() {
  return getMealOptions(selectedProductIds(exclusions), weekSettings);
}

function mealRestrictionMessage({ matching, eligible }) {
  if (matching.length === 0) {
    return "Нет блюд с учётом исключений и режима питания.";
  }
  if (eligible.length === 0) {
    return "Ни одно подходящее блюдо не укладывается в лимит времени.";
  }
  return "";
}

function describeEmptyMeal(options, quantities, estimate) {
  const restriction = mealRestrictionMessage(options);
  if (restriction) {
    return restriction;
  }
  if (hasWeekMenu && weekSettings.budget !== null) {
    const increases = options.eligible.map((recipe) => recipeCostIncrease(quantities, recipe, weekSettings.people));
    const known = increases.filter((increase) => increase !== null);
    if (known.length === 0) {
      return "Для подходящих блюд нет полной оценки стоимости.";
    }
    if (estimate.total !== null && known.every((increase) => estimate.total + increase > weekSettings.budget)) {
      return "Добавление блюда превысит недельный бюджет.";
    }
  }
  return "Блюдо пока не выбрано.";
}

function renderWeekOverview(estimate) {
  const filled = weekMenu.filter(Boolean).length;
  weekFilled.textContent = `${filled} из ${weekMealTypes.length}`;
  weekCost.textContent = "—";
  weekPriceNote.hidden = filled === 0;
  weekPriceNote.textContent = budgetPriceCatalog.label;

  if (filled) {
    if (estimate.total === null) {
      weekCost.textContent = "Нет полной оценки";
      const names = estimate.missingIds.map((id) => productsById.get(id).name);
      weekPriceNote.textContent = `Нет цены для следующих продуктов: ${names.join(", ")}.`;
    } else {
      weekCost.textContent = formatTenge(estimate.total);
    }
  }

  const { budget } = weekSettings;
  weekBudget.hidden = budget === null;
  weekBudget.classList.remove("field-error");
  if (budget !== null) {
    weekBudget.textContent = `Лимит недели ${formatTenge(budget)}`;
    if (estimate.total !== null && estimate.total > budget) {
      weekBudget.textContent = `Бюджет превышен на ${formatTenge(estimate.total - budget)}`;
      weekBudget.classList.add("field-error");
    }
  }
}

function renderWeekMenu() {
  const options = getCurrentMealOptions();
  const quantities = weekQuantities(weekMenu, weekSettings.people);
  const estimate = estimateWeek(quantities);
  renderWeekOverview(estimate);

  const openSlots = new Set(Array.from(
    weekGrid.querySelectorAll(".recipe[open]"),
    (card) => card.closest(".week-meal").dataset.slot,
  ));
  const days = document.createDocumentFragment();
  for (const [dayIndex, day] of weekDays.entries()) {
    const section = weekDayTemplate.content.firstElementChild.cloneNode(true);
    section.firstElementChild.textContent = day;

    for (const [mealIndex, type] of mealTypes.entries()) {
      const slotIndex = dayIndex * mealTypes.length + mealIndex;
      const recipe = recipesById.get(weekMenu[slotIndex]);
      const slot = weekMealTemplate.content.firstElementChild.cloneNode(true);
      slot.dataset.slot = String(slotIndex);
      slot.firstElementChild.textContent = mealLabels[type];

      if (recipe) {
        const card = createRecipeCard(recipe, weekSettings.people);
        card.firstElementChild.open = openSlots.has(slot.dataset.slot);
        slot.append(card);
      } else {
        const placeholder = weekEmptyTemplate.content.firstElementChild.cloneNode(true);
        placeholder.textContent = describeEmptyMeal(options[type], quantities, estimate);
        slot.append(placeholder);
      }

      const editButton = mealEditTemplate.content.firstElementChild.cloneNode(true);
      editButton.textContent = recipe ? "Заменить" : "Выбрать блюдо";
      editButton.setAttribute("aria-label", `${editButton.textContent} · ${day}, ${mealLabels[type]}`);
      editButton.addEventListener("click", () => openMealEditor(slotIndex));
      slot.append(editButton);

      section.append(slot);
    }
    days.append(section);
  }
  weekGrid.replaceChildren(days);
  document.dispatchEvent(new Event("mealsmart:menu-updated"));
}

function focusInvalidWeekField() {
  const field = Object.values(numberFields).find((input) => !input.validity.valid);
  if (field?.closest("[hidden]")) {
    location.hash = field.id;
  } else {
    field?.focus();
  }
  return Boolean(field);
}

function saveWeekMenu(entries) {
  weekMenu = entries;
  hasWeekMenu = true;
  writeSettings(weekMenuKey, weekMenu);
  renderWeekMenu();
}

function renderMealEditorNutrition() {
  const recipe = recipesById.get(mealEditorRecipe.value);
  mealEditorNutrition.replaceChildren(...(recipe ? [createRecipeNutrition(recipe, weekSettings.people)] : []));
}

function openMealEditor(slotIndex) {
  if (focusInvalidWeekField()) {
    return;
  }

  editingSlot = slotIndex;
  const type = weekMealTypes[slotIndex];
  const day = weekDays[Math.floor(slotIndex / mealTypes.length)];
  const currentId = weekMenu[slotIndex];
  const options = getCurrentMealOptions()[type];

  mealEditorHeading.textContent = currentId ? "Заменить блюдо" : "Выбрать блюдо";
  mealEditorRemove.hidden = !currentId;
  mealEditorContext.textContent = `${day} · ${mealLabels[type]}`;
  mealEditorRecipe.replaceChildren(new Option("Выберите блюдо", ""));
  for (const recipe of options.eligible) {
    mealEditorRecipe.add(new Option(`${recipe.name} · ${recipe.minutes} мин`, recipe.id));
  }
  if (options.eligible.some((recipe) => recipe.id === currentId)) {
    mealEditorRecipe.value = currentId;
  }

  const noChoices = options.eligible.length === 0;
  mealEditorRecipe.disabled = noChoices;
  mealEditorSubmit.disabled = noChoices;
  mealEditorNote.hidden = !noChoices;
  mealEditorNote.textContent = mealRestrictionMessage(options);
  renderMealEditorNutrition();
  mealEditor.showModal();
  (noChoices ? mealEditorCancel : mealEditorRecipe).focus();
}

mealEditorCancel.addEventListener("click", () => mealEditor.close());
mealEditorRecipe.addEventListener("change", renderMealEditorNutrition);

function updateMealSlot(recipeId) {
  const entries = [...weekMenu];
  entries[editingSlot] = recipeId;
  mealEditor.close();
  saveWeekMenu(entries);
  weekGrid.querySelector(`[data-slot="${editingSlot}"] .meal-edit`).focus({ preventScroll: true });
}

mealEditorRemove.addEventListener("click", () => {
  if (mealEditor.open && weekMenu[editingSlot]) {
    updateMealSlot(null);
  }
});

mealEditorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!mealEditor.open) {
    return;
  }

  const type = weekMealTypes[editingSlot];
  const selectedId = mealEditorRecipe.value;
  const allowed = getCurrentMealOptions()[type].eligible.some((recipe) => recipe.id === selectedId);
  if (!allowed) {
    return;
  }

  updateMealSlot(selectedId);
});

document.querySelector("#generate-menu").addEventListener("click", () => {
  if (focusInvalidWeekField()) {
    return;
  }
  const entries = generateWeekMenu(getCurrentMealOptions(), selectedProductIds(favorites), weekSettings);
  saveWeekMenu(entries);
});

renderWeekMenu();
