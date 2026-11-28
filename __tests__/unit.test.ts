import { createQuantity } from "../data/recipe/quantity";
import {
  IMPERIAL_UNITS,
  LITERAL_UNIT,
  MEASUREMENT_SYSTEM,
  MEASUREMENT_TYPE,
  METRIC_UNIT,
} from "../data/util/types";
// NEW imports: canConvert, convertUnit
import {
  canConvert,
  convertUnit,
  formatQuantity,
  getMeasureTypeFromUnit,
  getPossibleUnitsFromType,
  getSystemFromUnit,
  isUnit,
  parseQuantity,
} from "../data/util/unit";

test("creating quantity from parseQuantity.", () => {
  expect(parseQuantity("10 g")?.amount).toBe(10);
  expect(parseQuantity("10 g")?.unit).toBe(METRIC_UNIT.GRAM);

  expect(parseQuantity("0.5 cup")?.amount).toBeCloseTo(0.5);
  expect(parseQuantity("0.5 cup")?.unit).toBe(IMPERIAL_UNITS.CUP);

  expect(parseQuantity("20 piece")?.amount).toBe(20);
  expect(parseQuantity("20 piece")?.unit).toBe(LITERAL_UNIT.PIECE);
});

test("test bad parse quantity.", () => {
  expect(parseQuantity("banana rama")).toBeNull();
  expect(() => parseQuantity("1000 beans")).toThrow(/system/);
});

test("Get measure type from quantity", () => {
  expect(getMeasureTypeFromUnit(LITERAL_UNIT.PINCH)).toStrictEqual([
    MEASUREMENT_TYPE.COUNT,
  ]);
  expect(getMeasureTypeFromUnit(METRIC_UNIT.GRAM)).toStrictEqual([
    MEASUREMENT_TYPE.MASS,
  ]);
  // CHANGED: a cup is a volume only. It used to be tagged as volume AND mass, which let
  // "1 cup" convert to grams with a made-up factor. Mass <-> volume now needs a density (per ingredient).
  expect(getMeasureTypeFromUnit(IMPERIAL_UNITS.CUP)).toStrictEqual([
    MEASUREMENT_TYPE.VOLUME,
  ]);
});

test("Test if string is a unit", () => {
  expect(isUnit("pinch")).toBeTruthy();
  expect(isUnit("g")).toBeTruthy();
  expect(isUnit("cup")).toBeTruthy();

  expect(isUnit("apple")).toBeFalsy();
  expect(isUnit("crabble")).toBeFalsy();
  expect(isUnit("")).toBeFalsy();
});

test("Test getting system from unit", () => {
  expect(getSystemFromUnit(LITERAL_UNIT.PIECE)).toBe(
    MEASUREMENT_SYSTEM.LITERAL,
  );
  expect(getSystemFromUnit(METRIC_UNIT.KILOLITER)).toBe(
    MEASUREMENT_SYSTEM.METRIC,
  );
  expect(getSystemFromUnit(IMPERIAL_UNITS.TABLESPOON)).toBe(
    MEASUREMENT_SYSTEM.IMPERIAL,
  );
});

test("Format quantity", () => {
  expect(formatQuantity(createQuantity(100, METRIC_UNIT.GRAM))).toBe("100 g");
  expect(formatQuantity(createQuantity(20, LITERAL_UNIT.PIECE))).toBe(
    "20 piece",
  );
  expect(formatQuantity(createQuantity(50, IMPERIAL_UNITS.CUP))).toBe("50 cup");
});
test("Units for an ingredient measured by mass and volume are listed once each", () => {
  const units = getPossibleUnitsFromType([
    MEASUREMENT_TYPE.MASS,
    MEASUREMENT_TYPE.VOLUME,
  ]);
  expect(new Set(units).size).toBe(units.length);
  expect(getPossibleUnitsFromType([MEASUREMENT_TYPE.VOLUME])).toEqual(
    expect.arrayContaining([
      METRIC_UNIT.LITER,
      METRIC_UNIT.MILILITER,
      METRIC_UNIT.KILOLITER,
    ]),
  );
  expect(getPossibleUnitsFromType([MEASUREMENT_TYPE.VOLUME])).not.toContain(
    METRIC_UNIT.GRAM,
  );
  expect(getPossibleUnitsFromType([MEASUREMENT_TYPE.VOLUME])).not.toContain(
    METRIC_UNIT.KILOGRAM,
  );
});

/* ============================== NEW TESTS ============================== */

// NEW: the imperial factors were wrong (a cup was 1/8 oz, a pound 1/16 oz) and on the wrong
// scale. A cup is about 237 ml, a tablespoon 14.8 ml, a pound about 454 g, and they agree with each other.
test("convertUnit uses the right metric and imperial factors.", () => {
  expect(convertUnit(METRIC_UNIT.KILOGRAM, METRIC_UNIT.GRAM, 2)).toBe(2000);
  expect(convertUnit(IMPERIAL_UNITS.CUP, METRIC_UNIT.MILILITER, 1)).toBeCloseTo(
    236.588,
    2,
  );
  expect(
    convertUnit(IMPERIAL_UNITS.TABLESPOON, METRIC_UNIT.MILILITER, 1),
  ).toBeCloseTo(14.787, 2);
  expect(convertUnit(IMPERIAL_UNITS.POUND, METRIC_UNIT.GRAM, 1)).toBeCloseTo(
    453.592,
    2,
  );
  expect(
    convertUnit(IMPERIAL_UNITS.CUP, IMPERIAL_UNITS.TABLESPOON, 1),
  ).toBeCloseTo(16, 1);
});

// NEW: mass <-> mass and volume <-> volume convert, across systems. Mass <-> volume is refused,
// because it needs an ingredient's density.
test("canConvert allows the same measurement type and refuses mass <-> volume.", () => {
  expect(canConvert(IMPERIAL_UNITS.POUND, METRIC_UNIT.GRAM)).toBe(true);
  expect(canConvert(IMPERIAL_UNITS.CUP, METRIC_UNIT.MILILITER)).toBe(true);
  expect(canConvert(IMPERIAL_UNITS.CUP, METRIC_UNIT.GRAM)).toBe(false);
  expect(canConvert(METRIC_UNIT.GRAM, METRIC_UNIT.LITER)).toBe(false);
});

// NEW: canConvert(piece, piece) used to be false, so two pantry rows of "3 pieces" never merged.
// A count unit converts to itself, never to another count unit or to a weight.
test("canConvert: a count unit only converts to itself.", () => {
  expect(canConvert(LITERAL_UNIT.PIECE, LITERAL_UNIT.PIECE)).toBe(true);
  expect(canConvert(LITERAL_UNIT.PIECE, LITERAL_UNIT.PINCH)).toBe(false);
  expect(canConvert(LITERAL_UNIT.PIECE, METRIC_UNIT.GRAM)).toBe(false);
});

// NEW: every unit has one type (the CHANGED test above covers the cup), and the units offered
// for a type don't leak units of another type.
test("tbsp is volume, oz is mass, and the unit lists don't mix.", () => {
  expect(getMeasureTypeFromUnit(IMPERIAL_UNITS.TABLESPOON)).toStrictEqual([
    MEASUREMENT_TYPE.VOLUME,
  ]);
  expect(getMeasureTypeFromUnit(IMPERIAL_UNITS.OUNCE)).toStrictEqual([
    MEASUREMENT_TYPE.MASS,
  ]);
  expect(getPossibleUnitsFromType([MEASUREMENT_TYPE.MASS])).not.toContain(
    IMPERIAL_UNITS.CUP,
  );
  expect(getPossibleUnitsFromType([MEASUREMENT_TYPE.VOLUME])).not.toContain(
    IMPERIAL_UNITS.OUNCE,
  );
});
