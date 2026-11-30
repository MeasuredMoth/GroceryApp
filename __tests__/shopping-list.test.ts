// NEW: tests for the shopping list (data/recipe/shopping-list.ts). Every test in this file is new.
// Covers piece/gram/density conversion, pack learning, list generation,
// regeneration, changePack, finishTrip, revertTrip and the 24-hour limit.
// The test data (ingredients, meals, helpers) is defined in this file, there are no shared fixtures.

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
  canRevertTrip,
  changePack,
  convertFor,
  finishTrip,
  generateShoppingList,
  GenerateInput,
  getProgress,
  groupByAisle,
  preferredPack,
  PurchaseHistory,
  recordPurchase,
  revertTrip,
  setChecked,
  ShoppingList,
  TRIP_UNDO_HOURS,
} from "../data/recipe/shopping-list";
import {
  AISLE,
  IMPERIAL_UNITS as I,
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
const milk = createIngredient("Milk", [T.VOLUME], C.DAIRY, "milk", {
  aisle: AISLE.DAIRY,
});
// Flour: 0.5 g per ml, so volume and mass can be converted.
const flour = createIngredient("Flour", [T.MASS, T.VOLUME], C.GRAIN, "flour", {
  density: 0.5,
  aisle: AISLE.DRY_GOODS,
});
// Honey allows volume AND mass but has no density: cups can't be converted.
const honey = createIngredient("Honey", [T.MASS, T.VOLUME], C.OTHER, "honey");
const soap = createIngredient("Dish soap", [T.COUNT], C.OTHER, "soap");
const INGREDIENTS = [onion, pasta, salt, milk, flour, honey, soap];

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

/* ---------- Converting for one ingredient ---------- */

// NEW: converting an amount for ONE ingredient. Pieces <-> grams use its piece weight and
// volume <-> mass uses its density. It returns null when that data is missing.
describe("convertFor", () => {
  it("converts through the piece weight and the density", () => {
    expect(convertFor(onion, q(2, L.PIECE), M.GRAM)).toBe(300);
    expect(convertFor(onion, q(450, M.GRAM), L.PIECE)).toBe(3);
    expect(convertFor(flour, q(1, M.LITER), M.GRAM)).toBeCloseTo(500, 6);
    expect(convertFor(flour, q(1, I.CUP), M.GRAM)).toBeCloseTo(118.294, 2);
  });

  it("returns null without the data, and for a pinch", () => {
    expect(convertFor(pasta, q(1, L.PIECE), M.GRAM)).toBeNull(); // no piece weight
    expect(convertFor(honey, q(1, I.CUP), M.GRAM)).toBeNull(); // no density
    expect(convertFor(milk, q(100, M.GRAM), M.LITER)).toBeNull(); // no density
    expect(convertFor(salt, q(1, L.PINCH), M.GRAM)).toBeNull(); // a pinch has no weight
  });
});

/* ---------- Pack formats ---------- */

// NEW: which pack size the list assumes: the one bought most often, then the most recent,
// then the ingredient's default.
describe("preferredPack", () => {
  it("falls back to the default, prefers the most bought, and breaks ties by recency", () => {
    expect(str(preferredPack(pasta)!)).toBe("500 g");
    expect(preferredPack(onion)).toBeNull();

    const often: PurchaseHistory = {
      pasta: [
        { pack: q(500, M.GRAM), count: 5, lastBought: "2026-11-01" },
        { pack: q(1000, M.GRAM), count: 2, lastBought: "2026-11-20" },
      ],
    };
    expect(str(preferredPack(pasta, often)!)).toBe("500 g");

    const tie: PurchaseHistory = {
      pasta: [
        { pack: q(500, M.GRAM), count: 2, lastBought: "2026-11-01" },
        { pack: q(1000, M.GRAM), count: 2, lastBought: "2026-11-20" },
      ],
    };
    expect(str(preferredPack(pasta, tie)!)).toBe("1000 g");
  });
});

// NEW: learning the pack size the user bought, without changing the old history.
describe("recordPurchase", () => {
  it("adds a format, counts it again, and leaves the old history alone", () => {
    const first = recordPurchase({}, "pasta", q(500, M.GRAM), "2026-11-01");
    const second = recordPurchase(first, "pasta", q(500, M.GRAM), "2026-11-26");
    expect(second.pasta).toHaveLength(1);
    expect(second.pasta[0]).toMatchObject({
      count: 2,
      lastBought: "2026-11-26",
    });
    expect(first.pasta[0].count).toBe(1);
  });
});

/* ---------- Generating the list ---------- */

const baseInput = {
  startDate: DAY,
  days: 1,
  ingredients: INGREDIENTS,
  pantry: [],
  now: MORNING,
};
const gen = (input: Partial<GenerateInput> & Pick<GenerateInput, "plan">) =>
  generateShoppingList({ ...baseInput, ...input });
const find = (list: ShoppingList, id: string) =>
  list.items.find((i) => i.id === id);

// Lunch: 2 onions + 350 g pasta. Dinner: 100 g onion + 300 g pasta.
const lunch = meal(
  MT.LUNCH,
  "12:00",
  item("onion", 2, L.PIECE),
  item("pasta", 350, M.GRAM),
);
const dinner = meal(
  MT.DINNER,
  "19:00",
  item("onion", 100, M.GRAM),
  item("pasta", 300, M.GRAM),
);
const dayPlan = planWith(DAY, lunch, dinner);
const onePasta = planWith(
  DAY,
  meal(MT.LUNCH, "12:00", item("pasta", 350, M.GRAM)),
);

// NEW: the core of list generation: summing meals, converting units, subtracting the pantry,
// rounding up and buying whole packs.
describe("generateShoppingList: amounts", () => {
  it("adds up pieces and grams, rounds up in the shopping unit and remembers the meals", () => {
    const onions = find(gen({ plan: dayPlan }).list, "onion")!;
    expect(str(onions.needed)).toBe("400 g"); // 300 g + 100 g
    expect(str(onions.toBuy)).toBe("3 piece"); // 2.67 rounds up
    expect(str(onions.leftover!)).toBe("50 g"); // 3 x 150 - 400
    expect(onions.sources).toEqual([
      { date: "2026-11-26", mealId: lunch.id },
      { date: "2026-11-26", mealId: dinner.id },
    ]);
  });

  it("buys whole packs of a packaged item after subtracting the pantry", () => {
    const p = find(
      gen({ plan: dayPlan, pantry: [entry("pa", "pasta", 100, M.GRAM)] }).list,
      "pasta",
    )!;
    expect(str(p.needed)).toBe("550 g"); // 650 - 100
    expect(p.packs).toBe(2);
    expect(str(p.toBuy)).toBe("1000 g");
    expect(str(p.leftover!)).toBe("450 g");
  });

  it("leaves out what the pantry covers, even when it is kept in another unit", () => {
    expect(
      find(
        gen({ plan: dayPlan, pantry: [entry("pa", "pasta", 700, M.GRAM)] })
          .list,
        "pasta",
      ),
    ).toBeUndefined();
    expect(
      find(
        gen({ plan: dayPlan, pantry: [entry("pa", "pasta", 0.7, M.KILOGRAM)] })
          .list,
        "pasta",
      ),
    ).toBeUndefined();
  });

  it("ignores pantry entries that expire before the meal that needs them", () => {
    const expired = gen({
      plan: dayPlan,
      pantry: [entry("pa", "pasta", 500, M.GRAM, "2026-11-25")],
    }).list;
    expect(str(find(expired, "pasta")!.needed)).toBe("650 g");
    const fresh = gen({
      plan: dayPlan,
      pantry: [entry("pa", "pasta", 700, M.GRAM, "2026-11-26")],
    }).list;
    expect(find(fresh, "pasta")).toBeUndefined(); // expires the same day: still counts
  });

  it("uses the pack size the user usually buys", () => {
    const history: PurchaseHistory = {
      pasta: [{ pack: q(1000, M.GRAM), count: 2, lastBought: "2026-11-20" }],
    };
    const p = find(
      gen({
        plan: dayPlan,
        pantry: [entry("pa", "pasta", 100, M.GRAM)],
        history,
      }).list,
      "pasta",
    )!;
    expect(p.packs).toBe(1);
    expect(str(p.toBuy)).toBe("1000 g");
  });
});

// NEW: staples (salt, oil) are only listed when the pantry has none, and a pinch is "to taste"
// so it never reaches the list.
describe("generateShoppingList: staples and pinches", () => {
  it("lists a staple only when the pantry has none, even if it has less than needed", () => {
    const saltPlan = planWith(
      DAY,
      meal(MT.LUNCH, "12:00", item("salt", 5, M.GRAM)),
    );
    expect(find(gen({ plan: saltPlan }).list, "salt")).toBeDefined();
    expect(
      find(
        gen({ plan: saltPlan, pantry: [entry("s", "salt", 0, M.GRAM)] }).list,
        "salt",
      ),
    ).toBeDefined(); // emptied row
    expect(
      find(
        gen({ plan: saltPlan, pantry: [entry("s", "salt", 2, M.GRAM)] }).list,
        "salt",
      ),
    ).toBeUndefined(); // needs 5 g, has 2 g
  });

  it("ignores pinches without reporting them", () => {
    const plan = planWith(
      DAY,
      meal(MT.LUNCH, "12:00", item("salt", 1, L.PINCH)),
    );
    const { list, skipped } = gen({ plan });
    expect(list.items).toEqual([]);
    expect(skipped).toEqual([]);
  });
});

// NEW: which meals feed the list: not done ones, not past ones, and only within the chosen days.
describe("generateShoppingList: which meals count", () => {
  it("skips meals that are done, earlier today, or on a past day", () => {
    const done = gen({
      plan: dayPlan,
      isDone: (_d, m) => m.id === lunch.id,
    }).list;
    expect(str(find(done, "pasta")!.needed)).toBe("300 g");
    const afternoon = gen({
      plan: dayPlan,
      now: new Date(2026, 10, 26, 15, 0),
    }).list;
    expect(str(find(afternoon, "pasta")!.needed)).toBe("300 g"); // only the 19:00 dinner
    const tomorrow = gen({
      plan: dayPlan,
      now: new Date(2026, 10, 27, 8, 0),
    }).list;
    expect(tomorrow.items).toEqual([]);
  });

  it("covers exactly the requested number of days and stores the window", () => {
    const plan = planWith(
      NEXT_DAY,
      meal(MT.LUNCH, "12:00", item("soap", 1, L.PIECE)),
    );
    expect(gen({ plan, days: 1 }).list.items).toEqual([]);
    const two = gen({ plan, days: 2 }).list;
    expect(find(two, "soap")).toBeDefined();
    expect(two).toMatchObject({ startDate: "2026-11-26", days: 2 });
  });
});

// NEW: plan lines the list can't use are reported to the screen instead of being dropped silently.
describe("generateShoppingList: lines it can't use", () => {
  it("reports unknown ingredients and unconvertible units, each once", () => {
    const plan = planWith(
      DAY,
      meal(
        MT.LUNCH,
        "12:00",
        item("ghost", 1, M.GRAM),
        item("honey", 1, I.CUP),
        item("pasta", 100, M.GRAM),
      ),
      meal(MT.DINNER, "19:00", item("ghost", 2, M.GRAM)),
    );
    const { list, skipped } = gen({ plan });
    expect(skipped).toEqual([
      { ingredientId: "ghost", reason: "unknown-ingredient" },
      { ingredientId: "honey", reason: "cannot-convert" },
    ]);
    expect(list.items.map((i) => i.id)).toEqual(["pasta"]);
  });
});

// NEW: the plan can change mid-week, so regenerating must keep check marks, manual items and a
// pack size the user chose.
describe("generateShoppingList: regenerating keeps the user's work", () => {
  it("keeps an item checked while covered, and un-checks it when the plan needs more", () => {
    const checked = setChecked(gen({ plan: onePasta }).list, "pasta", true);
    expect(
      find(gen({ plan: onePasta, previous: checked }).list, "pasta"),
    ).toMatchObject({
      checked: true,
      checkedAmount: 500,
    });

    const bigger = planWith(
      DAY,
      meal(MT.LUNCH, "12:00", item("pasta", 700, M.GRAM)),
    );
    const p = find(gen({ plan: bigger, previous: checked }).list, "pasta")!;
    expect(p.checked).toBe(false);
    expect(p.checkedAmount).toBe(500); // what was already bought is remembered
    expect(str(p.toBuy)).toBe("1000 g");
  });

  it("keeps manual items and checked items the plan no longer needs, but drops unchecked ones", () => {
    const checked = setChecked(gen({ plan: dayPlan }).list, "pasta", true); // onion stays unchecked
    const previous = addManualItem(checked, "Toilet paper");
    const none = gen({ plan: createEmptyPlan(), previous }).list;
    expect(find(none, "pasta")).toBeDefined();
    expect(find(none, "onion")).toBeUndefined();
    expect(none.items.some((i) => i.label === "Toilet paper" && i.manual)).toBe(
      true,
    );
  });

  it("keeps a pack size the user changed", () => {
    const first = gen({ plan: onePasta }).list;
    const changed = changePack(find(first, "pasta")!, pasta, q(1000, M.GRAM))!;
    const again = find(
      gen({ plan: onePasta, previous: { ...first, items: [changed] } }).list,
      "pasta",
    )!;
    expect(str(again.pack!)).toBe("1000 g");
    expect(again.packLocked).toBe(true);
  });
});

/* ---------- Using the list ---------- */

// NEW: crossing items off and the numbers behind the progress bar.
describe("setChecked / getProgress", () => {
  it("checks and unchecks without changing the old list, and counts progress", () => {
    const list = gen({ plan: dayPlan }).list;
    const checked = setChecked(list, "pasta", true);
    expect(find(checked, "pasta")).toMatchObject({
      checked: true,
      checkedAmount: 1000,
    });
    expect(find(list, "pasta")!.checked).toBe(false);
    expect(
      find(setChecked(checked, "pasta", false), "pasta")!.checkedAmount,
    ).toBeUndefined();

    expect(getProgress(list)).toEqual({ checked: 0, total: 2, fraction: 0 });
    expect(getProgress(checked)).toEqual({
      checked: 1,
      total: 2,
      fraction: 0.5,
    });
    expect(getProgress({ ...list, items: [] }).fraction).toBe(0); // no division by zero
  });
});

// NEW: items added by hand, as free text or linked to an ingredient.
describe("addManualItem", () => {
  const empty: ShoppingList = { startDate: "2026-11-26", days: 7, items: [] };

  it("adds free text or an ingredient, and needs one of them", () => {
    const text = addManualItem(empty, "  Toilet paper ");
    expect(text.items[0]).toMatchObject({
      label: "Toilet paper",
      ingredientId: null,
      manual: true,
    });
    expect(str(text.items[0].toBuy)).toBe("1 piece");
    expect(empty.items).toHaveLength(0);

    const linked = addManualItem(empty, "", q(1, M.LITER), "milk");
    expect(linked.items[0].ingredientId).toBe("milk");
    expect(linked.items[0].label).toBeUndefined(); // the name comes from the ingredient

    expect(() => addManualItem(empty, "   ")).toThrow();
  });
});

// NEW: the categories of the list (store aisles).
describe("groupByAisle", () => {
  it("groups in a fixed aisle order, sorts by name and leaves out empty aisles", () => {
    let list: ShoppingList = { startDate: "2026-11-26", days: 7, items: [] };
    list = addManualItem(list, "", q(1, M.LITER), "milk"); // Dairy
    list = addManualItem(list, "", q(500, M.GRAM), "pasta"); // Dry goods
    list = addManualItem(list, "", q(1, L.PIECE), "onion"); // Produce
    list = addManualItem(list, "", q(300, M.GRAM), "flour"); // Dry goods
    list = addManualItem(list, "Toilet paper"); // no ingredient: Other

    const groups = groupByAisle(list, INGREDIENTS);
    expect(groups.map((g) => g.aisle)).toEqual([
      "Produce",
      "Dairy",
      "Dry goods",
      "Other",
    ]);
    expect(groups[2].items.map((i) => i.ingredientId)).toEqual([
      "flour",
      "pasta",
    ]);
  });
});

/* ---------- Changing a pack ---------- */

// NEW: the user bought a different pack size than assumed, so the packs are recalculated.
describe("changePack", () => {
  const generated = () =>
    find(
      gen({ plan: dayPlan, pantry: [entry("pa", "pasta", 100, M.GRAM)] }).list,
      "pasta",
    )!;

  it("recalculates the packs, keeps the check mark, and refuses unusable packs", () => {
    const changed = changePack(generated(), pasta, q(1000, M.GRAM))!;
    expect(changed).toMatchObject({ packs: 1, packLocked: true });
    expect(str(changed.leftover!)).toBe("450 g");

    const checked = { ...generated(), checked: true, checkedAmount: 1000 };
    const smaller = changePack(checked, pasta, q(250, M.GRAM))!;
    expect(smaller).toMatchObject({
      packs: 3,
      checked: true,
      checkedAmount: 750,
    }); // 550 g = 3 x 250 g

    expect(changePack(generated(), pasta, q(2, L.PIECE))).toBeNull(); // pasta has no piece weight
    expect(changePack(generated(), pasta, q(0, M.GRAM))).toBeNull();
    const manual = addManualItem(
      { startDate: "2026-11-26", days: 7, items: [] },
      "",
      q(500, M.GRAM),
      "pasta",
    ).items[0];
    expect(changePack(manual, pasta, q(1000, M.GRAM))).toBeNull();
  });
});

/* ---------- Finishing and undoing a trip ---------- */

const tripPantry = [entry("p1", "pasta", 100, M.GRAM)];

// A list with pasta (2 x 500 g) checked, milk and free-text checked, onion left unchecked.
function tripList() {
  let list = gen({ plan: dayPlan, pantry: tripPantry }).list;
  list = setChecked(list, "pasta", true);
  list = addManualItem(list, "", q(1, M.LITER), "milk");
  list = addManualItem(list, "Toilet paper");
  const milkId = list.items.find((i) => i.ingredientId === "milk")!.id;
  const paperId = list.items.find((i) => i.label === "Toilet paper")!.id;
  return setChecked(setChecked(list, milkId, true), paperId, true);
}

// NEW: ending a trip puts what was bought into the pantry, teaches the pack sizes, and records
// what it did so it can be undone.
describe("finishTrip", () => {
  it("fills the pantry, teaches the pack, keeps unchecked items and ignores free text", () => {
    const result = finishTrip(tripList(), tripPantry, INGREDIENTS, {}, DAY);
    expect(result.pantry.find((e) => e.id === "p1")!.quantity.amount).toBe(
      1100,
    ); // 100 + 2 x 500
    expect(
      str(result.pantry.find((e) => e.ingredientId === "milk")!.quantity),
    ).toBe("1 l");
    expect(result.pantry).toHaveLength(2); // nothing for the toilet paper
    expect(result.list.items.map((i) => i.id)).toEqual(["onion"]);
    expect(result.history.pasta[0]).toMatchObject({
      count: 1,
      lastBought: "2026-11-26",
    });
    expect(str(result.history.pasta[0].pack)).toBe("500 g");
  });

  it("records the trip and doesn't change what it was given", () => {
    const list = tripList();
    const { trip } = finishTrip(list, tripPantry, INGREDIENTS, {}, DAY);
    expect(trip.count).toBe(2);
    expect(trip.added.find((c) => c.ingredientId === "pasta")).toMatchObject({
      entryId: "p1",
      created: false,
    });
    expect(trip.added.find((c) => c.ingredientId === "milk")!.created).toBe(
      true,
    );
    expect(trip.list.items).toHaveLength(4); // the list as it was
    expect(pantryText(tripPantry)).toBe("p1=100 g");
    expect(list.items).toHaveLength(4);
  });
});

// NEW: undoing a trip reverses only what the trip itself did and keeps changes made since.
describe("revertTrip", () => {
  const finished = () =>
    finishTrip(tripList(), tripPantry, INGREDIENTS, {}, DAY);

  it("takes back what the trip added, restores the history and puts the items back", () => {
    const f = finished();
    const back = revertTrip(f.trip, f.pantry, INGREDIENTS, f.list);
    expect(pantryText(back.pantry)).toBe("p1=100 g"); // the milk row the trip created is gone
    expect(back.history).toEqual({});
    expect(back.list.items).toHaveLength(f.trip.list.items.length);
    expect(find(back.list, "pasta")!.checked).toBe(true);
  });

  it("keeps changes made after the trip and survives a deleted entry", () => {
    const f = finished();
    // A meal used 350 g of the bought pasta, an item was added, and the onion was checked
    const eaten = f.pantry.map((e) =>
      e.id === "p1" ? entry("p1", "pasta", 750, M.GRAM) : e,
    );
    const current = setChecked(
      addManualItem(f.list, "Batteries"),
      "onion",
      true,
    );
    const back = revertTrip(f.trip, eaten, INGREDIENTS, current);
    expect(back.pantry.find((e) => e.id === "p1")!.quantity.amount).toBe(0); // 750 - 1000, never below 0
    expect(back.list.items.some((i) => i.label === "Batteries")).toBe(true);
    expect(find(back.list, "onion")!.checked).toBe(true);

    const withoutPasta = f.pantry.filter((e) => e.id !== "p1");
    expect(
      revertTrip(f.trip, withoutPasta, INGREDIENTS, f.list).pantry,
    ).toEqual([]);
  });
});

// NEW: a trip can only be undone for a limited time (TRIP_UNDO_HOURS).
describe("canRevertTrip", () => {
  it("is true within the time limit and false otherwise", () => {
    const trip = finishTrip(tripList(), tripPantry, INGREDIENTS, {}, DAY).trip;
    const hours = (n: number) => new Date(DAY.getTime() + n * 3_600_000);
    expect(canRevertTrip(null)).toBe(false);
    expect(canRevertTrip(trip, hours(2))).toBe(true);
    expect(canRevertTrip(trip, hours(TRIP_UNDO_HOURS + 1))).toBe(false);
    expect(canRevertTrip(trip, hours(-1))).toBe(false); // in the future
    expect(canRevertTrip({ ...trip, finishedAt: "not a date" })).toBe(false);
  });
});
