"use strict";

const deliveryKey = "mealsmart.delivery";
const deliveryByCity = new Map(Object.entries(readSettings(deliveryKey)));
const deliveryStores = document.querySelector("#delivery-stores");
const deliveryNoCity = document.querySelector("#delivery-no-city");
const deliveryStoreTemplate = document.querySelector("#delivery-store-template");

function deliveryPreference(city, storeId) {
  const { noDelivery, fee } = deliveryByCity.get(city)?.[storeId] ?? {};
  return {
    noDelivery: noDelivery === true,
    fee: Number.isFinite(fee) && fee >= 0 ? fee : null,
  };
}

function deliveryFee(city, storeId) {
  const { noDelivery, fee } = deliveryPreference(city, storeId);
  return noDelivery ? 0 : fee;
}

function saveDeliveryPreference(storeId, preference) {
  const city = priceCity.value;
  if (!city) {
    return;
  }
  deliveryByCity.set(city, { ...deliveryByCity.get(city), [storeId]: preference });
  writeSettings(deliveryKey, Object.fromEntries(deliveryByCity));
  document.dispatchEvent(new Event("mealsmart:delivery-updated"));
}

const deliveryFields = priceStores.map(({ id, name }) => {
  const row = deliveryStoreTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector("legend").textContent = name;
  const feeInput = row.querySelector(".delivery-fee");
  const noDeliveryInput = row.querySelector(".no-delivery");
  const error = row.querySelector(".field-error");
  feeInput.id = `delivery-fee-${id}`;
  error.id = `delivery-error-${id}`;
  row.querySelector(".field label").htmlFor = feeInput.id;
  feeInput.setAttribute("aria-describedby", error.id);

  feeInput.addEventListener("input", () => {
    const fee = feeInput.valueAsNumber;
    const valid = feeInput.validity.valid && (feeInput.value === "" || Number.isFinite(fee));
    error.hidden = valid;
    if (valid) {
      feeInput.removeAttribute("aria-invalid");
      saveDeliveryPreference(id, { noDelivery: noDeliveryInput.checked, fee: feeInput.value === "" ? null : fee });
    } else {
      feeInput.setAttribute("aria-invalid", "true");
    }
  });

  noDeliveryInput.addEventListener("change", () => {
    const { fee } = deliveryPreference(priceCity.value, id);
    applyPreference({ noDelivery: noDeliveryInput.checked, fee });
    saveDeliveryPreference(id, { noDelivery: noDeliveryInput.checked, fee });
  });

  function applyPreference({ noDelivery, fee }) {
    noDeliveryInput.checked = noDelivery;
    feeInput.disabled = noDelivery;
    feeInput.value = fee ?? "";
    feeInput.removeAttribute("aria-invalid");
    error.hidden = true;
  }

  deliveryStores.append(row);
  return { id, applyPreference };
});

function renderDeliverySettings() {
  const city = priceCity.value;
  deliveryStores.hidden = !city;
  deliveryNoCity.hidden = Boolean(city);
  for (const { id, applyPreference } of deliveryFields) {
    applyPreference(deliveryPreference(city, id));
  }
}

document.addEventListener("mealsmart:prices-updated", renderDeliverySettings);
renderDeliverySettings();
