import { createIngredient, Ingredient } from "../data/recipe/ingredient";
import {
  METRIC_UNIT,
  INGREDIENT_CATEGORY,
  MEASUREMENT_TYPE,
} from "../data/util/types";
// NEW imports (for the tests at the bottom)
import {
  ingredientIssues,
  isQuantityAllowed,
  isValidQuantity,
} from "../data/recipe/ingredient";
import { createQuantity } from "../data/recipe/quantity";
import { AISLE, IMPERIAL_UNITS, LITERAL_UNIT } from "../data/util/types";

test("Creating ingredient.", () => {
  let ingredient: Ingredient = createIngredient(
    "Flour",
    [MEASUREMENT_TYPE.MASS],
    INGREDIENT_CATEGORY.CARB,
  );

  expect(ingredient.name).toBe("Flour");
  expect(ingredient.allowedUnits).toStrictEqual([MEASUREMENT_TYPE.MASS]);
  expect(ingredient.ingredientCategory).toBe(INGREDIENT_CATEGORY.CARB);
});

test("createIngredient parameter check.", () => {
  expect(() =>
    createIngredient("   ", [MEASUREMENT_TYPE.MASS], INGREDIENT_CATEGORY.CARB),
  ).toThrow(/name/);
  expect(() => createIngredient("Flour", [], INGREDIENT_CATEGORY.CARB)).toThrow(
    /allowed unit/,
  );
});

/*
Redone when reimplementing json

test("Getting JSON back from Ingredient", () => {
    let ingredient = new Ingredient("Flour");

    let jsonCompare = {
        "quantity": ingredient.getQuantity(),
        "system": ingredient.getSystem(),
        "type": ingredient.getType()
    }

    let data = ingredient.getJSON();

    expect(JSON.parse(data)).toStrictEqual(jsonCompare);
})
*/

/* ============================== NEW TESTS ============================== */

// NEW test data, kept in this file. Onion: weighed or counted, one piece is 150 g.
// Pasta: bought in 500 g packs. Salt: a staple.
const q = createQuantity;
const onion = createIngredient(
  "Onion",
  [MEASUREMENT_TYPE.MASS, MEASUREMENT_TYPE.COUNT],
  INGREDIENT_CATEGORY.VEGETABLE,
  "onion",
  {
    pieceWeight: 150,
    shoppingUnit: LITERAL_UNIT.PIECE,
    aisle: AISLE.PRODUCE,
  },
);
const pasta = createIngredient(
  "Pasta",
  [MEASUREMENT_TYPE.MASS],
  INGREDIENT_CATEGORY.CARB,
  "pasta",
  {
    packaged: true,
    defaultPackSize: q(500, METRIC_UNIT.GRAM),
    aisle: AISLE.DRY_GOODS,
  },
);
const salt = createIngredient(
  "Salt",
  [MEASUREMENT_TYPE.MASS],
  INGREDIENT_CATEGORY.SEASONING,
  "salt",
  {
    staple: true,
    aisle: AISLE.SPICES,
  },
);

// NEW: createIngredient used to validate `trimmed` but store the untrimmed `name`. Without an id
// one is made from the trimmed name.
test("createIngredient stores the trimmed name and a given or generated id.", () => {
  const given = createIngredient(
    "  Tofu  ",
    [MEASUREMENT_TYPE.MASS],
    INGREDIENT_CATEGORY.PROTEIN,
    "tofu",
  );
  expect(given.name).toBe("Tofu");
  expect(given.id).toBe("tofu");
  expect(
    createIngredient(
      " Tofu ",
      [MEASUREMENT_TYPE.MASS],
      INGREDIENT_CATEGORY.PROTEIN,
    ).id.startsWith("Tofu-"),
  ).toBe(true);
});

// NEW: the optional shopping fields (5th argument) are stored as given, and stay empty when not
// given, so ingredients saved before the shopping list existed still work. A piece weight or
// density is used as a divisor, so it must be positive.
test("createIngredient keeps the shopping data and validates it.", () => {
  expect(onion.pieceWeight).toBe(150);
  expect(onion.aisle).toBe(AISLE.PRODUCE);
  expect(pasta.defaultPackSize?.amount).toBe(500);
  expect(salt.staple).toBe(true);
  expect(
    createIngredient(
      "Tofu",
      [MEASUREMENT_TYPE.MASS],
      INGREDIENT_CATEGORY.PROTEIN,
    ).pieceWeight,
  ).toBeUndefined();
  expect(() =>
    createIngredient(
      "X",
      [MEASUREMENT_TYPE.MASS, MEASUREMENT_TYPE.COUNT],
      INGREDIENT_CATEGORY.OTHER,
      "x",
      { pieceWeight: 0 },
    ),
  ).toThrow(/pieceWeight/);
});

// NEW: a unit is valid when its measurement type is one the ingredient allows.
test("isValidQuantity and isQuantityAllowed.", () => {
  expect(isValidQuantity(pasta, q(1, IMPERIAL_UNITS.POUND))).toBe(true);
  expect(isValidQuantity(pasta, q(1, IMPERIAL_UNITS.CUP))).toBe(false);
  expect(isValidQuantity(onion, q(2, LITERAL_UNIT.PIECE))).toBe(true);
  expect(isQuantityAllowed(pasta, q(0, METRIC_UNIT.GRAM))).toBe(false); // needs a positive amount
});

// NEW: ingredientIssues lists missing data that would stop the shopping list from converting or
// packing an ingredient. Meant to be run over the built-in ingredient database.
test("ingredientIssues flags missing piece weight, density and pack, and nothing else.", () => {
  const noWeight = createIngredient(
    "Carrot",
    [MEASUREMENT_TYPE.MASS, MEASUREMENT_TYPE.COUNT],
    INGREDIENT_CATEGORY.VEGETABLE,
    "carrot",
  );
  const noDensity = createIngredient(
    "Honey",
    [MEASUREMENT_TYPE.MASS, MEASUREMENT_TYPE.VOLUME],
    INGREDIENT_CATEGORY.OTHER,
    "honey",
  );
  const noPack = createIngredient(
    "Rice",
    [MEASUREMENT_TYPE.MASS],
    INGREDIENT_CATEGORY.GRAIN,
    "rice",
    { packaged: true },
  );
  expect(ingredientIssues(noWeight)).toEqual([
    expect.stringContaining("pieceWeight"),
  ]);
  expect(ingredientIssues(noDensity)).toEqual([
    expect.stringContaining("density"),
  ]);
  expect(ingredientIssues(noPack)).toEqual([
    expect.stringContaining("defaultPackSize"),
  ]);
  expect(ingredientIssues(onion)).toEqual([]);
  expect(
    ingredientIssues(
      createIngredient(
        "Milk",
        [MEASUREMENT_TYPE.VOLUME],
        INGREDIENT_CATEGORY.DAIRY,
        "milk",
      ),
    ),
  ).toEqual([]);
});
