import {
  createQuantity,
  ImperialQuantity,
  LiteralQuantity,
  MetricQuantity,
  Quantity,
} from "../data/recipe/quantity";
import {
  IMPERIAL_UNITS,
  LITERAL_UNIT,
  MEASUREMENT_SYSTEM,
  METRIC_UNIT,
} from "../data/util/types";

test("Create quantity.", () => {
  let quantity: Quantity = createQuantity(100, METRIC_UNIT.GRAM);

  expect(quantity.amount).toBe(100);
  expect(quantity.system).toBe(MEASUREMENT_SYSTEM.METRIC);
  expect(quantity.unit).toBe(METRIC_UNIT.GRAM);
});

test("createQuantity parameter checks.", () => {
  expect(() => createQuantity(-1, METRIC_UNIT.GRAM)).toThrow(/amount/);
  expect(() =>
    createQuantity(Number.POSITIVE_INFINITY, METRIC_UNIT.GRAM),
  ).toThrow(/finite quantity/);
});

test("createQuantity test correct class.", () => {
  expect(createQuantity(1, METRIC_UNIT.GRAM)).toBeInstanceOf(MetricQuantity);
  expect(createQuantity(1, IMPERIAL_UNITS.CUP)).toBeInstanceOf(
    ImperialQuantity,
  );
  expect(createQuantity(1, LITERAL_UNIT.PIECE)).toBeInstanceOf(LiteralQuantity);
});

test("converting metric to other systems.", () => {
  let metricQuantity: MetricQuantity = createQuantity(
    1000,
    METRIC_UNIT.GRAM,
  ) as MetricQuantity;

  expect(metricQuantity.convertToUnit(METRIC_UNIT.KILOGRAM).amount).toBe(1);
  // CHANGED: this used to convert 1000 g to teaspoons (about 211.64). Grams are a mass and
  // teaspoons a volume, so that needs an ingredient's density and is now refused.
  expect(() => metricQuantity.convertToUnit(IMPERIAL_UNITS.TEASPOON)).toThrow(
    /convert/,
  );
  // CHANGED (replaces the line above): metric mass to imperial mass does convert.
  expect(metricQuantity.convertToUnit(IMPERIAL_UNITS.OUNCE).amount).toBeCloseTo(
    35.27,
    1,
  );
  expect(() => metricQuantity.convertToUnit(LITERAL_UNIT.PIECE)).toThrow(
    /convert/,
  );
});

test("converting imperial to other systems.", () => {
  let imperialQuantity: ImperialQuantity = createQuantity(
    10,
    IMPERIAL_UNITS.CUP,
  ) as ImperialQuantity;

  // CHANGED: this used to convert 10 cups to milligrams (35436.9), which is volume -> mass.
  // Now refused. A cup converts to a volume instead (about 2365.88 ml).
  expect(() => imperialQuantity.convertToUnit(METRIC_UNIT.MILLIGRAM)).toThrow(
    /convert/,
  );
  expect(
    imperialQuantity.convertToUnit(METRIC_UNIT.MILILITER).amount,
  ).toBeCloseTo(2365.88, 1);
  // CHANGED: this used to expect 2.5 tablespoons, because the cup factor was inverted
  // (a cup was 1/8 oz). A cup is 16 tablespoons, so 10 cups are 160.
  expect(
    imperialQuantity.convertToUnit(IMPERIAL_UNITS.TABLESPOON).amount,
  ).toBeCloseTo(160, 1);
  expect(() => imperialQuantity.convertToUnit(LITERAL_UNIT.PINCH)).toThrow(
    /convert/,
  );
});

test("converting literal to other systems.", () => {
  let literalQuantity: LiteralQuantity = createQuantity(
    100,
    LITERAL_UNIT.PIECE,
  ) as LiteralQuantity;

  expect(() => literalQuantity.convertToUnit(METRIC_UNIT.GRAM).amount).toThrow(
    /convert/,
  );
  expect(
    () => literalQuantity.convertToUnit(IMPERIAL_UNITS.TABLESPOON).amount,
  ).toThrow(/convert/);
  // CHANGED: this used to expect 100 pieces to become 100 pinches (1:1). A piece and a pinch
  // are different things, so it is now refused. A piece still converts to a piece (see below).
  expect(() => literalQuantity.convertToUnit(LITERAL_UNIT.PINCH)).toThrow(
    /convert/,
  );
});

/* ============================== NEW TESTS ============================== */

// NEW: 0 is allowed because the pantry uses it for "out of stock".
test("createQuantity allows 0.", () => {
  expect(createQuantity(0, METRIC_UNIT.GRAM).amount).toBe(0);
});

// NEW: a piece converts to a piece and keeps its amount (before, two pantry rows of pieces
// could never merge).
test("a piece converts to a piece.", () => {
  const converted = createQuantity(3, LITERAL_UNIT.PIECE).convertToUnit(
    LITERAL_UNIT.PIECE,
  );
  expect(converted?.amount).toBe(3);
  expect(converted?.unit).toBe(LITERAL_UNIT.PIECE);
});

// NEW: documents why loading rebuilds quantities. A quantity is a class, so after
// JSON.stringify/parse it keeps its data but loses its methods (loading is tested in app-data.test.ts).
test("a quantity loses its methods after a JSON round trip.", () => {
  const loaded = JSON.parse(
    JSON.stringify(createQuantity(80, METRIC_UNIT.GRAM)),
  );
  expect(loaded.amount).toBe(80);
  expect(loaded.convertToUnit).toBeUndefined();
});
