"use strict";

const pantryKey = "mealsmart.pantry";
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
const pantryQuantity = document.querySelector("#pantry-quantity");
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

function loadPantryEntry() {
  const product = productsById.get(pantryProduct.value);
  const entry = pantry.get(pantryProduct.value);
  pantryQuantityLabel.textContent = product ? `Количество, ${product.unit}` : "Количество";
  pantryQuantity.value = entry?.quantity ?? "";
  pantryAvailable.checked = entry?.available ?? true;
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
    row.querySelector(".entry-amount").textContent = `${quantityFormat.format(entry.quantity)}\u00a0${product.unit}`;

    const available = row.querySelector(".entry-check");
    available.checked = entry.available;
    available.setAttribute("aria-label", `В наличии — ${product.name}`);
    available.addEventListener("change", () => {
      entry.available = available.checked;
      if (pantryProduct.value === product.id) {
        pantryAvailable.checked = available.checked;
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

pantryProduct.addEventListener("change", loadPantryEntry);
pantryCancel.addEventListener("click", resetPantryForm);
pantryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const product = productsById.get(pantryProduct.value);
  const quantity = pantryQuantity.valueAsNumber;
  if (!product || !Number.isFinite(quantity) || quantity < 0) {
    return;
  }

  pantry.set(product.id, { quantity, unit: product.unit, available: pantryAvailable.checked });
  savePantry();
  renderPantry();
  resetPantryForm();
});

renderPantry();
