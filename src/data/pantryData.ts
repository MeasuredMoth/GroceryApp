import { ingredients } from "./ingredientsData";
import { createPantryEntry, PantryEntry } from "../../data/recipe/pantry";
import { createQuantity } from "../../data/recipe/quantity";
import { toDateKey } from "../../data/util/util";
import {
  IMPERIAL_UNITS,
  LITERAL_UNIT,
  METRIC_UNIT,
  UNITS,
} from "../../data/util/types";

function daysFromNow(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

// expiresInDays: negative = already expired, 0 = today, undefined = never expires
type Sample = {
  id: string;
  amount: number;
  unit: UNITS;
  expiresInDays?: number;
};

const G = METRIC_UNIT.GRAM;
const KG = METRIC_UNIT.KILOGRAM;
const ML = METRIC_UNIT.MILILITER;
const L = METRIC_UNIT.LITER;
const PC = LITERAL_UNIT.PIECE;

const SAMPLES: Sample[] = [
  // ---- Your original entries ----
  { id: "salmon", amount: 300, unit: G, expiresInDays: 2 },
  { id: "lettuce", amount: 160, unit: G, expiresInDays: 1 },
  { id: "greek-yogurt", amount: 250, unit: G, expiresInDays: 3 },
  { id: "rice", amount: 1200, unit: G },
  { id: "eggs", amount: 4, unit: PC, expiresInDays: 10 },
  { id: "broccoli", amount: 200, unit: G, expiresInDays: 5 },
  { id: "pasta", amount: 500, unit: G },
  { id: "milk", amount: 1, unit: L, expiresInDays: 6 },
  { id: "banana", amount: 0, unit: PC },
  { id: "pumpkin", amount: 4, unit: IMPERIAL_UNITS.POUND },

  // ---- Expiry corner cases ----
  { id: "spinach", amount: 120, unit: G, expiresInDays: -3 }, // expired
  { id: "mushrooms", amount: 250, unit: G, expiresInDays: -1 }, // expired yesterday
  { id: "chicken-breast", amount: 600, unit: G, expiresInDays: 0 }, // expires today
  { id: "ground-beef", amount: 450, unit: G, expiresInDays: 1 }, // tomorrow
  { id: "cottage-cheese", amount: 200, unit: G, expiresInDays: 3 }, // exactly on the "soon" limit
  { id: "mozzarella", amount: 125, unit: G, expiresInDays: 4 }, // just outside the limit
  { id: "bacon", amount: 150, unit: G, expiresInDays: 7 },
  { id: "butter", amount: 250, unit: G, expiresInDays: 30 },
  { id: "tofu", amount: 400, unit: G, expiresInDays: 14 },
  { id: "honey", amount: 350, unit: G, expiresInDays: 730 }, // far in the future

  // ---- Out of stock ----
  { id: "bread", amount: 0, unit: PC, expiresInDays: 2 }, // out, with an expiry that must not count
  { id: "cheese", amount: 0, unit: G, expiresInDays: -5 }, // out and expired
  { id: "tomato-sauce", amount: 0, unit: G }, // out, no expiry

  // ---- Same ingredient twice (different batches) ----
  { id: "milk", amount: 0.5, unit: L, expiresInDays: 1 },
  { id: "eggs", amount: 6, unit: PC, expiresInDays: 21 },

  // ---- Both counted and weighed (ingredient allows mass and count) ----
  { id: "avocado", amount: 2, unit: PC, expiresInDays: 3 },
  { id: "apple", amount: 600, unit: G, expiresInDays: 12 },
  { id: "tomato", amount: 5, unit: PC, expiresInDays: 4 },
  { id: "onion", amount: 1.5, unit: KG },

  // ---- Unit and size variety ----
  { id: "flour", amount: 10, unit: KG }, // large amount
  { id: "sugar", amount: 2.5, unit: KG },
  { id: "oats", amount: 750, unit: G },
  { id: "olive-oil", amount: 750, unit: ML },
  { id: "soy-sauce", amount: 150, unit: ML, expiresInDays: 180 },
  { id: "coconut-milk", amount: 0.4, unit: L, expiresInDays: 60 }, // decimal
  { id: "salt", amount: 1, unit: KG },
  { id: "black-pepper", amount: 5, unit: G }, // very small amount
  { id: "paprika", amount: 30, unit: G, expiresInDays: 365 },
  { id: "cinnamon", amount: 1, unit: IMPERIAL_UNITS.OUNCE },
  { id: "potatoes", amount: 3, unit: IMPERIAL_UNITS.POUND },
  { id: "carrots", amount: 0.8, unit: KG, expiresInDays: 9 },

  // ---- Everyday stock for the demo ----
  { id: "lentils", amount: 500, unit: G },
  { id: "chickpeas", amount: 400, unit: G, expiresInDays: 400 },
  { id: "canned-tuna", amount: 320, unit: G, expiresInDays: 500 },
  { id: "peanut-butter", amount: 340, unit: G, expiresInDays: 120 },
  { id: "garlic", amount: 6, unit: PC, expiresInDays: 20 },
  { id: "lemon", amount: 3, unit: PC, expiresInDays: 8 },
  { id: "blueberries", amount: 125, unit: G, expiresInDays: 2 },
  { id: "almonds", amount: 200, unit: G, expiresInDays: 150 },

  // ---- Out-of-stock row next to an in-stock row of the same ingredient ----
  // Adding butter in the app should refill the empty row, not add a third one
  { id: "butter", amount: 0, unit: G },
  { id: "rice", amount: 0, unit: G, expiresInDays: -20 }, // empty, expired, next to the 1200 g batch

  // ---- Same ingredient, different units and batches ----
  { id: "olive-oil", amount: 1, unit: IMPERIAL_UNITS.CUP, expiresInDays: 90 },
  {
    id: "coconut-milk",
    amount: 1.5,
    unit: IMPERIAL_UNITS.CUP,
    expiresInDays: 45,
  },
  { id: "flour", amount: 2, unit: IMPERIAL_UNITS.POUND, expiresInDays: 200 }, // second batch, other unit

  // ---- Tiny and boundary amounts ----
  { id: "cumin", amount: 0.5, unit: G }, // below 1 g
  { id: "basil", amount: 0.01, unit: G, expiresInDays: 0 }, // almost empty and expires today
];

export const pantry: PantryEntry[] = SAMPLES.flatMap((s) => {
  const ingredient = ingredients.find((i) => i.id === s.id);
  const knownIds = new Set(ingredients.map((i) => i.id));
  SAMPLES.forEach((s) => {
    if (!knownIds.has(s.id))
      console.warn(`pantryData: "${s.id}" is not in ingredientsData`);
  });
  if (!ingredient) {
    console.warn(`pantryData: unknown ingredient "${s.id}", sample skipped`);
    return [];
  }
  try {
    return [
      createPantryEntry(
        ingredient,
        createQuantity(s.amount, s.unit),
        s.expiresInDays !== undefined
          ? daysFromNow(s.expiresInDays)
          : undefined,
      ),
    ];
  } catch (e) {
    // e.g. a unit the ingredient doesn't allow. Skip it instead of crashing at startup.
    console.warn(`pantryData: sample "${s.id}" skipped`, e);
    return [];
  }
});
