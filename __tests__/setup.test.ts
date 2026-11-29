// Tests for the first-launch setup: the starter plan (data/recipe/starter-plan.ts)
// and the setup fields saved in app data (data/store/app-data.ts).

import { mealsFor } from "../data/recipe/meal-plan";
import {
  buildStarterPlan,
  candidateRecipes,
  countTemplateMeals,
  DEFAULT_PREFERENCES,
  isValidDisplayName,
  Preferences,
  recipeFitsDiet,
  starterMenu,
  unfilledMealTypes,
} from "../data/recipe/starter-plan";
import { createRecipe } from "../data/recipe/recipe";
import { createQuantity } from "../data/recipe/quantity";
import {
  createAppData,
  sanitizeAppData,
  serializeAppData,
} from "../data/store/app-data";
import {
  DIET,
  GOAL,
  LITERAL_UNIT,
  MEAL_TYPE,
  METRIC_UNIT,
  RECIPE_CATEGORY,
  WEEKDAYS,
} from "../data/util/types";
import { ingredients } from "../src/data/ingredientsData";
import { recipes } from "../src/data/recipesData";

const defaults = { ingredients, recipes };
const byId = (id: string) => recipes.find((r) => r.id === id)!;
const prefs = (p: Partial<Preferences> = {}): Preferences => ({
  ...DEFAULT_PREFERENCES,
  ...p,
});

/* ---------- Diets ---------- */

test("vegetarian refuses meat and fish but allows eggs and dairy.", () => {
  expect(recipeFitsDiet(byId("recipe-chicken-rice"), DIET.VEGETARIAN, ingredients)).toBe(false);
  expect(recipeFitsDiet(byId("recipe-tuna-pasta"), DIET.VEGETARIAN, ingredients)).toBe(false);
  expect(recipeFitsDiet(byId("recipe-scrambled-eggs"), DIET.VEGETARIAN, ingredients)).toBe(true);
});

test("vegan also refuses dairy, eggs and honey.", () => {
  expect(recipeFitsDiet(byId("recipe-scrambled-eggs"), DIET.VEGAN, ingredients)).toBe(false);
  expect(recipeFitsDiet(byId("recipe-chickpea-salad"), DIET.VEGAN, ingredients)).toBe(false); // feta
  expect(recipeFitsDiet(byId("recipe-banana-toast"), DIET.VEGAN, ingredients)).toBe(false); // honey
  expect(recipeFitsDiet(byId("recipe-pasta-pomodoro"), DIET.VEGAN, ingredients)).toBe(true);
});

test("keto refuses carbs and sugary items.", () => {
  expect(recipeFitsDiet(byId("recipe-tuna-pasta"), DIET.KETO, ingredients)).toBe(false);
  expect(recipeFitsDiet(byId("recipe-overnight-oats"), DIET.KETO, ingredients)).toBe(false);
  expect(recipeFitsDiet(byId("recipe-salmon-broccoli"), DIET.KETO, ingredients)).toBe(true);
});

test("no restriction allows everything.", () => {
  expect(recipes.every((r) => recipeFitsDiet(r, DIET.NONE, ingredients))).toBe(true);
});

test("every diet gets at least one starter recipe for every meal type.", () => {
  for (const diet of Object.values(DIET))
    for (const type of Object.values(MEAL_TYPE))
      expect(candidateRecipes(type, diet, recipes, ingredients).length).toBeGreaterThan(0);
});

test("desserts are never picked for a meal.", () => {
  const all = Object.values(MEAL_TYPE).flatMap((t) =>
    candidateRecipes(t, DIET.NONE, recipes, ingredients),
  );
  expect(all.some((r) => r.category === RECIPE_CATEGORY.DESSERT)).toBe(false);
});

/* ---------- Starter plan ---------- */

test("the starter plan has one meal per chosen type on every day, in time order.", () => {
  const plan = buildStarterPlan(
    prefs({ meals: [MEAL_TYPE.DINNER, MEAL_TYPE.BREAKFAST] }),
    recipes,
    ingredients,
  );
  for (const day of Object.values(WEEKDAYS)) {
    expect(plan.template[day].map((m) => m.type)).toEqual([
      MEAL_TYPE.BREAKFAST,
      MEAL_TYPE.DINNER,
    ]);
    expect(plan.template[day][0].time).toBe("08:00");
  }
  expect(countTemplateMeals(plan)).toBe(14);
  expect(Object.keys(plan.overrides)).toHaveLength(0);
});

test("recipes rotate so the week is not the same meal every day.", () => {
  const menu = starterMenu(prefs({ meals: [MEAL_TYPE.DINNER] }), recipes, ingredients);
  const names = new Set(Object.values(menu).map((d) => d[0].recipe.name));
  expect(names.size).toBeGreaterThan(1);
});

test("the starter plan only uses recipes that fit the diet.", () => {
  const menu = starterMenu(prefs({ diet: DIET.VEGAN, meals: Object.values(MEAL_TYPE) }), recipes, ingredients);
  for (const meals of Object.values(menu))
    for (const { recipe } of meals)
      expect(recipeFitsDiet(recipe, DIET.VEGAN, ingredients)).toBe(true);
});

test("the plan is visible through mealsFor on a real date.", () => {
  const plan = buildStarterPlan(prefs(), recipes, ingredients);
  const monday = new Date(2026, 10, 30); // a Monday
  expect(mealsFor(plan, monday).map((m) => m.type)).toEqual([
    MEAL_TYPE.BREAKFAST,
    MEAL_TYPE.LUNCH,
    MEAL_TYPE.DINNER,
  ]);
});

test("the goal scales grams and millilitres, never pieces.", () => {
  const only = createRecipe(
    "Test",
    [
      { ingredientId: "rice", quantity: createQuantity(100, METRIC_UNIT.GRAM) },
      { ingredientId: "eggs", quantity: createQuantity(2, LITERAL_UNIT.PIECE) },
    ],
    { category: RECIPE_CATEGORY.DINNER },
  );
  const items = (goal: GOAL) =>
    buildStarterPlan(prefs({ goal, meals: [MEAL_TYPE.DINNER] }), [only], ingredients)
      .template[WEEKDAYS.MONDAY][0].items;

  expect(items(GOAL.MAINTENANCE).map((i) => i.quantity.amount)).toEqual([100, 2]);
  expect(items(GOAL.MUSCLE_GAIN).map((i) => i.quantity.amount)).toEqual([125, 2]);
  expect(items(GOAL.WEIGHT_LOSS).map((i) => i.quantity.amount)).toEqual([85, 2]);
});

test("building the plan never changes the recipes it copies from.", () => {
  const before = JSON.stringify(recipes);
  buildStarterPlan(prefs({ goal: GOAL.MUSCLE_GAIN }), recipes, ingredients);
  expect(JSON.stringify(recipes)).toBe(before);
});

test("a meal type with no fitting recipe is left empty and reported.", () => {
  const breakfastOnly = recipes.filter((r) => r.category === RECIPE_CATEGORY.BREAKFAST);
  const p = prefs({ meals: [MEAL_TYPE.BREAKFAST, MEAL_TYPE.DINNER] });
  expect(unfilledMealTypes(p, breakfastOnly, ingredients)).toEqual([MEAL_TYPE.DINNER]);
  const plan = buildStarterPlan(p, breakfastOnly, ingredients);
  expect(plan.template[WEEKDAYS.FRIDAY].map((m) => m.type)).toEqual([MEAL_TYPE.BREAKFAST]);
});

/* ---------- Profile ---------- */

test("a display name needs a visible character and at most 30.", () => {
  expect(isValidDisplayName("Sam")).toBe(true);
  expect(isValidDisplayName("  Sam  ")).toBe(true);
  expect(isValidDisplayName("")).toBe(false);
  expect(isValidDisplayName("   ")).toBe(false);
  expect(isValidDisplayName("x".repeat(31))).toBe(false);
});

/* ---------- Saved data ---------- */

test("a new install starts with setup not done and no preferences.", () => {
  const data = createAppData(defaults);
  expect(data.setupComplete).toBe(false);
  expect(data.preferences).toBeNull();
});

test("files saved before setup existed open the setup once.", () => {
  const old = JSON.parse(serializeAppData(createAppData(defaults)));
  delete old.setupComplete;
  delete old.preferences;
  const loaded = sanitizeAppData(old, defaults);
  expect(loaded.setupComplete).toBe(false);
  expect(loaded.preferences).toBeNull();
});

test("setup and preferences survive a save and reload.", () => {
  const data = {
    ...createAppData(defaults),
    setupComplete: true,
    preferences: prefs({ goal: GOAL.MUSCLE_GAIN, diet: DIET.KETO, meals: [MEAL_TYPE.LUNCH] }),
  };
  const loaded = sanitizeAppData(JSON.parse(serializeAppData(data)), defaults);
  expect(loaded.setupComplete).toBe(true);
  expect(loaded.preferences).toEqual(data.preferences);
});

test("bad preferences fall back field by field, and no meals means none saved.", () => {
  const raw = (preferences: unknown) =>
    sanitizeAppData({ ...JSON.parse(serializeAppData(createAppData(defaults))), preferences }, defaults);

  expect(raw({ goal: "Bulk", diet: "Paleo", meals: ["Dinner", "Brunch"] }).preferences).toEqual({
    goal: GOAL.MAINTENANCE,
    diet: DIET.NONE,
    meals: [MEAL_TYPE.DINNER],
  });
  expect(raw({ goal: GOAL.WEIGHT_LOSS, meals: [] }).preferences).toBeNull();
  expect(raw("vegan").preferences).toBeNull();
});

test("only a real true marks setup as done.", () => {
  const base = JSON.parse(serializeAppData(createAppData(defaults)));
  expect(sanitizeAppData({ ...base, setupComplete: "yes" }, defaults).setupComplete).toBe(false);
  expect(sanitizeAppData({ ...base, setupComplete: true }, defaults).setupComplete).toBe(true);
});
