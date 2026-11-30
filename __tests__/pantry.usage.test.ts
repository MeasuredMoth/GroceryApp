// NEW: tests for what happens to the pantry when a meal is ticked as eaten (data/recipe/pantry-usage.ts).
// Every test in this file is new. The test data is defined in this file, there are no shared fixtures.

import { createIngredient } from "../data/recipe/ingredient";
import { PantryEntry } from "../data/recipe/pantry";
import { consumeItems, restoreDeductions } from "../data/recipe/pantry-usage";
import { PlanItem } from "../data/recipe/meal-plan";
import { createQuantity, Quantity } from "../data/recipe/quantity";
import {
  AISLE,
  IMPERIAL_UNITS as I,
  INGREDIENT_CATEGORY as C,
  LITERAL_UNIT as L,
  MEASUREMENT_TYPE as T,
  METRIC_UNIT as M,
  UNITS,
} from "../data/util/types";

/* ---------- Test data (defined here, no shared fixtures) ---------- */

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
// Honey allows volume AND mass but has no density: cups can't be converted.
const honey = createIngredient("Honey", [T.MASS, T.VOLUME], C.OTHER, "honey");
const INGREDIENTS = [onion, pasta, salt, honey];

const item = (ingredientId: string, amount: number, unit: UNITS): PlanItem => ({
  ingredientId,
  quantity: q(amount, unit),
});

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

// Two pasta rows: A expires soon, B has no expiry date.
const A = () => entry("pa", "pasta", 100, M.GRAM, "2026-12-01");
const B = () => entry("pb", "pasta", 500, M.GRAM);

// NEW: ticking a meal as eaten takes its ingredients out of the pantry (soonest expiry first,
// never below 0).
describe("consumeItems", () => {
  it("uses the soonest expiry first, never goes below 0 and reports what it couldn't cover", () => {
    const { pantry, taken, missing } = consumeItems(
      [B(), A()],
      [item("pasta", 350, M.GRAM)],
      INGREDIENTS,
    );
    expect(pantryText(pantry)).toBe("pb=250 g, pa=0 g"); // the emptied row stays, as "out of stock"
    expect(taken.map((t) => `${t.entryId}:${str(t.quantity)}`)).toEqual([
      "pa:100 g",
      "pb:250 g",
    ]);
    expect(missing).toEqual([]);

    const short = consumeItems(
      [A()],
      [item("pasta", 350, M.GRAM)],
      INGREDIENTS,
    );
    expect(pantryText(short.pantry)).toBe("pa=0 g");
    expect(short.missing).toEqual(["pasta"]);
  });

  it("converts between pieces, grams and other units", () => {
    const pieces = consumeItems(
      [entry("o", "onion", 600, M.GRAM)],
      [item("onion", 2, L.PIECE)],
      INGREDIENTS,
    );
    expect(str(pieces.pantry[0].quantity)).toBe("300 g");
    const kilos = consumeItems(
      [entry("pk", "pasta", 1, M.KILOGRAM)],
      [item("pasta", 250, M.GRAM)],
      INGREDIENTS,
    );
    expect(str(kilos.pantry[0].quantity)).toBe("0.75 kg");
  });

  it("ignores pinches, unknown ingredients and units it can't convert, and doesn't change its input", () => {
    const pantry = [
      entry("s", "salt", 100, M.GRAM),
      entry("h", "honey", 100, M.GRAM),
    ];
    const result = consumeItems(
      pantry,
      [
        item("salt", 1, L.PINCH),
        item("ghost", 5, M.GRAM),
        item("honey", 1, I.CUP),
      ],
      INGREDIENTS,
    );
    expect(result.taken).toEqual([]);
    expect(pantryText(result.pantry)).toBe("s=100 g, h=100 g");
    expect(pantryText(pantry)).toBe("s=100 g, h=100 g");
  });
});

// NEW: un-ticking a meal puts back exactly what it took.
describe("restoreDeductions", () => {
  it("puts back exactly what was taken, into the same rows", () => {
    const { pantry, taken } = consumeItems(
      [A(), B()],
      [item("pasta", 350, M.GRAM)],
      INGREDIENTS,
    );
    expect(pantryText(restoreDeductions(pantry, taken, INGREDIENTS))).toBe(
      "pa=100 g, pb=500 g",
    );
  });

  it("re-creates a row that was deleted meanwhile, with its expiry date", () => {
    const { pantry, taken } = consumeItems(
      [A()],
      [item("pasta", 100, M.GRAM)],
      INGREDIENTS,
    );
    const restored = restoreDeductions(
      pantry.filter((e) => e.id !== "pa"),
      taken,
      INGREDIENTS,
    );
    expect(restored).toHaveLength(1);
    expect(restored[0].expiresOn).toBe("2026-12-01");
    expect(str(restored[0].quantity)).toBe("100 g");
  });
});
