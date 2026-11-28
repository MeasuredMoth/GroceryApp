// NEW: tests for saving, loading and ticking meals (data/store/app-data.ts), limited to what is new:
// the pantry update when a meal is ticked, and the new saved fields. Every test in this file is new.
// The test data is defined in this file, there are no shared fixtures.

import { createIngredient } from "../data/recipe/ingredient";
import {
  addMeal,
  createEmptyPlan,
  createMeal,
  Meal,
  Plan,
  PlanItem,
} from "../data/recipe/meal-plan";
import { PantryEntry } from "../data/recipe/pantry";
import { createQuantity, Quantity } from "../data/recipe/quantity";
import {
  addManualItem,
  changePack,
  finishTrip,
  generateShoppingList,
  setChecked,
} from "../data/recipe/shopping-list";
import {
  AppData,
  applyMealsDone,
  createAppData,
  doneKey,
  sanitizeAppData,
  serializeAppData,
} from "../data/store/app-data";
import {
  AISLE,
  INGREDIENT_CATEGORY as C,
  LITERAL_UNIT as L,
  MEAL_TYPE as MT,
  MEASUREMENT_TYPE as T,
  METRIC_UNIT as M,
  UNITS,
} from "../data/util/types";

/* ---------- Test data (defined here, no shared fixtures) ---------- */

// Thursday 26 Nov 2026, local time.
const DAY = new Date(2026, 10, 26);
const NEXT_DAY = new Date(2026, 10, 27);
const MORNING = new Date(2026, 10, 26, 8, 0);

const q = (amount: number, unit: UNITS): Quantity =>
  createQuantity(amount, unit);
// "500 g": compact text for asserting on quantities (they are class instances).
const str = (quantity: Quantity): string =>
  `${quantity.amount} ${quantity.unit}`;

// Onion: weighed or counted. One piece is 150 g, and it is listed in pieces.
const onion = createIngredient(
  "Onion",
  [T.MASS, T.COUNT],
  C.VEGETABLE,
  "onion",
  {
    pieceWeight: 150,
    shoppingUnit: L.PIECE,
    aisle: AISLE.PRODUCE,
  },
);
// Pasta: bought in 500 g packs.
const pasta = createIngredient("Pasta", [T.MASS], C.CARB, "pasta", {
  packaged: true,
  defaultPackSize: q(500, M.GRAM),
  aisle: AISLE.DRY_GOODS,
});
// Salt: a staple, only listed when the pantry has none.
const salt = createIngredient("Salt", [T.MASS], C.SEASONING, "salt", {
  staple: true,
  aisle: AISLE.SPICES,
});
const INGREDIENTS = [onion, pasta, salt];

const item = (ingredientId: string, amount: number, unit: UNITS): PlanItem => ({
  ingredientId,
  quantity: q(amount, unit),
});

const meal = (type: MT, time: string, ...items: PlanItem[]): Meal =>
  createMeal(type, time, items);

// A plan with the given meals, all on one date.
function planWith(date: Date, ...meals: Meal[]): Plan {
  return meals.reduce(
    (plan, m) => addMeal(plan, date, m, "day"),
    createEmptyPlan(),
  );
}

// A pantry row: entry("pa", "pasta", 100, M.GRAM, "2026-12-01").
const entry = (
  id: string,
  ingredientId: string,
  amount: number,
  unit: UNITS,
  expiresOn?: string,
): PantryEntry => ({ id, ingredientId, quantity: q(amount, unit), expiresOn });

// "pa=100 g, pb=500 g": a pantry as text, to keep assertions short.
const pantryText = (pantry: PantryEntry[]): string =>
  pantry
    .map((e) => `${e.id}=${e.quantity.amount} ${e.quantity.unit}`)
    .join(", ");

const defaults = { ingredients: [], recipes: [] };
const lunch = meal(
  MT.LUNCH,
  "12:00",
  item("onion", 2, L.PIECE),
  item("pasta", 350, M.GRAM),
);
const plan = planWith(DAY, lunch);

function baseData(): AppData {
  return {
    ...createAppData(defaults),
    ingredients: INGREDIENTS,
    plan,
    pantry: [
      entry("pa", "pasta", 100, M.GRAM, "2026-12-01"),
      entry("pb", "pasta", 500, M.GRAM),
      entry("o", "onion", 600, M.GRAM),
    ],
  };
}
const withChange = (data: AppData, change: Partial<AppData>): AppData => ({
  ...data,
  ...change,
});
// Like an app restart: written to text, read back and checked.
const roundTrip = (data: AppData) =>
  sanitizeAppData(JSON.parse(serializeAppData(data)), defaults, MORNING);

/* ---------- Ticking meals updates the pantry ---------- */

// NEW: ticking / un-ticking meals now also updates the pantry, and remembers what each meal took.
describe("applyMealsDone", () => {
  it("ticking takes the ingredients out once, un-ticking puts back exactly what was taken", () => {
    const data = baseData();
    const ticked = withChange(
      data,
      applyMealsDone(data, DAY, [lunch.id], true),
    );
    expect(pantryText(ticked.pantry)).toBe("pa=0 g, pb=250 g, o=300 g");
    expect(ticked.done[doneKey(DAY, lunch.id)]).toBe(true);

    const twice = withChange(
      ticked,
      applyMealsDone(ticked, DAY, [lunch.id], true),
    );
    expect(pantryText(twice.pantry)).toBe(pantryText(ticked.pantry)); // not taken twice

    const back = withChange(
      ticked,
      applyMealsDone(ticked, DAY, [lunch.id], false),
    );
    expect(pantryText(back.pantry)).toBe(pantryText(data.pantry));
    expect(back.consumed).toEqual({});
    expect(pantryText(data.pantry)).toBe("pa=100 g, pb=500 g, o=600 g"); // the input is untouched
  });

  it("restores nothing for a meal ticked before deductions existed or a meal that doesn't exist", () => {
    const old = withChange(baseData(), {
      done: { [doneKey(DAY, lunch.id)]: true },
    });
    expect(pantryText(applyMealsDone(old, DAY, [lunch.id], false).pantry)).toBe(
      pantryText(old.pantry),
    );
    expect(
      pantryText(
        applyMealsDone(baseData(), DAY, ["no-such-meal"], true).pantry,
      ),
    ).toBe(pantryText(baseData().pantry));
  });
});

/* ---------- Saving and loading ---------- */

// NEW: saving and loading the new fields (shopping list, pack history, consumption log, last trip,
// ingredient shopping data).
describe("serializeAppData / sanitizeAppData", () => {
  it("round-trips the new fields and rebuilds quantities as real quantities", () => {
    // A list with a pack the user changed and a manual item, a trip that was finished, and a ticked meal
    let data = baseData();
    data = withChange(data, applyMealsDone(data, DAY, [lunch.id], true));
    const generated = generateShoppingList({
      startDate: DAY,
      days: 1,
      ingredients: INGREDIENTS,
      pantry: data.pantry,
      now: MORNING,
      plan: planWith(DAY, meal(MT.DINNER, "19:00", item("pasta", 600, M.GRAM))),
    }).list;
    const locked = changePack(
      generated.items.find((i) => i.id === "pasta")!,
      pasta,
      q(1000, M.GRAM),
    )!;
    const list = addManualItem(
      { ...generated, items: [locked] },
      "Toilet paper",
    );
    const trip = finishTrip(
      setChecked(list, "pasta", true),
      data.pantry,
      INGREDIENTS,
      {},
      DAY,
    );
    data = withChange(data, {
      shoppingList: list,
      purchaseHistory: trip.history,
      lastTrip: trip.trip,
    });

    const loaded = roundTrip(data);
    expect(loaded.shoppingList).toEqual(JSON.parse(JSON.stringify(list)));
    expect(loaded.shoppingList!.items[0].packLocked).toBe(true);
    expect(loaded.consumed).toEqual(JSON.parse(JSON.stringify(data.consumed)));
    expect(loaded.lastTrip?.count).toBe(trip.trip.count);
    expect(Object.keys(loaded.purchaseHistory)).toEqual(["pasta"]);

    // Quantities come back with their methods (JSON alone would lose them)
    expect(typeof loaded.pantry[0].quantity.convertToUnit).toBe("function");
    expect(typeof loaded.shoppingList!.items[0].toBuy.convertToUnit).toBe(
      "function",
    );
    expect(typeof loaded.purchaseHistory.pasta[0].pack.convertToUnit).toBe(
      "function",
    );
    expect(typeof loaded.lastTrip!.added[0].quantity.convertToUnit).toBe(
      "function",
    );
  });

  it("keeps the shopping data of ingredients", () => {
    const loaded = roundTrip(baseData()).ingredients;
    expect(loaded.find((i) => i.id === "onion")).toMatchObject({
      pieceWeight: 150,
      shoppingUnit: "piece",
      aisle: "Produce",
    });
    expect(str(loaded.find((i) => i.id === "pasta")!.defaultPackSize!)).toBe(
      "500 g",
    );
    expect(loaded.find((i) => i.id === "salt")!.staple).toBe(true);
  });

  it("loads a file saved before the shopping list existed", () => {
    const old = JSON.parse(serializeAppData(createAppData(defaults)));
    for (const key of [
      "shoppingList",
      "purchaseHistory",
      "consumed",
      "lastTrip",
    ])
      delete old[key];
    const loaded = sanitizeAppData(old, defaults, MORNING);
    expect(loaded.shoppingList).toBeNull();
    expect(loaded.lastTrip).toBeNull();
    expect(loaded.purchaseHistory).toEqual({});
    expect(loaded.consumed).toEqual({});
  });
});

// NEW: a damaged entry in the saved file is dropped on its own, it never loses the rest.
describe("sanitizeAppData: bad entries are dropped one by one", () => {
  it("keeps the good data around the bad data", () => {
    const key = doneKey(DAY, lunch.id);
    const record = [
      {
        entryId: "pa",
        ingredientId: "pasta",
        quantity: { amount: 100, unit: "g" },
      },
    ];
    const goodItem = {
      id: "pasta",
      ingredientId: "pasta",
      needed: { amount: 500, unit: "g" },
      toBuy: { amount: 500, unit: "g" },
      sources: [],
      checked: false,
      manual: false,
    };
    const raw = {
      // one shopping item has an unknown unit, and the day count is invalid
      shoppingList: {
        startDate: "2026-11-26",
        days: 0,
        items: [
          goodItem,
          { ...goodItem, id: "x", toBuy: { amount: 1, unit: "bananas" } },
        ],
      },
      // one pack format has a count of 0
      purchaseHistory: {
        pasta: [
          {
            pack: { amount: 500, unit: "g" },
            count: 2,
            lastBought: "2026-11-20",
          },
          {
            pack: { amount: 500, unit: "g" },
            count: 0,
            lastBought: "2026-11-20",
          },
        ],
      },
      // an ingredient with unusable shopping data, which must not cost us the ingredient
      ingredients: [
        {
          id: "x",
          name: "Thing",
          allowedUnits: ["mass"],
          ingredientCategory: "Other",
          pieceWeight: -5,
          aisle: "Nowhere",
          shoppingUnit: "pinch",
        },
      ],
      // a meal that is still ticked, and one that isn't
      done: { [key]: true },
      consumed: { [key]: record, "2026-11-25:other-meal": record },
      lastTrip: { finishedAt: "never", list: null },
    };
    const loaded = sanitizeAppData(raw, defaults, MORNING);

    expect(loaded.shoppingList!.items.map((i) => i.id)).toEqual(["pasta"]);
    expect(loaded.shoppingList!.days).toBe(7);
    expect(loaded.purchaseHistory.pasta).toHaveLength(1);
    expect(loaded.ingredients[0].name).toBe("Thing");
    expect(loaded.ingredients[0].pieceWeight).toBeUndefined();
    expect(loaded.ingredients[0].aisle).toBeUndefined();
    expect(loaded.ingredients[0].shoppingUnit).toBeUndefined();
    expect(Object.keys(loaded.consumed)).toEqual([key]); // the record of a meal that isn't ticked is dropped
    expect(loaded.lastTrip).toBeNull();
  });
});
