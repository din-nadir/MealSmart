"use strict";

const nutritionGoalsKey = "mealsmart.nutritionGoals";
const nutritionGoalFormat = new Intl.NumberFormat("ru", { maximumSignificantDigits: 17 });

{
  const form = document.getElementById("nutrition-goals-form");
  const status = document.getElementById("nutrition-goals-status");
  const cardsContainer = document.getElementById("nutrition-goals-cards");
  const template = document.getElementById("nutrition-goal-template");
  let savedGoals = readSettings(nutritionGoalsKey);

  function validGoal(value) {
    return Number.isFinite(value) && value > 0;
  }

  function showSavedGoal({ saved, unit }, value) {
    saved.textContent = validGoal(value) ? `Цель: ${nutritionGoalFormat.format(value)} ${unit}` : "Цель не задана";
  }

  const cards = Object.entries(nutritionMetrics).map(([key, { label, unit }]) => {
    const card = template.content.firstElementChild.cloneNode(true);
    const heading = card.querySelector(".goal-heading");
    const input = card.querySelector("input");
    const error = card.querySelector(".goal-error");
    const fieldLabel = card.querySelector("label");
    const saved = card.querySelector(".goal-saved");

    input.id = `nutrition-goal-${key}`;
    heading.id = `${input.id}-heading`;
    error.id = `${input.id}-error`;
    card.setAttribute("aria-labelledby", heading.id);
    heading.textContent = label;
    fieldLabel.id = `${input.id}-label`;
    fieldLabel.htmlFor = input.id;
    fieldLabel.textContent = `Дневная цель, ${unit}`;
    input.setAttribute("aria-labelledby", `${heading.id} ${fieldLabel.id}`);
    input.setAttribute("aria-describedby", error.id);
    input.value = validGoal(savedGoals[key]) ? savedGoals[key] : "";

    const field = {
      key, input, saved, label, unit, error,
      progress: card.querySelector(".goal-progress"),
      consumption: card.querySelector(".goal-consumption"),
    };
    showSavedGoal(field, savedGoals[key]);
    cardsContainer.append(card);
    return field;
  });

  document.addEventListener("mealsmart:nutrition-day-updated", ({ detail: day }) => {
    for (const { key, label, unit, progress, consumption } of cards) {
      const actual = day.nutrition[key];
      const goal = savedGoals[key];
      progress.value = 0;
      progress.setAttribute("aria-hidden", "true");
      if (!day.entries.length) {
        consumption.textContent = "Нет данных о потреблении";
        continue;
      }

      const fact = `Факт: ${describeNutritionMetric(actual, unit)}`;
      if (actual.total === null || actual.incomplete) {
        consumption.textContent = `${fact} · недостаточно данных для сравнения`;
      } else if (!validGoal(goal)) {
        consumption.textContent = fact;
      } else {
        const percentage = renderNutritionProgress(progress, label, actual.total, goal, "по факту");
        progress.removeAttribute("aria-hidden");
        consumption.textContent = `${fact} · ${percentage} дневной цели`;
      }
    }
  });

  function readGoal({ input, error }) {
    const value = input.value === "" ? null : input.valueAsNumber;
    const invalid = input.validity.badInput || (value !== null && !validGoal(value));
    error.hidden = !invalid;
    input.setAttribute("aria-invalid", String(invalid));
    return { value, invalid };
  }

  form.addEventListener("input", (event) => {
    const field = cards.find(({ input }) => input === event.target);
    if (field) {
      status.textContent = "";
      readGoal(field);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const draft = cards.map((field) => ({ field, ...readGoal(field) }));
    const invalid = draft.find((item) => item.invalid);
    if (invalid) {
      status.textContent = "Проверьте значения целей.";
      invalid.field.input.focus();
      return;
    }

    const goals = Object.fromEntries(draft.map(({ field, value }) => [field.key, value]));
    if (writeSettings(nutritionGoalsKey, goals)) {
      savedGoals = goals;
      for (const { field, value } of draft) {
        showSavedGoal(field, value);
      }
      status.textContent = "Цели сохранены.";
      document.dispatchEvent(new CustomEvent("mealsmart:nutrition-goals-updated", { detail: goals }));
    } else {
      status.textContent = "Цели не сохранены.";
    }
  });
}
