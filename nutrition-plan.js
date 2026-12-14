"use strict";

{
  const dayPanel = document.getElementById("nutrition-plan-day");
  const weekPanel = document.getElementById("nutrition-plan-week");
  const daySelect = document.getElementById("nutrition-plan-day-select");
  const view = document.getElementById("nutrition-plan-view");
  const mealsList = document.getElementById("nutrition-plan-meals");
  const chart = document.getElementById("nutrition-plan-chart");
  const metricsContainer = document.getElementById("nutrition-plan-metrics");
  const coverage = document.getElementById("nutrition-plan-coverage");
  const mealTemplate = document.getElementById("nutrition-plan-meal-template");
  const chartTemplate = document.getElementById("nutrition-plan-chart-row");
  const metricTemplate = document.getElementById("nutrition-plan-metric-template");
  const percentFormat = new Intl.NumberFormat("ru", { style: "percent", maximumFractionDigits: 1 });
  let goals = readSettings(nutritionGoalsKey);
  let plan;

  daySelect.append(...weekDays.map((day, index) => new Option(day, index)));
  daySelect.selectedIndex = (new Date().getDay() + 6) % weekDays.length;

  function describeMetric({ total, incomplete, demonstration }, unit) {
    if (total === null) {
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

  function renderDay(day) {
    const items = day.meals.map((meal, index) => {
      const row = mealTemplate.content.firstElementChild.cloneNode(true);
      row.querySelector(".plan-meal-label").textContent = mealLabels[mealTypes[index]];
      row.querySelector(".plan-meal-name").textContent = meal?.recipe.name ?? "Блюдо не запланировано";
      if (meal) {
        const kcal = row.querySelector(".plan-meal-kcal");
        kcal.textContent = describeMetric(meal.nutrition.kcal, "ккал");
        kcal.hidden = false;
      }
      return row;
    });
    mealsList.replaceChildren(...items);
    coverage.textContent = day.mealCount === 0
      ? "Нет запланированных блюд"
      : `Приёмов пищи в плане: ${day.mealCount} из ${mealTypes.length}${day.mealCount < mealTypes.length ? " · неполный план" : ""}.`;
  }

  function renderWeek() {
    const maximum = Math.max(0, ...plan.days.map((day) => day.nutrition.kcal.total ?? 0));
    const rows = plan.days.map((day, index) => {
      const row = chartTemplate.content.firstElementChild.cloneNode(true);
      const kcal = day.nutrition.kcal;
      const summary = day.mealCount === 0 ? "Нет запланированных блюд" : describeMetric(kcal, "ккал");
      const partialDay = day.mealCount > 0 && day.mealCount < mealTypes.length;
      row.querySelector(".plan-chart-day").textContent = weekDays[index];
      row.querySelector(".plan-chart-value").textContent = partialDay ? `${summary} · неполный план` : summary;
      const bar = row.querySelector(".plan-chart-bar");
      bar.setAttribute("width", maximum > 0 && kcal.total !== null ? 100 * kcal.total / maximum : 0);
      if (partialDay || kcal.incomplete) {
        bar.setAttribute("opacity", "0.55");
      }
      return row;
    });
    chart.replaceChildren(...rows);
    coverage.textContent = plan.plannedDayCount === 0
      ? "Нет запланированных блюд"
      : `Дней с блюдами: ${plan.plannedDayCount} из ${weekDays.length}.`;
  }

  function renderGoal(card, key, stats, average) {
    const text = card.querySelector(".plan-goal");
    const goal = goals[key];
    if (!Number.isFinite(goal) || goal <= 0) {
      text.textContent = "Цель не задана";
      return;
    }
    const amount = average ? average.value : stats.total;
    const unit = nutritionMetrics[key].unit;
    const goalText = `Дневная цель: ${nutritionGoalFormat.format(goal)} ${unit}`;
    if (amount === null || (!average && stats.incomplete)) {
      text.textContent = `${goalText} · недостаточно данных для сравнения`;
      return;
    }

    const progress = card.querySelector(".plan-progress");
    const ratio = amount / goal;
    const percentage = Number.isFinite(ratio * 100) ? percentFormat.format(ratio) : "больше 100 %";
    progress.value = Math.min(ratio, 1) * 100;
    progress.setAttribute("aria-label", `${nutritionMetrics[key].label}: ${percentage} дневной цели по плану`);
    progress.hidden = false;
    text.textContent = `${goalText} · ${percentage} по плану`;
  }

  function renderMetrics(nutrition, averages) {
    const cards = Object.entries(nutritionMetrics).map(([key, { label, unit }]) => {
      const card = metricTemplate.content.firstElementChild.cloneNode(true);
      const stats = nutrition[key];
      const average = averages?.[key];
      card.querySelector(".plan-label").textContent = label;
      card.querySelector(".plan-total").textContent = `${averages ? "За неделю" : "За день"}: ${describeMetric(stats, unit)}`;
      if (average) {
        const line = card.querySelector(".plan-average");
        line.hidden = false;
        line.textContent = average.value === null
          ? "В среднем за день: нет полных данных"
          : `В среднем за день: ${describeMetric({ total: average.value, demonstration: average.demonstration }, unit)} · дней в расчёте: ${average.dayCount}`;
      }
      renderGoal(card, key, stats, average);
      return card;
    });
    metricsContainer.replaceChildren(...cards);
  }

  function render() {
    if (dayPanel.hidden) {
      renderWeek();
      renderMetrics(plan.week, plan.averages);
    } else {
      const day = plan.days[daySelect.selectedIndex];
      renderDay(day);
      renderMetrics(day.nutrition);
    }
  }

  function refresh() {
    plan = analyzePlannedNutrition(weekMenu, recipesById, mealTypes.length);
    render();
  }

  view.addEventListener("click", (event) => {
    const button = event.target.closest("[data-plan-view]");
    if (!button) {
      return;
    }
    dayPanel.hidden = button.dataset.planView !== "day";
    weekPanel.hidden = !dayPanel.hidden;
    for (const option of view.querySelectorAll("button")) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    render();
  });
  daySelect.addEventListener("change", render);
  document.addEventListener("mealsmart:menu-updated", refresh);
  document.addEventListener("mealsmart:nutrition-goals-updated", (event) => {
    goals = event.detail;
    render();
  });
  refresh();
}
