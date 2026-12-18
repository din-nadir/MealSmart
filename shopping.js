"use strict";

function setFieldError(input, error, message) {
  error.textContent = message;
  error.hidden = !message;
  if (message) {
    input.setAttribute("aria-invalid", "true");
  } else {
    input.removeAttribute("aria-invalid");
  }
  return !message;
}

function quantityInputError(input, raw, unit, allowZero = false, maximum = Infinity) {
  if (raw.includes(",")) {
    return "Используйте точку вместо запятой.";
  }
  const quantity = Number(raw);
  if (input.validity.badInput || /[^0-9.eE+\-]/.test(raw) || Number.isNaN(quantity) || !Number.isFinite(quantity)) {
    return "Введите числовое количество.";
  } else if (!raw) {
    return "Введите количество.";
  } else if (quantity < 0 || (quantity === 0 && !allowZero)) {
    return "Введите число больше нуля.";
  } else if (unit === "шт." && !Number.isInteger(quantity)) {
    return "Введите целое число.";
  } else if (quantity > maximum) {
    return "Количество не должно превышать 1 000 000.";
  }
  return "";
}

// Number inputs discard some characters or normalize commas before input fires.
// Keep the attempted text visible until the user corrects it.
function createQuantityDraft(input, output, error, validate, enabled = () => true) {
  let raw = null;
  let replaceSelection = false;

  function show(value) {
    raw = value;
    output.textContent = value === null ? "" : `Введено: ${value}`;
    output.hidden = value === null;
  }

  function edit(event, text) {
    if (!enabled()) return;
    const selectedText = window.getSelection()?.toString();
    const replacing = replaceSelection || (selectedText && selectedText === input.value);
    replaceSelection = false;
    if (replacing) show(null);

    const deleting = event.inputType?.startsWith("delete");
    const unsupported = text !== null && /[^0-9.eE+\-]/.test(text);
    if (raw === null && !unsupported) return;

    event.preventDefault();
    const previous = replacing ? "" : raw ?? input.value;
    const value = deleting ? previous.slice(0, -1) : previous + (text ?? "");
    if (!value || (!/[^0-9.eE+\-]/.test(value) && Number.isFinite(Number(value)))) {
      input.value = value;
      show(input.value === value ? null : value);
    } else {
      if (replacing) input.value = "";
      show(value);
    }
    if (!error.hidden) validate();
  }

  input.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
      replaceSelection = true;
    } else if (event.key.startsWith("Arrow") || event.key === "Home" || event.key === "End") {
      replaceSelection = false;
    }
  });
  input.addEventListener("pointerdown", () => {
    replaceSelection = false;
  });
  input.addEventListener("beforeinput", (event) => edit(event, event.data));
  input.addEventListener("paste", (event) => edit(event, event.clipboardData.getData("text")));
  input.addEventListener("input", () => {
    reset();
    if (!error.hidden) validate();
  });

  function reset() {
    show(null);
    replaceSelection = false;
  }

  return {
    get raw() { return raw; },
    get value() { return (raw ?? input.value).trim(); },
    reset,
    focus() {
      input.focus();
      if (raw !== null) {
        input.select();
        replaceSelection = true;
      }
    },
  };
}

const pantryKey = "mealsmart.pantry";
const productAmountFormat = new Intl.NumberFormat("ru", { maximumSignificantDigits: 15 });
const savedPantry = readSettings(pantryKey);
const pantry = new Map();

for (const product of products) {
  const entry = savedPantry[product.id];
  if (entry?.unit === product.unit && Number.isFinite(entry.quantity) && entry.quantity >= 0) {
    pantry.set(product.id, { ...entry, available: entry.available === true });
  }
}

const pantryForm = document.querySelector("#pantry-form");
const pantryProduct = document.querySelector("#pantry-product");
const pantryProductError = document.querySelector("#pantry-product-error");
const pantryQuantity = document.querySelector("#pantry-quantity");
const pantryQuantityError = document.querySelector("#pantry-quantity-error");
const pantryQuantityDraft = createQuantityDraft(pantryQuantity, document.querySelector("#pantry-quantity-draft"), pantryQuantityError, validatePantryQuantity);
const pantryQuantityLabel = document.querySelector("#pantry-quantity-label");
const pantryAvailable = document.querySelector("#pantry-available");
const pantrySubmit = document.querySelector("#pantry-submit");
const pantryCancel = document.querySelector("#pantry-cancel");
const pantryList = document.querySelector("#pantry-list");
const pantryEmpty = document.querySelector("#pantry-empty");
const pantryRowTemplate = document.querySelector("#pantry-row-template");

const productsByName = [...products].sort((a, b) => a.name.localeCompare(b.name, "ru"));
for (const product of productsByName) {
  pantryProduct.add(new Option(product.name, product.id));
}

function validatePantryProduct() {
  return setFieldError(pantryProduct, pantryProductError, productsById.has(pantryProduct.value) ? "" : "Выберите продукт.");
}

function validatePantryQuantity() {
  const product = productsById.get(pantryProduct.value);
  const allowZero = pantry.has(pantryProduct.value) && !pantryAvailable.checked;
  const message = quantityInputError(pantryQuantity, pantryQuantityDraft.value, product?.unit, allowZero);
  return setFieldError(pantryQuantity, pantryQuantityError, message);
}

function loadPantryEntry(preserveInput = false) {
  const product = productsById.get(pantryProduct.value);
  const entry = pantry.get(pantryProduct.value);
  pantryQuantityLabel.textContent = product ? `Количество, ${product.unit}` : "Количество";
  if (!preserveInput) {
    pantryQuantity.value = entry?.quantity ?? "";
    pantryAvailable.checked = entry?.available ?? true;
    pantryQuantityDraft.reset();
    setFieldError(pantryQuantity, pantryQuantityError, "");
  } else if (!pantryQuantityError.hidden) {
    validatePantryQuantity();
  }
  setFieldError(pantryProduct, pantryProductError, "");
  pantrySubmit.textContent = entry ? "Сохранить запас" : "Добавить запас";
  pantryCancel.hidden = !entry;
}

function resetPantryForm() {
  pantryProduct.value = "";
  loadPantryEntry();
  pantryProduct.focus();
}

function savePantry() {
  writeSettings(pantryKey, Object.fromEntries(pantry));
  renderShoppingAndRecipes();
}

function formatProductAmount(quantity, unit) {
  return `${productAmountFormat.format(quantity)}\u00a0${unit}`;
}

function availableQuantity(productId) {
  const entry = pantry.get(productId);
  return entry?.available ? entry.quantity : 0;
}

function renderPantry() {
  pantryEmpty.hidden = pantry.size > 0;
  pantryList.replaceChildren();

  for (const product of productsByName) {
    const entry = pantry.get(product.id);
    if (!entry) {
      continue;
    }

    const row = pantryRowTemplate.content.cloneNode(true);
    row.querySelector(".entry-name").textContent = product.name;
    row.querySelector(".entry-amount").textContent = formatProductAmount(entry.quantity, product.unit);

    const available = row.querySelector(".entry-check");
    available.checked = entry.available;
    available.setAttribute("aria-label", `В наличии — ${product.name}`);
    available.addEventListener("change", () => {
      if (available.checked && entry.quantity === 0) {
        available.checked = false;
        pantryProduct.value = product.id;
        loadPantryEntry();
        pantryAvailable.checked = true;
        validatePantryQuantity();
        pantryQuantityDraft.focus();
        return;
      }
      entry.available = available.checked;
      if (pantryProduct.value === product.id) {
        pantryAvailable.checked = available.checked;
        if (!pantryQuantityError.hidden) validatePantryQuantity();
      }
      savePantry();
    });

    const edit = row.querySelector(".entry-edit");
    edit.setAttribute("aria-label", `Изменить запас — ${product.name}`);
    edit.addEventListener("click", () => {
      pantryProduct.value = product.id;
      loadPantryEntry();
      pantryQuantity.focus();
    });

    const remove = row.querySelector(".entry-remove");
    remove.setAttribute("aria-label", `Удалить запас — ${product.name}`);
    remove.addEventListener("click", () => {
      pantry.delete(product.id);
      savePantry();
      renderPantry();
      if (pantryProduct.value === product.id) {
        resetPantryForm();
      } else {
        pantryProduct.focus();
      }
    });

    pantryList.append(row);
  }
}

pantryProduct.addEventListener("change", () => {
  loadPantryEntry(!pantryProductError.hidden);
});
pantryAvailable.addEventListener("change", () => {
  if (!pantryQuantityError.hidden) validatePantryQuantity();
});
pantryCancel.addEventListener("click", resetPantryForm);
pantryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const productValid = validatePantryProduct();
  const quantityValid = validatePantryQuantity();
  if (!productValid || !quantityValid) {
    if (!productValid) {
      pantryProduct.focus();
    } else {
      pantryQuantityDraft.focus();
    }
    return;
  }

  const product = productsById.get(pantryProduct.value);
  const quantity = Number(pantryQuantityDraft.value);
  pantry.set(product.id, { quantity, unit: product.unit, available: pantryAvailable.checked });
  savePantry();
  renderPantry();
  resetPantryForm();
});

renderPantry();

const shoppingMenuNote = document.querySelector("#shopping-menu-note");
const shoppingGroups = document.querySelector("#shopping-groups");
const purchaseRowTemplate = document.querySelector("#purchase-row-template");
const addPurchaseButton = document.querySelector("#add-purchase");
const copyShoppingButton = document.querySelector("#copy-shopping");
const copyShoppingStatus = document.querySelector("#copy-shopping-status");
const copyShoppingFallback = document.querySelector("#copy-shopping-fallback");
const shoppingText = document.querySelector("#shopping-text");
const purchaseEditor = document.querySelector("#purchase-editor");
const purchaseForm = document.querySelector("#purchase-editor-form");
const purchaseEditorHeading = document.querySelector("#purchase-editor-heading");
const purchaseEditorProduct = document.querySelector("#purchase-editor-product");
const manualFields = document.querySelector("#purchase-manual-fields");
const purchaseName = document.querySelector("#purchase-name");
const purchaseNameError = document.querySelector("#purchase-name-error");
const purchaseCategory = document.querySelector("#purchase-category");
const purchaseUnit = document.querySelector("#purchase-unit");
const purchaseQuantity = document.querySelector("#purchase-quantity");
const purchaseQuantityLabel = document.querySelector("#purchase-quantity-label");
const purchaseQuantityError = document.querySelector("#purchase-quantity-error");
const purchaseQuantityDraft = createQuantityDraft(purchaseQuantity, document.querySelector("#purchase-quantity-draft"), purchaseQuantityError, validatePurchaseQuantity, () => !editingPurchase?.id);
const purchaseRows = new Map();
let groupedPurchases = [];
let editingPurchase = null;

const categories = [...new Set(products.map((product) => product.category).filter(Boolean))];
categories.sort((a, b) => a.localeCompare(b, "ru"));
document.querySelector("#purchase-categories").append(...categories.map((name) => new Option(name)));

function isPurchaseQuantity(quantity) {
  return Number.isFinite(quantity) && quantity > 0;
}

function createManualPurchaseId() {
  return `manual-${crypto.getRandomValues(new Uint32Array(4)).join("-")}`;
}

const shoppingKey = "mealsmart.shopping";
const savedShopping = readSettings(shoppingKey);
const purchaseUnits = new Set(Array.from(purchaseUnit.options, (option) => option.value));
let assignedManualPurchaseIds = false;
const manualPurchases = Array.isArray(savedShopping.manual)
  ? savedShopping.manual.filter((entry) =>
    typeof entry?.name === "string" && entry.name.trim() &&
    typeof entry.category === "string" && purchaseUnits.has(entry.unit) && isPurchaseQuantity(entry.quantity),
  ).map((entry) => {
    const hasId = typeof entry.manualId === "string" && entry.manualId.startsWith("manual-");
    assignedManualPurchaseIds ||= !hasId;
    return {
      ...entry,
      manualId: hasId ? entry.manualId : createManualPurchaseId(),
      bought: entry.bought === true,
    };
  })
  : [];
const calculatedChanges = new Map(
  Object.entries(savedShopping.calculated ?? {}).filter(([id, entry]) =>
    productsById.has(id) && isPurchaseQuantity(entry?.deficit) &&
    (entry.override === null || isPurchaseQuantity(entry.override)),
  ),
);

function saveShopping() {
  writeSettings(shoppingKey, {
    manual: manualPurchases,
    calculated: Object.fromEntries(calculatedChanges),
  });
}

if (assignedManualPurchaseIds) {
  saveShopping();
}

function calculatedShoppingEntries() {
  const quantities = weekQuantities(weekMenu, weekSettings.people);
  const entries = [];
  let changesExpired = false;

  for (const product of productsByName) {
    const deficit = (quantities.get(product.id) ?? 0) - availableQuantity(product.id);
    let change = calculatedChanges.get(product.id);
    if (change && change.deficit !== deficit) {
      const previousQuantity = change.override ?? change.deficit;
      calculatedChanges.delete(product.id);
      change = isPurchaseQuantity(deficit) && change.bought === true && deficit <= previousQuantity
        ? { deficit, override: null, bought: true }
        : null;
      if (change) {
        calculatedChanges.set(product.id, change);
      }
      changesExpired = true;
    }

    if (isPurchaseQuantity(deficit)) {
      entries.push({ ...product, deficit, quantity: change?.override ?? deficit, bought: change?.bought === true });
    }
  }

  if (changesExpired) {
    saveShopping();
  }
  return entries;
}

function updateCalculatedPurchase(entry, quantity, bought) {
  if (quantity === entry.deficit && !bought) {
    calculatedChanges.delete(entry.id);
  } else {
    calculatedChanges.set(entry.id, {
      deficit: entry.deficit,
      override: quantity === entry.deficit ? null : quantity,
      bought,
    });
  }
}

function groupShoppingEntries(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const category = entry.category || "Другое";
    if (!groups.has(category)) {
      groups.set(category, []);
    }
    groups.get(category).push(entry);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b, "ru"));
}

function renderShoppingEntry(entry) {
  const row = purchaseRowTemplate.content.firstElementChild.cloneNode(true);
  const label = `${entry.name} (${entry.id ? "по меню" : "вручную"})`;
  const note = row.querySelector(".purchase-note");
  const bought = row.querySelector(".entry-check");
  const edit = row.querySelector(".entry-edit");

  row.querySelector(".entry-name").textContent = entry.name;
  row.querySelector(".entry-amount").textContent = formatProductAmount(entry.quantity, entry.unit);
  row.classList.toggle("entry-row--bought", entry.bought);
  bought.checked = entry.bought;
  bought.setAttribute("aria-label", `Куплено — ${label}`);
  edit.setAttribute("aria-label", `Изменить товар — ${label}`);
  edit.addEventListener("click", () => openPurchaseEditor(entry));
  bought.addEventListener("change", () => {
    entry.bought = bought.checked;
    if (entry.id) {
      updateCalculatedPurchase(entry, entry.quantity, entry.bought);
    }
    saveShopping();
    row.classList.toggle("entry-row--bought", entry.bought);
    clearCopyResult();
  });

  if (entry.id) {
    row.dataset.productId = entry.id;
    if (entry.quantity !== entry.deficit) {
      note.hidden = false;
      note.textContent = `По меню — ${formatProductAmount(entry.deficit, entry.unit)}`;
      const reset = row.querySelector(".purchase-reset");
      reset.hidden = false;
      reset.setAttribute("aria-label", `Вернуть расчёт — ${entry.name}`);
      reset.addEventListener("click", () => {
        updateCalculatedPurchase(entry, entry.deficit, entry.bought && entry.deficit <= entry.quantity);
        saveShopping();
        renderShopping();
        focusPurchase(entry);
      });
    }
  } else {
    note.hidden = false;
    note.textContent = "Вручную";
    const remove = row.querySelector(".entry-remove");
    remove.hidden = false;
    remove.setAttribute("aria-label", `Удалить товар — ${entry.name}`);
    remove.addEventListener("click", () => {
      manualPurchases.splice(manualPurchases.indexOf(entry), 1);
      saveShopping();
      renderShopping();
      addPurchaseButton.focus();
    });
  }

  purchaseRows.set(entry.id ?? entry, row);
  return row;
}

const shoppingGroupTemplate = document.querySelector("#shopping-group-template");

function renderShopping() {
  const calculated = calculatedShoppingEntries();
  shoppingMenuNote.hidden = calculated.length > 0;
  if (!shoppingMenuNote.hidden) {
    shoppingMenuNote.textContent = weekMenu.some(Boolean)
      ? "Запасов хватает на все блюда в меню."
      : "Добавьте блюда в меню, чтобы рассчитать покупки.";
  }

  purchaseRows.clear();
  groupedPurchases = groupShoppingEntries([...calculated, ...manualPurchases]);
  shoppingGroups.replaceChildren();
  for (const [category, entries] of groupedPurchases) {
    const group = shoppingGroupTemplate.content.firstElementChild.cloneNode(true);
    group.querySelector("h3").textContent = category;
    group.querySelector(".entry-list").append(...entries.map(renderShoppingEntry));
    shoppingGroups.append(group);
  }
  copyShoppingButton.disabled = groupedPurchases.length === 0;
  clearCopyResult();
  document.dispatchEvent(new Event("mealsmart:shopping-updated"));
}

function focusPurchase(entry) {
  const edit = purchaseRows.get(entry.id ?? entry)?.querySelector(".entry-edit");
  (edit ?? addPurchaseButton).focus();
}

function clearPurchaseError() {
  setFieldError(purchaseQuantity, purchaseQuantityError, "");
}

function validatePurchaseQuantity() {
  const raw = purchaseQuantityDraft.value;
  let message;
  if (editingPurchase?.id) {
    message = isPurchaseQuantity(Number(raw)) ? "" : "Введите число больше нуля.";
  } else {
    message = quantityInputError(purchaseQuantity, raw, purchaseUnit.value, false, 1000000);
  }
  return setFieldError(purchaseQuantity, purchaseQuantityError, message);
}

function validatePurchaseName() {
  const name = purchaseName.value.trim();
  let message = "";
  if (!name) {
    message = "Введите название товара.";
  } else if (name.length > 200) {
    message = "Название должно содержать не более 200 символов.";
  }
  purchaseNameError.textContent = message;
  purchaseNameError.hidden = !message;
  if (message) {
    purchaseName.setAttribute("aria-invalid", "true");
  } else {
    purchaseName.removeAttribute("aria-invalid");
  }
  return !message;
}

function openPurchaseEditor(entry = null) {
  editingPurchase = entry;
  const isCalculated = Boolean(entry?.id);
  purchaseEditorHeading.textContent = isCalculated ? "Изменить количество" : entry ? "Изменить товар" : "Добавить товар";
  purchaseEditorProduct.hidden = !isCalculated;
  purchaseEditorProduct.textContent = isCalculated
    ? `${entry.name} · по меню ${formatProductAmount(entry.deficit, entry.unit)}`
    : "";
  manualFields.hidden = isCalculated;
  manualFields.disabled = isCalculated;
  purchaseName.value = isCalculated ? "" : entry?.name ?? "";
  purchaseCategory.value = isCalculated ? "" : entry?.category ?? "";
  purchaseUnit.value = entry?.unit ?? "г";
  purchaseQuantity.value = entry?.quantity ?? "";
  purchaseQuantityDraft.reset();
  purchaseQuantityLabel.textContent = `Количество, ${purchaseUnit.value}`;
  clearPurchaseError();
  purchaseNameError.textContent = "";
  purchaseNameError.hidden = true;
  purchaseName.removeAttribute("aria-invalid");
  purchaseEditor.showModal();
  (isCalculated ? purchaseQuantity : purchaseName).focus();
}

addPurchaseButton.addEventListener("click", () => openPurchaseEditor());
document.querySelector("#purchase-cancel").addEventListener("click", () => purchaseEditor.close());
purchaseName.addEventListener("input", () => {
  if (!purchaseNameError.hidden) {
    validatePurchaseName();
  }
});
purchaseUnit.addEventListener("change", () => {
  purchaseQuantityLabel.textContent = `Количество, ${purchaseUnit.value}`;
  if (!purchaseQuantityError.hidden || purchaseQuantityDraft.raw !== null) validatePurchaseQuantity();
});

purchaseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const nameValid = Boolean(editingPurchase?.id) || validatePurchaseName();
  const quantityValid = validatePurchaseQuantity();
  if (!nameValid || !quantityValid) {
    if (!nameValid) {
      purchaseName.focus();
    } else {
      purchaseQuantityDraft.focus();
    }
    return;
  }
  const quantity = Number(purchaseQuantityDraft.value);

  const previous = editingPurchase;
  let entry = previous;
  if (previous?.id) {
    updateCalculatedPurchase(previous, quantity, previous.bought && quantity <= previous.quantity);
  } else {
    const unit = purchaseUnit.value;
    entry = {
      manualId: previous?.manualId ?? createManualPurchaseId(),
      name: purchaseName.value.trim(),
      category: purchaseCategory.value.trim(),
      unit,
      quantity,
      bought: previous?.bought === true && unit === previous.unit && quantity <= previous.quantity,
    };
    if (previous) {
      manualPurchases[manualPurchases.indexOf(previous)] = entry;
    } else {
      manualPurchases.push(entry);
    }
  }

  purchaseEditor.close();
  saveShopping();
  renderShopping();
  focusPurchase(entry);
});

function clearCopyResult() {
  copyShoppingStatus.hidden = true;
  copyShoppingFallback.hidden = true;
}

copyShoppingButton.addEventListener("click", async () => {
  const text = groupedPurchases.map(([category, entries]) => [
    category,
    ...entries.map(({ bought, name, quantity, unit }) =>
      `[${bought ? "x" : " "}] ${name} — ${formatProductAmount(quantity, unit)}`,
    ),
  ].join("\n")).join("\n\n");

  try {
    await navigator.clipboard.writeText(text);
    copyShoppingFallback.hidden = true;
    copyShoppingStatus.textContent = "Список скопирован.";
  } catch {
    copyShoppingStatus.textContent = "Буфер обмена недоступен. Скопируйте текст из поля.";
    shoppingText.value = text;
    copyShoppingFallback.hidden = false;
    shoppingText.focus();
    shoppingText.select();
  }
  copyShoppingStatus.hidden = false;
});

const pantryRecipeList = document.querySelector("#pantry-recipe-list");
const pantryRecipesEmpty = document.querySelector("#pantry-recipes-empty");

function renderPantryRecipes() {
  const excludedIds = new Set(selectedProductIds(exclusions));
  const favoriteIds = new Set(selectedProductIds(favorites));
  const ready = [];

  for (const recipe of recipes) {
    if (!matchesFoodPreferences(recipe, excludedIds, weekSettings.mode)) {
      continue;
    }
    const servings = weekSettings.people ?? recipe.baseServings;
    const ingredients = new Map();
    addRecipeQuantities(ingredients, recipe, servings);
    if ([...ingredients].every(([id, quantity]) => availableQuantity(id) >= quantity)) {
      ready.push({ recipe, servings, score: favoriteIngredientCount(recipe, favoriteIds) });
    }
  }

  ready.sort((a, b) => b.score - a.score);
  const openRecipes = new Set(Array.from(
    pantryRecipeList.querySelectorAll(".recipe[open]"),
    (card) => card.dataset.recipeId,
  ));
  const cards = ready.map(({ recipe, servings }) => {
    const card = createRecipeCard(recipe, servings).firstElementChild;
    card.dataset.recipeId = recipe.id;
    card.open = openRecipes.has(recipe.id);
    return card;
  });
  pantryRecipesEmpty.hidden = cards.length > 0;
  pantryRecipeList.replaceChildren(...cards);
}

function renderShoppingAndRecipes() {
  renderShopping();
  renderPantryRecipes();
}

document.addEventListener("mealsmart:menu-updated", renderShoppingAndRecipes);
renderShoppingAndRecipes();
