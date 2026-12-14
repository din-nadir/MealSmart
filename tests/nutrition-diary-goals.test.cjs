"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

class Element extends EventTarget {
  fields = new Map();
  attributes = new Map();
  children = [];
  value = "";
  validity = { valid: true, badInput: false };
  classList = { toggle() {} };
  disabled = false;
  open = false;

  get valueAsNumber() { return this.value === "" ? NaN : Number(this.value); }
  get content() { return { firstElementChild: new Element() }; }
  get childNodes() { return [...this.fields.values(), ...this.children]; }
  querySelector(key) {
    if (!this.fields.has(key)) this.fields.set(key, new Element());
    return this.fields.get(key);
  }
  cloneNode() { return new Element(); }
  setAttribute(key, value) { this.attributes.set(key, String(value)); }
  removeAttribute(key) { this.attributes.delete(key); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  focus() {}
  reset() {}
  showModal() { this.open = true; }
  close() { this.open = false; }
  fire(type) { this.dispatchEvent(new Event(type)); }
}

function loadDiary(storage) {
  const document = new Element();
  const field = (id) => document.querySelector(id);
  document.getElementById = field;
  document.createElement = () => new Element();
  const context = vm.createContext({
    document, CustomEvent, Option: class {},
    crypto: require("node:crypto").webcrypto,
    weekDays: Array.from({ length: 7 }, (_, day) => String(day)),
    weekMenu: Array(21).fill(null), mealTypes: ["breakfast", "lunch", "dinner"],
    recipesById: new Map(), recipes: [],
    readSettings: (key) => JSON.parse(storage.get(key) ?? "{}"),
    writeSettings: (key, value) => { storage.set(key, JSON.stringify(value)); return true; },
    formatProductAmount: (amount, unit) => `${amount} ${unit}`,
  });
  const source = (file) => readFileSync(path.join(__dirname, "..", file), "utf8");
  const script = source("script.js");
  const start = script.indexOf("const nutritionFormat");
  const displayHelpers = script.slice(start, script.indexOf("\n", script.indexOf("const nutritionPercentFormat", start))) +
    "\n" + script.slice(script.indexOf("function describeNutritionMetric"), script.indexOf("function createRecipeNutrition"));
  for (const code of [
    source("recipes.js"), source("nutrition.js"), displayHelpers,
    source("nutrition-goals.js"), source("nutrition-diary.js"),
  ]) vm.runInContext(code, context);
  return field;
}

test("all goal cards follow diary edits, selected dates and a fresh load from storage", () => {
  const storage = new Map([["mealsmart.nutritionGoals", JSON.stringify({
    kcal: 1800, protein: 100, fat: 50, carbs: 200,
  })]]);
  let field = loadDiary(storage);
  const cards = () => field("nutrition-goals-cards").children;
  const percentages = () => cards().map((card) => card.querySelector(".goal-progress").value);
  const texts = () => cards().map((card) => card.querySelector(".goal-consumption").textContent);
  const set = (id, value) => { field(id).value = String(value); };
  const submit = () => field("diary-editor-form").fire("submit");
  assert.ok(texts().every((text) => text === "Нет данных о потреблении"));

  field("diary-add").fire("click");
  set("diary-editor-kind", "manual");
  field("diary-editor-kind").fire("change");
  set("diary-editor-name", "Тестовая запись");
  set("diary-editor-unit", "г");
  for (const [key, value] of Object.entries({ kcal: 1500, protein: 75, fat: 0, carbs: 250 })) {
    const input = field("diary-editor-manual-fields").children
      .map((row) => row.querySelector("input")).find((input) => input.id === `diary-manual-${key}`);
    input.value = String(value);
  }
  submit();
  assert.deepEqual(percentages().map(Math.round), [83, 75, 0, 100]);
  assert.match(texts()[0], /83,3\s*%/);
  assert.match(texts()[3], /125\s*%/);

  field("diary-entries").children[0].querySelector(".diary-entry-edit").fire("click");
  const kcal = field("diary-editor-manual-fields").children[0].querySelector("input");
  kcal.value = "";
  submit();
  assert.match(texts()[0], /недостаточно данных/);
  assert.deepEqual(percentages(), [0, 75, 0, 100]);

  const today = field("diary-date").value;
  set("diary-date", "2000-01-01");
  field("diary-date").fire("change");
  assert.ok(texts().every((text) => text === "Нет данных о потреблении"));
  set("diary-history", today);
  field("diary-history").fire("change");
  assert.deepEqual(percentages(), [0, 75, 0, 100]);

  field = loadDiary(storage);
  assert.deepEqual(percentages(), [0, 75, 0, 100]);
  field("diary-entries").children[0].querySelector(".diary-entry-remove").fire("click");
  assert.deepEqual(percentages(), [0, 0, 0, 0]);
  assert.ok(texts().every((text) => text === "Нет данных о потреблении"));
});

test("diary displays the calculation limit and renders finite SVG widths", () => {
  const storage = new Map();
  const today = loadDiary(storage)("diary-date").value;
  const record = (id, kcal) => ({
    id, date: today, kind: "manual", name: "Тестовая запись", unit: "г", quantity: 1,
    nutrition: Object.fromEntries(Object.entries({ kcal, protein: 5, fat: 0, carbs: null })
      .map(([key, total]) => [key, { total, incomplete: total === null }])),
  });

  for (const [records, expectedWidth, expectedText] of [
    [[record("first", 1e308), record("second", 1e308)], "0", /предел расчёта/],
    [[record("first", 1e308)], "100", /ккал/],
    [[record("first", 0)], "0", /0 ккал/],
    [[record("first", "Infinity")], "0", /Нет данных/],
    [[], "0", /Нет записей/],
  ]) {
    storage.set("mealsmart.nutritionDiary", JSON.stringify(records));
    const field = loadDiary(storage);
    for (const id of ["diary-daily-metrics", "diary-week-metrics"]) {
      const text = field(id).children[0].querySelector(".plan-total").textContent;
      assert.doesNotMatch(text, /NaN|Infinity|∞/);
      if (records.length) assert.match(text, expectedText);
    }
    const chartRows = field("diary-week-chart").children;
    for (const row of chartRows) {
      const series = row.querySelector("div").children;
      for (const group of series) {
        const bar = group.children.find((element) => element.attributes.has("width"));
        assert.ok(["0", "100"].includes(bar.attributes.get("width")));
      }
    }
    const actual = chartRows[(new Date().getDay() + 6) % 7].querySelector("div").children[1];
    assert.match(actual.children[1].textContent, expectedText);
    assert.equal(actual.children[2].attributes.get("width"), expectedWidth);
  }
});
