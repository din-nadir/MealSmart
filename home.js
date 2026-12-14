"use strict";

function renderHome() {
  const weekday = (new Date().getDay() + 6) % weekDays.length;
  document.getElementById("home-today-heading").textContent = `Меню на сегодня · ${weekDays[weekday].toLowerCase()}`;
  for (const [index, type] of mealTypes.entries()) {
    const recipe = recipesById.get(weekMenu[weekday * mealTypes.length + index]);
    document.getElementById(`home-${type}`).textContent = recipe?.name ?? "Блюдо пока не выбрано";
  }

  const inStock = [...pantry.keys()].filter((id) => availableQuantity(id) > 0).length;
  document.getElementById("home-pantry").textContent = inStock;

  const pending = groupedPurchases.flatMap(([, entries]) => entries).filter((purchase) => !purchase.bought);
  document.getElementById("home-shopping").textContent = pending.length;
  const preview = document.getElementById("home-shopping-preview");
  const items = pending.slice(0, 3).map((purchase) => {
    const item = document.createElement("li");
    item.textContent = purchase.name;
    return item;
  });
  preview.replaceChildren(...items);
  const remaining = document.getElementById("home-shopping-remaining");
  remaining.hidden = pending.length <= items.length;
  remaining.textContent = `Ещё ${pending.length - items.length} в списке`;

  document.getElementById("home-budget").textContent = weekSettings.budget === null
    ? "Лимит не задан"
    : formatTenge(weekSettings.budget);
  const cost = document.getElementById("home-menu-cost");
  cost.textContent = weekMenu.some(Boolean)
    ? `Оценка меню: ${weekCost.textContent.toLowerCase()}`
    : "Меню пока не составлено";
  const budgetStatus = document.getElementById("home-budget-status");
  budgetStatus.hidden = !weekBudget.classList.contains("field-error");
  budgetStatus.textContent = weekBudget.textContent;
}
