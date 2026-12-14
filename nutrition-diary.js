"use strict";

{
  const storageKey = "mealsmart.nutritionDiary";
  const byId = (id) => document.getElementById(id);
  const dateField = byId("diary-date");
  const history = byId("diary-history");
  const status = byId("diary-status");
  const add = byId("diary-add");
  const editor = byId("diary-editor");
  const form = byId("diary-editor-form");
  const kind = byId("diary-editor-kind");
  const item = byId("diary-editor-item");
  const name = byId("diary-editor-name");
  const quantity = byId("diary-editor-quantity");
  const unit = byId("diary-editor-unit");
  const error = byId("diary-editor-error");
  const save = byId("diary-editor-save");
  const metricTemplate = byId("nutrition-plan-metric-template");
  const metrics = Object.entries(nutritionMetrics);
  const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  const stored = readSettings(storageKey);
  let entries = Array.isArray(stored) ? stored : [];
  let goals = readSettings(nutritionGoalsKey);
  let editEntry = null;

  function dateKey(date) {
    return [
      String(date.getFullYear()).padStart(4, "0"),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }

  function localDate(key) {
    return new Date(`${key}T12:00:00`);
  }

  function mondayIndex(date) {
    return (date.getDay() + 6) % weekDays.length;
  }

  function weekDates(key) {
    const monday = localDate(key);
    monday.setDate(monday.getDate() - mondayIndex(monday));
    return weekDays.map((_, index) => {
      const day = new Date(monday);
      day.setDate(monday.getDate() + index);
      return dateKey(day);
    });
  }

  const today = () => dateKey(new Date());
  const displayDate = (key) => dateFormat.format(localDate(key));
  const selectedDate = () => dateField.value;
  dateField.max = today();
  dateField.value = today();

  const manualInputs = Object.fromEntries(metrics.map(([key, { label, unit }]) => {
    const field = byId("diary-manual-input-template").content.firstElementChild.cloneNode(true);
    const input = field.querySelector("input");
    const fieldLabel = field.querySelector("label");
    input.id = `diary-manual-${key}`;
    fieldLabel.htmlFor = input.id;
    fieldLabel.textContent = `${label}, ${unit}`;
    byId("diary-editor-manual-fields").append(field);
    return [key, input];
  }));

  function reportError(message, field) {
    error.textContent = message;
    error.hidden = false;
    field.focus();
  }

  function plannedChoices() {
    const currentWeek = weekDates(today());
    const day = currentWeek.indexOf(selectedDate());
    if (day < 0) {
      return [];
    }
    return mealTypes.flatMap((type, index) => {
      const slot = day * mealTypes.length + index;
      const recipe = recipesById.get(weekMenu[slot]);
      return recipe ? [{ slot, recipe, label: `${mealLabels[type]} · ${recipe.name}` }] : [];
    });
  }

  function plannedEntryId(slot) {
    return `plan-${selectedDate()}-${slot}`;
  }

  function updateQuantityLabel() {
    const currentKind = editEntry?.kind ?? kind.value;
    const currentUnit = editEntry?.unit ??
      (currentKind === "product" ? productsById.get(item.value)?.unit : null);
    byId("diary-editor-quantity-label").textContent = currentKind === "plan" || currentKind === "recipe"
      ? "Съедено порций"
      : currentUnit ? `Съедено, ${currentUnit}` : "Съеденное количество";
  }

  function updateEditorKind() {
    const manual = (editEntry?.kind ?? kind.value) === "manual";
    byId("diary-editor-kind-field").hidden = Boolean(editEntry);
    byId("diary-editor-entry-name").hidden = !editEntry || manual;
    byId("diary-editor-item-field").hidden = Boolean(editEntry) || manual;
    byId("diary-editor-name-field").hidden = !manual;
    byId("diary-editor-unit-field").hidden = !manual;
    byId("diary-editor-manual").hidden = !manual;
    const note = byId("diary-editor-item-note");
    note.hidden = true;
    save.disabled = false;

    if (!editEntry && !manual) {
      const itemLabel = form.querySelector('label[for="diary-editor-item"]');
      itemLabel.textContent = kind.value === "product" ? "Продукт" : "Блюдо";
      item.replaceChildren();
      if (kind.value === "plan") {
        for (const { slot, label } of plannedChoices()) {
          const logged = entries.some((entry) => entry.id === plannedEntryId(slot));
          const option = new Option(logged ? `${label} · уже записано` : label, String(slot));
          option.disabled = logged;
          item.add(option);
        }
        const available = Array.from(item.options).find((option) => !option.disabled);
        item.selectedIndex = available?.index ?? -1;
        if (!available) {
          note.textContent = item.length
            ? "Блюда из плана уже записаны. Порции можно изменить в дневнике."
            : "На эту дату нет доступных блюд из текущего меню.";
          note.hidden = false;
          save.disabled = true;
        }
      } else {
        const options = kind.value === "product" ? productsByName : recipes;
        item.append(...options.map(({ id, name }) => new Option(name, id)));
      }
    }
    updateQuantityLabel();
  }

  function openEditor(entry = null) {
    if (editor.open) {
      return;
    }
    editEntry = entry;
    form.reset();
    error.hidden = true;
    byId("diary-editor-heading").textContent = entry ? "Изменить запись" : "Добавить запись";
    byId("diary-editor-date").textContent = displayDate(selectedDate());
    byId("diary-editor-entry-name").textContent = entry?.name ?? "";
    const hasPlanned = plannedChoices().some(({ slot }) => !entries.some(({ id }) => id === plannedEntryId(slot)));
    kind.value = entry?.kind ?? (hasPlanned ? "plan" : "recipe");
    quantity.value = entry?.quantity ?? 1;
    if (entry?.kind === "manual") {
      name.value = entry.name;
      unit.value = entry.unit;
      for (const [key, field] of Object.entries(manualInputs)) {
        field.value = entry.nutrition[key].total ?? "";
      }
    }
    updateEditorKind();
    editor.showModal();
    (entry ? (entry.kind === "manual" ? name : quantity) : kind).focus();
  }

  function manualRecord(amount) {
    const title = name.value.trim();
    if (!title) {
      reportError("Введите название.", name);
      return null;
    }
    const values = {};
    for (const [key, field] of Object.entries(manualInputs)) {
      const value = field.valueAsNumber;
      if (field.validity.badInput || (field.value !== "" && !validNutritionValue(value))) {
        reportError("Введите число от нуля или оставьте поле пустым.", field);
        return null;
      }
      values[key] = field.value === "" ? null : value;
    }
    return { name: title, unit: unit.value, quantity: amount, nutrition: manualLoggedNutrition(values) };
  }

  function foodRecord(amount) {
    const currentKind = editEntry?.kind ?? kind.value;
    let base = editEntry;
    if (!base) {
      const planned = currentKind === "plan" ? plannedChoices().find(({ slot }) => String(slot) === item.value) : null;
      const food = currentKind === "product" ? productsById.get(item.value)
        : currentKind === "recipe" ? recipesById.get(item.value) : planned?.recipe;
      if (!food) {
        reportError("Выберите доступное блюдо или продукт.", item);
        return null;
      }
      const basis = currentKind === "product" ? loggedProductBasis(food.id) : calculateRecipeNutrition(food, 1);
      base = { name: food.name, unit: currentKind === "product" ? food.unit : "порция", basis };
      if (planned) {
        base.id = plannedEntryId(planned.slot);
        base.mealType = mealTypes[planned.slot % mealTypes.length];
      }
    }
    const nutrition = scaleLoggedNutrition(base.basis, amount);
    if (Object.values(nutrition).some(({ total }) => total !== null && !validNutritionValue(total))) {
      reportError("Количество слишком велико для расчёта.", quantity);
      return null;
    }
    return { ...base, quantity: amount, nutrition };
  }

  function entryAmount(entry) {
    return entry.unit === "порция" ? formatServings(entry.quantity) : formatProductAmount(entry.quantity, entry.unit);
  }

  function renderEntries(dayEntries) {
    byId("diary-empty").hidden = dayEntries.length > 0;
    const rows = dayEntries.map((entry) => {
      const row = byId("diary-entry-template").content.firstElementChild.cloneNode(true);
      row.querySelector(".diary-entry-name").textContent = entry.name;
      const label = entry.mealType ? `${mealLabels[entry.mealType]} · ` : "";
      row.querySelector(".diary-entry-amount").textContent = label + entryAmount(entry);
      row.querySelector(".diary-entry-nutrition").textContent = metrics.map(([key, { label, unit }]) =>
        `${label}: ${describeNutritionMetric(entry.nutrition[key], unit)}`).join(" · ");
      const edit = row.querySelector(".diary-entry-edit");
      const remove = row.querySelector(".diary-entry-remove");
      edit.setAttribute("aria-label", `Изменить: ${entry.name}`);
      remove.setAttribute("aria-label", `Удалить: ${entry.name}`);
      edit.addEventListener("click", () => openEditor(entry));
      remove.addEventListener("click", () => {
        if (saveEntries(entries.filter(({ id }) => id !== entry.id))) {
          status.textContent = "Запись удалена.";
          add.focus();
        } else {
          status.textContent = "Изменения не сохранены.";
        }
      });
      return row;
    });
    byId("diary-entries").replaceChildren(...rows);
  }

  function renderDailyGoals(card, key, actual, hasRecords) {
    const { label, unit } = nutritionMetrics[key];
    const line = card.querySelector(".plan-goal");
    const goal = goals[key];
    if (!Number.isFinite(goal) || goal <= 0) {
      line.textContent = "Цель не задана";
      return;
    }
    const goalText = `Цель: ${nutritionGoalFormat.format(goal)} ${unit}`;
    if (!hasRecords || actual.total === null || actual.incomplete) {
      line.textContent = `${goalText} · ${hasRecords ? "недостаточно данных для сравнения" : "нет записей"}`;
      return;
    }
    const percentage = renderNutritionProgress(card.querySelector(".plan-progress"), label, actual.total, goal, "по факту");
    const difference = goal - actual.total;
    const balance = difference >= 0 ? "Осталось" : "Превышение";
    line.textContent = `${goalText} · ${percentage} · ${balance}: ${nutritionFormat.format(Math.abs(difference))} ${unit}`;
  }

  function renderDaily(day, planned) {
    const cards = metrics.map(([key, { label, unit }]) => {
      const card = metricTemplate.content.firstElementChild.cloneNode(true);
      const actual = day.nutrition[key];
      card.querySelector(".plan-label").textContent = label;
      card.querySelector(".plan-total").textContent = `Факт: ${day.entries.length ? describeNutritionMetric(actual, unit) : "Нет записей"}`;
      const line = card.querySelector(".plan-average");
      line.textContent = `План: ${planned ? describeNutritionMetric(planned.nutrition[key], unit) : "Недоступен для этой недели"}`;
      if (planned?.mealCount === 0) {
        line.textContent = "План: нет запланированных блюд";
      }
      line.hidden = false;
      renderDailyGoals(card, key, actual, day.entries.length > 0);
      return card;
    });
    byId("diary-daily-metrics").replaceChildren(...cards);
  }

  function compareRow(label, metric, absent, maximum, planned) {
    const row = byId("nutrition-plan-chart-row").content.firstElementChild.cloneNode(true);
    row.querySelector(".plan-chart-day").textContent = label;
    row.querySelector(".plan-chart-value").textContent = absent ?? describeNutritionMetric(metric, "ккал");
    const bar = row.querySelector(".plan-chart-bar");
    bar.setAttribute("width", nutritionChartWidth(metric?.total, maximum));
    if (metric?.incomplete) {
      bar.setAttribute("opacity", "0.55");
    }
    bar.classList.toggle("fill-primary", !planned);
    bar.classList.toggle("fill-outline", planned);
    const group = document.createElement("div");
    group.className = "min-w-0";
    group.append(...row.childNodes);
    return group;
  }

  function renderWeek(dates, days, plan) {
    byId("diary-week-period").textContent = `${displayDate(dates[0])} — ${displayDate(dates.at(-1))}`;
    byId("diary-week-note").textContent = plan
      ? "План берётся из текущего меню. Для средних учитываются дни с полными данными по каждому показателю."
      : "Для прошлых недель доступны записи дневника. История планов не хранится.";
    const totals = days.filter((day) => day.entries.length).map((day) => day.nutrition);
    const week = sumNutrition(totals);
    const stats = metrics.map(([key, { label, unit }]) => {
      const card = metricTemplate.content.firstElementChild.cloneNode(true);
      card.querySelector(".plan-label").textContent = label;
      card.querySelector(".plan-total").textContent = `Факт за неделю: ${describeNutritionMetric(week[key], unit)}`;
      const average = averageCompleteNutrition(totals, key);
      const line = card.querySelector(".plan-average");
      line.hidden = false;
      line.textContent = average.value === null ? "Среднее: нет полных данных"
        : `Среднее: ${describeNutritionMetric({ total: average.value, demonstration: average.demonstration }, unit)} · дней в расчёте: ${average.dayCount}`;
      if (plan) {
        card.querySelector(".plan-goal").textContent = `План за неделю: ${describeNutritionMetric(plan.week[key], unit)}`;
      }
      return card;
    });
    byId("diary-week-metrics").replaceChildren(...stats);

    const calories = days.flatMap((day, index) =>
      [day.nutrition.kcal.total, plan?.days[index].nutrition.kcal.total]);
    const maximum = Math.max(0, ...calories.filter(validNutritionValue));
    const rows = days.map((day, index) => {
      const row = byId("diary-chart-day-template").content.firstElementChild.cloneNode(true);
      row.querySelector(".diary-chart-day").textContent = weekDays[index];
      const planned = plan?.days[index];
      const planNote = !planned ? "План недоступен" : planned.mealCount === 0 ? "Нет запланированных блюд"
        : planned.mealCount < mealTypes.length ? `${describeNutritionMetric(planned.nutrition.kcal, "ккал")} · неполный план` : null;
      const series = row.querySelector("div");
      series.append(
        compareRow("План", planned?.nutrition.kcal, planNote, maximum, true),
        compareRow("Факт", day.nutrition.kcal, day.entries.length ? null : "Нет записей", maximum, false),
      );
      return row;
    });
    byId("diary-week-chart").replaceChildren(...rows);
  }

  function render() {
    const date = selectedDate();
    const dates = weekDates(date);
    const recordedDates = [...new Set(entries.map((entry) => entry.date))].sort().reverse();
    history.replaceChildren(new Option(recordedDates.length ? "Выберите дату с записями" : "Записей пока нет", ""),
      ...recordedDates.map((key) => new Option(displayDate(key), key)));
    history.disabled = !recordedDates.length;
    history.value = recordedDates.includes(date) ? date : "";
    const days = dates.map((key) => {
      const dayEntries = entries.filter((entry) => entry.date === key);
      return { entries: dayEntries, nutrition: sumNutrition(dayEntries.map((entry) => entry.nutrition)) };
    });
    const index = dates.indexOf(date);
    const plan = dates.includes(today()) ? analyzePlannedNutrition(weekMenu, recipesById, mealTypes.length) : null;
    renderEntries(days[index].entries);
    renderDaily(days[index], plan?.days[index]);
    renderWeek(dates, days, plan);
    document.dispatchEvent(new CustomEvent("mealsmart:nutrition-day-updated", { detail: days[index] }));
  }

  function saveEntries(next) {
    if (!writeSettings(storageKey, next)) {
      return false;
    }
    entries = next;
    render();
    return true;
  }

  dateField.addEventListener("change", () => {
    status.textContent = "";
    if (!dateField.value || !dateField.validity.valid) {
      dateField.value = today();
      status.textContent = "Выберите сегодняшнюю или прошедшую дату.";
    }
    render();
  });
  history.addEventListener("change", () => {
    if (history.value) {
      dateField.value = history.value;
      status.textContent = "";
      render();
    }
  });
  add.addEventListener("click", () => openEditor());
  byId("diary-editor-cancel").addEventListener("click", () => editor.close());
  kind.addEventListener("change", updateEditorKind);
  item.addEventListener("change", updateQuantityLabel);
  form.addEventListener("input", () => { error.hidden = true; });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!editor.open || save.disabled) {
      return;
    }
    const amount = quantity.valueAsNumber;
    if (!Number.isFinite(amount) || amount <= 0 || quantity.validity.badInput) {
      reportError("Введите количество больше нуля.", quantity);
      return;
    }

    const recordKind = editEntry?.kind ?? kind.value;
    const data = recordKind === "manual" ? manualRecord(amount) : foodRecord(amount);
    if (!data) {
      return;
    }
    const id = editEntry?.id ?? data.id ?? `entry-${crypto.getRandomValues(new Uint32Array(4)).join("-")}`;
    if (!editEntry && entries.some((entry) => entry.id === id)) {
      reportError("Это блюдо уже записано. Измените количество порций в дневнике.", item);
      return;
    }
    const record = { ...data, id, kind: recordKind, date: editEntry?.date ?? selectedDate() };
    const next = editEntry ? entries.map((entry) => entry.id === id ? record : entry) : [...entries, record];
    if (saveEntries(next)) {
      editor.close();
      status.textContent = "Запись сохранена.";
      add.focus();
    } else {
      reportError("Запись не сохранена. Проверьте доступ к локальному хранилищу.", save);
    }
  });
  document.addEventListener("mealsmart:menu-updated", render);
  document.addEventListener("mealsmart:nutrition-goals-updated", (event) => {
    goals = event.detail;
    render();
  });
  render();
}
