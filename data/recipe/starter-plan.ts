import { Ingredient } from "./ingredient";
import { createEmptyPlan, createMeal, Plan, PlanItem } from "./meal-plan";
import { createQuantity } from "./quantity";
import { Recipe, recipeToItems } from "./recipe";
import {
  DIET,
  GOAL,
  INGREDIENT_CATEGORY,
  LITERAL_UNIT,
  MEAL_TYPE,
  RECIPE_CATEGORY,
  WEEKDAYS,
} from "../util/types";

/*
 * Builds the first meal plan from what the user picked during setup.
 * Pure functions: nothing here touches storage or the UI.
 */

/** What the user picked in the setup flow. */
export interface Preferences {
  goal: GOAL;
  diet: DIET;
  /** Which meals they eat in a day. Never empty. */
  meals: MEAL_TYPE[];
}

export const DEFAULT_PREFERENCES: Preferences = {
  goal: GOAL.MAINTENANCE,
  diet: DIET.NONE,
  meals: [MEAL_TYPE.BREAKFAST, MEAL_TYPE.LUNCH, MEAL_TYPE.DINNER],
};

/** Time a starter meal gets. The user can change it later. */
export const STARTER_TIMES: Record<MEAL_TYPE, string> = {
  [MEAL_TYPE.BREAKFAST]: "08:00",
  [MEAL_TYPE.LUNCH]: "12:30",
  [MEAL_TYPE.SNACK]: "16:00",
  [MEAL_TYPE.DINNER]: "19:00",
};

/** Portion size per goal. Applied to weighed and measured amounts, never to whole pieces. */
export const GOAL_PORTION: Record<GOAL, number> = {
  [GOAL.WEIGHT_LOSS]: 0.85,
  [GOAL.MAINTENANCE]: 1,
  [GOAL.MUSCLE_GAIN]: 1.25,
};

/* ---------- Diets ---------- */

const MEAT_AND_FISH = new Set([
  "chicken-breast",
  "turkey-breast",
  "ground-beef",
  "salmon",
  "canned-tuna",
]);

// Not plant based, on top of meat, fish and anything in the dairy category
const OTHER_ANIMAL_PRODUCTS = new Set(["eggs", "honey", "protein-powder"]);

// High-carb items that aren't in the carb or grain category
const KETO_EXTRA_EXCLUDED = new Set([
  "banana",
  "sugar",
  "honey",
  "tomato-sauce",
  "granola",
]);

function ingredientFitsDiet(
  ingredientId: string,
  diet: DIET,
  byId: Map<string, Ingredient>,
): boolean {
  const category = byId.get(ingredientId)?.ingredientCategory;
  switch (diet) {
    case DIET.NONE:
      return true;
    case DIET.VEGETARIAN:
      return !MEAT_AND_FISH.has(ingredientId);
    case DIET.VEGAN:
      return (
        !MEAT_AND_FISH.has(ingredientId) &&
        !OTHER_ANIMAL_PRODUCTS.has(ingredientId) &&
        category !== INGREDIENT_CATEGORY.DAIRY
      );
    case DIET.KETO:
      return (
        !KETO_EXTRA_EXCLUDED.has(ingredientId) &&
        category !== INGREDIENT_CATEGORY.CARB &&
        category !== INGREDIENT_CATEGORY.GRAIN
      );
  }
}

/** True if every ingredient of the recipe is allowed by the diet. */
export function recipeFitsDiet(
  recipe: Recipe,
  diet: DIET,
  ingredients: Ingredient[],
): boolean {
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  return recipe.items.every((item) =>
    ingredientFitsDiet(item.ingredientId, diet, byId),
  );
}

/* ---------- Building the plan ---------- */

// MEAL_TYPE and RECIPE_CATEGORY share names, desserts are never a planned meal
const CATEGORY_FOR: Record<MEAL_TYPE, RECIPE_CATEGORY> = {
  [MEAL_TYPE.BREAKFAST]: RECIPE_CATEGORY.BREAKFAST,
  [MEAL_TYPE.LUNCH]: RECIPE_CATEGORY.LUNCH,
  [MEAL_TYPE.DINNER]: RECIPE_CATEGORY.DINNER,
  [MEAL_TYPE.SNACK]: RECIPE_CATEGORY.SNACK,
};

/** Scales grams and millilitres by the goal. Whole pieces (eggs, bread) stay as they are. */
function scaleForGoal(items: PlanItem[], goal: GOAL): PlanItem[] {
  const factor = GOAL_PORTION[goal];
  if (factor === 1) return items;
  return items.map((item) =>
    item.quantity.unit === LITERAL_UNIT.PIECE ||
    item.quantity.unit === LITERAL_UNIT.PINCH
      ? item
      : {
          ...item,
          quantity: createQuantity(
            Math.round(item.quantity.amount * factor),
            item.quantity.unit,
          ),
        },
  );
}

/** The recipes the starter plan can pick for a meal type, in a stable order. */
export function candidateRecipes(
  type: MEAL_TYPE,
  diet: DIET,
  recipes: Recipe[],
  ingredients: Ingredient[],
): Recipe[] {
  return recipes
    .filter(
      (r) =>
        r.category === CATEGORY_FOR[type] &&
        recipeFitsDiet(r, diet, ingredients),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

export interface StarterMeal {
  type: MEAL_TYPE;
  recipe: Recipe;
}

/**
 * Which recipe goes in each meal of the week, in meal-time order.
 * One meal for every chosen meal type on every day. Recipes rotate through the week so the
 * days differ. A meal type with no recipe that fits the diet is left out, for the user to fill in.
 */
export function starterMenu(
  prefs: Preferences,
  recipes: Recipe[],
  ingredients: Ingredient[],
): Record<WEEKDAYS, StarterMeal[]> {
  const days = Object.values(WEEKDAYS);
  const menu = {} as Record<WEEKDAYS, StarterMeal[]>;
  days.forEach((d) => (menu[d] = []));

  const types = Object.values(MEAL_TYPE)
    .filter((t) => prefs.meals.includes(t))
    .sort((a, b) => STARTER_TIMES[a].localeCompare(STARTER_TIMES[b]));

  types.forEach((type, typeIndex) => {
    const options = candidateRecipes(type, prefs.diet, recipes, ingredients);
    if (options.length === 0) return;
    days.forEach((day, dayIndex) => {
      // The type offset stops lunch and dinner from cycling in lockstep
      const recipe = options[(dayIndex + typeIndex) % options.length];
      menu[day].push({ type, recipe });
    });
  });
  return menu;
}

/** The starter menu as a weekly template. Each recipe is one serving, scaled by the goal. */
export function buildStarterPlan(
  prefs: Preferences,
  recipes: Recipe[],
  ingredients: Ingredient[],
): Plan {
  const plan = createEmptyPlan();
  const menu = starterMenu(prefs, recipes, ingredients);
  for (const day of Object.values(WEEKDAYS)) {
    plan.template[day] = menu[day].map(({ type, recipe }) =>
      createMeal(
        type,
        STARTER_TIMES[type],
        scaleForGoal(recipeToItems(recipe, 1), prefs.goal),
      ),
    );
  }
  return plan;
}

/** Meal types the starter plan can't fill with the chosen diet. Shown so the user knows. */
export function unfilledMealTypes(
  prefs: Preferences,
  recipes: Recipe[],
  ingredients: Ingredient[],
): MEAL_TYPE[] {
  return prefs.meals.filter(
    (t) => candidateRecipes(t, prefs.diet, recipes, ingredients).length === 0,
  );
}

/** How many meals the weekly template holds. */
export function countTemplateMeals(plan: Plan): number {
  return Object.values(plan.template).reduce((n, meals) => n + meals.length, 0);
}

/* ---------- Profile ---------- */

export const MAX_NAME_LENGTH = 30;

/** A name has at least one visible character and at most MAX_NAME_LENGTH. */
export function isValidDisplayName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_NAME_LENGTH;
}
