import { recipes } from './recipes.js'
import { budgetPriceCatalog } from './prices.js'

export const weekDays = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
export const mealLabels = { breakfast: "Завтрак", lunch: "Обед", dinner: "Ужин" };
export const mealTypes = Object.keys(mealLabels);
export const weekMealTypes = weekDays.flatMap(() => mealTypes);
export const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]));

export function matchesFoodPreferences(recipe, excludedIds, mode) {
  return (mode !== "meatless" || recipe.tags.includes("meatless")) &&
    !recipe.ingredients.some(({ productId }) => excludedIds.has(productId));
}

export function favoriteIngredientCount(recipe, favoriteIds) {
  return recipe.ingredients.filter(({ productId }) => favoriteIds.has(productId)).length;
}

export function getMealOptions(exclusions, settings) {
  const excludedIds = new Set(exclusions);
  const allowed = recipes.filter((recipe) => matchesFoodPreferences(recipe, excludedIds, settings.mode));

  return Object.fromEntries(mealTypes.map((type) => {
    const matching = allowed.filter((recipe) => recipe.mealTypes.includes(type));
    const eligible = matching.filter((recipe) => settings.maxTime === null || recipe.minutes <= settings.maxTime);
    return [type, { matching, eligible }];
  }));
}

export function mealRestrictionMessage({ matching, eligible }) {
  if (!matching.length) return 'Нет блюд с учётом исключений и режима питания.'
  if (!eligible.length) return 'Ни одно подходящее блюдо не укладывается в лимит времени.'
  return ''
}

export function ingredientQuantity(quantity, recipe, people) {
  return quantity * (people / recipe.baseServings);
}

export function addRecipeQuantities(quantities, recipe, people) {
  for (const { productId, quantity } of recipe.ingredients) {
    const previous = quantities.get(productId) ?? 0;
    quantities.set(productId, previous + ingredientQuantity(quantity, recipe, people));
  }
}

export function weekQuantities(entries, people, omittedIndex = -1) {
  const quantities = new Map();
  for (const [index, id] of entries.entries()) {
    if (id && index !== omittedIndex) {
      addRecipeQuantities(quantities, recipesById.get(id), people);
    }
  }
  return quantities;
}

function packageCost(productId, quantity) {
  const offer = budgetPriceCatalog.packages[productId];
  if (!offer || !Number.isFinite(offer.packageSize) || offer.packageSize <= 0 ||
      !Number.isFinite(offer.priceKzt) || offer.priceKzt <= 0) {
    return null;
  }
  return Math.ceil(quantity / offer.packageSize) * offer.priceKzt;
}

export function estimateWeek(quantities) {
  const missingIds = [];
  let total = 0;
  for (const [productId, quantity] of quantities) {
    const cost = packageCost(productId, quantity);
    if (cost === null) {
      missingIds.push(productId);
    } else {
      total += cost;
    }
  }
  return { total: missingIds.length ? null : total, missingIds };
}

export function recipeCostIncrease(quantities, recipe, people) {
  let increase = 0;
  for (const { productId, quantity } of recipe.ingredients) {
    const previous = quantities.get(productId) ?? 0;
    const currentCost = packageCost(productId, previous + ingredientQuantity(quantity, recipe, people));
    if (currentCost === null) {
      return null;
    }
    increase += currentCost - packageCost(productId, previous);
  }
  return increase;
}

function affordableBaseWeek(candidates, favoriteCounts, settings) {
  const { people, budget } = settings;
  // Leave room for later meals by first pricing a week that repeats one dish per meal type.
  const [breakfasts, lunches, dinners] = mealTypes.map((type) => candidates[type].length ? candidates[type] : [null]);
  let bestCost = Infinity;
  let bestTrio = null;

  for (const breakfast of breakfasts) {
    for (const lunch of lunches) {
      for (const dinner of dinners) {
        const trio = [breakfast, lunch, dinner];
        const quantities = new Map();
        for (const recipe of trio) {
          if (recipe) {
            addRecipeQuantities(quantities, recipe, people * weekDays.length);
          }
        }
        const { total } = estimateWeek(quantities);
        if (total !== null && total < bestCost) {
          bestCost = total;
          bestTrio = trio;
        }
      }
    }
  }

  if (!bestTrio) {
    return null;
  }
  let entries = weekDays.flatMap(() => bestTrio.map((recipe) => recipe?.id ?? null));

  // Mixing recipes can use partially filled packages that the repeated meals would leave over.
  while (bestCost > budget) {
    const cheaper = buildWeekMenu(candidates, favoriteCounts, { ...settings, budget: null }, entries, "economical");
    const { total } = estimateWeek(weekQuantities(cheaper, people));
    if (total === null || total >= bestCost) {
      return null;
    }
    entries = cheaper;
    bestCost = total;
  }

  return entries;
}

function modePriority(mode, recipe, uses, lastCategory, increase) {
  switch (mode) {
    case "balanced":
      return uses * 4 + Number(recipe.category === lastCategory) * 2;
    case "healthy":
      return Number(!recipe.tags.includes("healthy"));
    case "quick":
      return recipe.minutes;
    case "economical":
      return increase ?? Infinity;
    default:
      return 0;
  }
}

function buildWeekMenu(candidates, favoriteCounts, settings, baseWeek, mode) {
  const { budget, people } = settings;
  const entries = baseWeek ? [...baseWeek] : weekMealTypes.map(() => null);
  const chosenQuantities = new Map();
  const uses = new Map();
  let lastCategory = null;

  for (const [index, type] of weekMealTypes.entries()) {
    const available = baseWeek ? weekQuantities(entries, people, index) : chosenQuantities;
    const costBefore = budget === null ? null : estimateWeek(available).total;
    const ranked = [];

    for (const recipe of candidates[type]) {
      const increase = budget !== null || mode === "economical"
        ? recipeCostIncrease(available, recipe, people)
        : null;
      if (budget !== null && (costBefore === null || increase === null || costBefore + increase > budget)) {
        continue;
      }
      const repeats = uses.get(recipe.id) ?? 0;
      ranked.push({
        recipe,
        repeats,
        favorites: favoriteCounts.get(recipe.id),
        priority: modePriority(mode, recipe, repeats, lastCategory, increase),
      });
    }

    ranked.sort((left, right) => {
      if (left.priority !== right.priority) {
        return left.priority - right.priority;
      }
      return right.favorites - left.favorites || (mode === "unrestricted" ? 0 : left.repeats - right.repeats);
    });
    const choice = ranked[0];
    if (choice) {
      entries[index] = choice.recipe.id;
      uses.set(choice.recipe.id, choice.repeats + 1);
      lastCategory = choice.recipe.category;
      addRecipeQuantities(chosenQuantities, choice.recipe, people);
    }
  }

  return entries;
}

export function generateWeekMenu(options, favorites, settings) {
  const { budget, people, mode } = settings;
  const favoriteIds = new Set(favorites);
  const favoriteCounts = new Map(recipes.map((recipe) => [
    recipe.id,
    favoriteIngredientCount(recipe, favoriteIds),
  ]));
  const candidates = Object.fromEntries(mealTypes.map((type) => [
    type,
    options[type].eligible.filter((recipe) => budget === null || recipeCostIncrease(new Map(), recipe, people) !== null),
  ]));
  const base = budget === null ? null : affordableBaseWeek(candidates, favoriteCounts, settings);
  const entries = buildWeekMenu(candidates, favoriteCounts, settings, base, mode);
  if (budget === null || base || mode === "economical" || entries.every(Boolean)) {
    return entries;
  }

  const cheaper = buildWeekMenu(candidates, favoriteCounts, settings, null, "economical");
  return cheaper.filter(Boolean).length > entries.filter(Boolean).length ? cheaper : entries;
}
