// //covers piece/gram/density conversion, pack learning, list generation,
// //regeneration, changePack, finishTrip, revertTrip and the 24-hour limit

// import {
//   MEAL_TYPE as MT,
//   IMPERIAL_UNITS as I,
//   LITERAL_UNIT as L,
//   METRIC_UNIT as M,
// } from "../data/util/types";
// import {
//   addManualItem,
//   baseUnitOf,
//   canRevertTrip,
//   changePack,
//   convertFor,
//   finishTrip,
//   generateShoppingList,
//   GenerateInput,
//   getProgress,
//   groupByAisle,
//   preferredPack,
//   PurchaseHistory,
//   recordPurchase,
//   revertTrip,
//   setChecked,
//   ShoppingList,
//   TRIP_UNDO_HOURS,
// } from "../data/recipe/shopping-list";
// import { createIngredient } from "../data/recipe/ingredient";
// import {
//   INGREDIENT_CATEGORY as C,
//   MEASUREMENT_TYPE as T,
// } from "../data/util/types";
// import {
//   DAY,
//   entry,
//   flour,
//   honey,
//   INGREDIENTS,
//   item,
//   meal,
//   milk,
//   MORNING,
//   NEXT_DAY,
//   onion,
//   pasta,
//   pantryText,
//   planWith,
//   q,
//   salt,
//   soap,
//   str,
// } from "../testing/fixtures";
// import { createEmptyPlan } from "../data/recipe/meal-plan";

// /* ---------- Converting for one ingredient ---------- */

// describe("baseUnitOf", () => {
//   it("is grams for anything that can be weighed, liters for volume only, pieces for count only", () => {
//     expect(baseUnitOf(onion)).toBe(M.GRAM);
//     expect(baseUnitOf(milk)).toBe(M.LITER);
//     expect(baseUnitOf(soap)).toBe(L.PIECE);
//   });
// });

// describe("convertFor", () => {
//   it("converts pieces and grams through the piece weight", () => {
//     expect(convertFor(onion, q(2, L.PIECE), M.GRAM)).toBe(300);
//     expect(convertFor(onion, q(450, M.GRAM), L.PIECE)).toBe(3);
//     expect(convertFor(onion, q(0.5, M.KILOGRAM), M.GRAM)).toBe(500);
//   });

//   it("converts volume and mass through the density", () => {
//     expect(convertFor(flour, q(1, M.LITER), M.GRAM)).toBeCloseTo(500, 6);
//     expect(convertFor(flour, q(250, M.GRAM), M.LITER)).toBeCloseTo(0.5, 6);
//     expect(convertFor(flour, q(1, I.CUP), M.GRAM)).toBeCloseTo(118.294, 2);
//   });

//   it("returns the amount unchanged for the same unit", () => {
//     expect(convertFor(pasta, q(7, M.GRAM), M.GRAM)).toBe(7);
//   });

//   it("returns null when the ingredient lacks the data", () => {
//     expect(convertFor(pasta, q(1, L.PIECE), M.GRAM)).toBeNull(); // no piece weight
//     expect(convertFor(honey, q(1, I.CUP), M.GRAM)).toBeNull(); // no density
//     expect(convertFor(milk, q(100, M.GRAM), M.LITER)).toBeNull(); // no density
//   });

//   it("returns null for a pinch, which has no weight", () => {
//     expect(convertFor(salt, q(1, L.PINCH), M.GRAM)).toBeNull();
//   });
// });

// /* ---------- Pack formats ---------- */

// describe("preferredPack", () => {
//   it("falls back to the ingredient's default, then to nothing", () => {
//     expect(str(preferredPack(pasta)!)).toBe("500 g");
//     expect(preferredPack(onion)).toBeNull();
//   });

//   it("prefers the format bought most often", () => {
//     const history: PurchaseHistory = {
//       pasta: [
//         { pack: q(500, M.GRAM), count: 5, lastBought: "2026-11-01" },
//         { pack: q(1000, M.GRAM), count: 2, lastBought: "2026-11-20" },
//       ],
//     };
//     expect(str(preferredPack(pasta, history)!)).toBe("500 g");
//   });

//   it("breaks a tie with the most recent purchase", () => {
//     const history: PurchaseHistory = {
//       pasta: [
//         { pack: q(500, M.GRAM), count: 2, lastBought: "2026-11-01" },
//         { pack: q(1000, M.GRAM), count: 2, lastBought: "2026-11-20" },
//       ],
//     };
//     expect(str(preferredPack(pasta, history)!)).toBe("1000 g");
//   });
// });

// describe("recordPurchase", () => {
//   it("adds a new format with a count of 1", () => {
//     const next = recordPurchase({}, "pasta", q(1000, M.GRAM), "2026-11-26");
//     expect(next.pasta).toHaveLength(1);
//     expect(next.pasta[0]).toMatchObject({ count: 1, lastBought: "2026-11-26" });
//   });

//   it("counts the same format again and updates its date", () => {
//     let history = recordPurchase({}, "pasta", q(500, M.GRAM), "2026-11-01");
//     history = recordPurchase(history, "pasta", q(500, M.GRAM), "2026-11-26");
//     expect(history.pasta).toHaveLength(1);
//     expect(history.pasta[0]).toMatchObject({
//       count: 2,
//       lastBought: "2026-11-26",
//     });
//   });

//   it("does not change the history it was given", () => {
//     const before: PurchaseHistory = {
//       pasta: [{ pack: q(500, M.GRAM), count: 1, lastBought: "2026-11-01" }],
//     };
//     recordPurchase(before, "pasta", q(500, M.GRAM), "2026-11-26");
//     expect(before.pasta[0].count).toBe(1);
//   });
// });

// /* ---------- Generating the list ---------- */

// const baseInput = {
//   startDate: DAY,
//   days: 1,
//   ingredients: INGREDIENTS,
//   pantry: [],
//   now: MORNING,
// };
// const gen = (input: Partial<GenerateInput> & Pick<GenerateInput, "plan">) =>
//   generateShoppingList({ ...baseInput, ...input });
// const find = (list: ShoppingList, id: string) =>
//   list.items.find((i) => i.id === id);

// // Lunch: 2 onions + 350 g pasta. Dinner: 100 g onion + 300 g pasta.
// const lunch = meal(
//   MT.LUNCH,
//   "12:00",
//   item("onion", 2, L.PIECE),
//   item("pasta", 350, M.GRAM),
// );
// const dinner = meal(
//   MT.DINNER,
//   "19:00",
//   item("onion", 100, M.GRAM),
//   item("pasta", 300, M.GRAM),
// );
// const dayPlan = planWith(DAY, lunch, dinner);

// describe("generateShoppingList: amounts", () => {
//   it("adds up pieces and grams of the same ingredient and rounds up in the shopping unit", () => {
//     const { list } = gen({ plan: dayPlan });
//     const onions = find(list, "onion")!;
//     expect(str(onions.needed)).toBe("400 g"); // 300 g + 100 g
//     expect(str(onions.toBuy)).toBe("3 piece"); // 2.67 rounds up
//     expect(str(onions.leftover!)).toBe("50 g"); // 3 x 150 - 400
//   });

//   it("buys whole packs of a packaged item, after subtracting the pantry", () => {
//     const { list } = gen({
//       plan: dayPlan,
//       pantry: [entry("pa", "pasta", 100, M.GRAM)],
//     });
//     const p = find(list, "pasta")!;
//     expect(str(p.needed)).toBe("550 g"); // 650 - 100
//     expect(p.packs).toBe(2);
//     expect(str(p.pack!)).toBe("500 g");
//     expect(str(p.toBuy)).toBe("1000 g");
//     expect(str(p.leftover!)).toBe("450 g");
//   });

//   it("leaves out what the pantry already covers", () => {
//     const { list } = gen({
//       plan: dayPlan,
//       pantry: [entry("pa", "pasta", 700, M.GRAM)],
//     });
//     expect(find(list, "pasta")).toBeUndefined();
//     expect(find(list, "onion")).toBeDefined();
//   });

//   it("counts a pantry amount kept in another unit", () => {
//     const { list } = gen({
//       plan: dayPlan,
//       pantry: [entry("pa", "pasta", 0.7, M.KILOGRAM)],
//     });
//     expect(find(list, "pasta")).toBeUndefined();
//   });

//   it("does not count pantry entries that expire before the meal that needs them", () => {
//     const { list } = gen({
//       plan: dayPlan,
//       pantry: [entry("pa", "pasta", 500, M.GRAM, "2026-11-25")],
//     });
//     expect(str(find(list, "pasta")!.needed)).toBe("650 g");
//   });

//   it("counts an entry that expires on or after the day it is needed", () => {
//     const { list } = gen({
//       plan: dayPlan,
//       pantry: [entry("pa", "pasta", 700, M.GRAM, "2026-11-26")],
//     });
//     expect(find(list, "pasta")).toBeUndefined();
//   });

//   it("uses the pack size the user usually buys", () => {
//     const history: PurchaseHistory = {
//       pasta: [{ pack: q(1000, M.GRAM), count: 2, lastBought: "2026-11-20" }],
//     };
//     const { list } = gen({
//       plan: dayPlan,
//       pantry: [entry("pa", "pasta", 100, M.GRAM)],
//       history,
//     });
//     const p = find(list, "pasta")!;
//     expect(p.packs).toBe(1);
//     expect(str(p.toBuy)).toBe("1000 g");
//     expect(str(p.leftover!)).toBe("450 g");
//   });

//   it("remembers which meals need an item", () => {
//     const { list } = gen({ plan: dayPlan });
//     const onions = find(list, "onion")!;
//     expect(onions.sources).toEqual([
//       { date: "2026-11-26", mealId: lunch.id },
//       { date: "2026-11-26", mealId: dinner.id },
//     ]);
//   });
// });

// describe("generateShoppingList: staples and pinches", () => {
//   const saltPlan = planWith(
//     DAY,
//     meal(MT.LUNCH, "12:00", item("salt", 5, M.GRAM)),
//   );

//   it("lists a staple only when the pantry has none", () => {
//     expect(find(gen({ plan: saltPlan }).list, "salt")).toBeDefined();
//     expect(
//       find(
//         gen({ plan: saltPlan, pantry: [entry("s", "salt", 500, M.GRAM)] }).list,
//         "salt",
//       ),
//     ).toBeUndefined();
//   });

//   it("does not list a staple when the pantry has some, even less than the meals need", () => {
//     const { list } = gen({
//       plan: saltPlan,
//       pantry: [entry("s", "salt", 2, M.GRAM)],
//     }); // needs 5 g, has 2 g
//     expect(find(list, "salt")).toBeUndefined();
//   });

//   it("treats an emptied pantry row as none", () => {
//     expect(
//       find(
//         gen({ plan: saltPlan, pantry: [entry("s", "salt", 0, M.GRAM)] }).list,
//         "salt",
//       ),
//     ).toBeDefined();
//   });

//   it("ignores pinches without reporting them", () => {
//     const plan = planWith(
//       DAY,
//       meal(MT.LUNCH, "12:00", item("salt", 1, L.PINCH)),
//     );
//     const { list, skipped } = gen({ plan });
//     expect(list.items).toEqual([]);
//     expect(skipped).toEqual([]);
//   });
// });

// describe("generateShoppingList: which meals count", () => {
//   it("skips meals that are done", () => {
//     const { list } = gen({
//       plan: dayPlan,
//       isDone: (_d, m) => m.id === lunch.id,
//     });
//     expect(str(find(list, "onion")!.needed)).toBe("100 g");
//     expect(str(find(list, "pasta")!.needed)).toBe("300 g");
//   });

//   it("skips meals earlier today", () => {
//     const { list } = gen({ plan: dayPlan, now: new Date(2026, 10, 26, 15, 0) });
//     expect(str(find(list, "pasta")!.needed)).toBe("300 g"); // only the 19:00 dinner
//   });

//   it("skips days that are already past", () => {
//     const { list } = gen({ plan: dayPlan, now: new Date(2026, 10, 27, 8, 0) });
//     expect(list.items).toEqual([]);
//   });

//   it("covers exactly the requested number of days", () => {
//     const plan = planWith(
//       NEXT_DAY,
//       meal(MT.LUNCH, "12:00", item("soap", 1, L.PIECE)),
//     );
//     expect(gen({ plan, days: 1 }).list.items).toEqual([]);
//     expect(find(gen({ plan, days: 2 }).list, "soap")).toBeDefined();
//   });

//   it("returns an empty list for an empty plan", () => {
//     expect(gen({ plan: createEmptyPlan() }).list.items).toEqual([]);
//   });

//   it("stores the window it covered", () => {
//     const { list } = gen({ plan: dayPlan, days: 3 });
//     expect(list.startDate).toBe("2026-11-26");
//     expect(list.days).toBe(3);
//   });
// });

// describe("generateShoppingList: lines it can't use", () => {
//   it("reports unknown ingredients and unconvertible units instead of dropping them silently", () => {
//     const plan = planWith(
//       DAY,
//       meal(
//         MT.LUNCH,
//         "12:00",
//         item("ghost", 1, M.GRAM),
//         item("honey", 1, I.CUP),
//         item("pasta", 100, M.GRAM),
//       ),
//     );
//     const { list, skipped } = gen({ plan });
//     expect(skipped).toEqual([
//       { ingredientId: "ghost", reason: "unknown-ingredient" },
//       { ingredientId: "honey", reason: "cannot-convert" },
//     ]);
//     expect(list.items.map((i) => i.id)).toEqual(["pasta"]);
//   });

//   it("reports the same problem once", () => {
//     const plan = planWith(
//       DAY,
//       meal(MT.LUNCH, "12:00", item("ghost", 1, M.GRAM)),
//       meal(MT.DINNER, "19:00", item("ghost", 2, M.GRAM)),
//     );
//     expect(gen({ plan }).skipped).toHaveLength(1);
//   });
// });

// describe("generateShoppingList: regenerating keeps the user's work", () => {
//   const onePasta = planWith(
//     DAY,
//     meal(MT.LUNCH, "12:00", item("pasta", 350, M.GRAM)),
//   );

//   it("keeps an item checked while the new need is still covered", () => {
//     const first = gen({ plan: onePasta }).list;
//     const checked = setChecked(first, "pasta", true);
//     const again = gen({ plan: onePasta, previous: checked }).list;
//     expect(find(again, "pasta")).toMatchObject({
//       checked: true,
//       checkedAmount: 500,
//     });
//   });

//   it("un-checks an item when the plan now needs more, and remembers what was bought", () => {
//     const checked = setChecked(gen({ plan: onePasta }).list, "pasta", true);
//     const bigger = planWith(
//       DAY,
//       meal(MT.LUNCH, "12:00", item("pasta", 700, M.GRAM)),
//     );
//     const p = find(gen({ plan: bigger, previous: checked }).list, "pasta")!;
//     expect(p.checked).toBe(false);
//     expect(p.checkedAmount).toBe(500);
//     expect(str(p.toBuy)).toBe("1000 g");
//   });

//   it("keeps a checked item the plan no longer needs, but drops an unchecked one", () => {
//     const first = gen({ plan: dayPlan }).list;
//     const previous = setChecked(first, "pasta", true); // onion stays unchecked
//     const none = gen({ plan: createEmptyPlan(), previous }).list;
//     expect(find(none, "pasta")).toBeDefined();
//     expect(find(none, "onion")).toBeUndefined();
//   });

//   it("keeps manual items", () => {
//     const withManual = addManualItem(
//       gen({ plan: onePasta }).list,
//       "Toilet paper",
//     );
//     const again = gen({ plan: onePasta, previous: withManual }).list;
//     expect(
//       again.items.some((i) => i.label === "Toilet paper" && i.manual),
//     ).toBe(true);
//   });

//   it("keeps a pack size the user changed", () => {
//     const first = gen({ plan: onePasta }).list;
//     const changed = changePack(find(first, "pasta")!, pasta, q(1000, M.GRAM))!;
//     const previous = { ...first, items: [changed] };
//     const again = find(gen({ plan: onePasta, previous }).list, "pasta")!;
//     expect(str(again.pack!)).toBe("1000 g");
//     expect(again.packLocked).toBe(true);
//   });
// });

// /* ---------- Using the list ---------- */

// describe("setChecked / getProgress", () => {
//   const list = gen({ plan: dayPlan }).list;

//   it("checks an item and remembers the amount, without changing the old list", () => {
//     const next = setChecked(list, "pasta", true);
//     expect(find(next, "pasta")).toMatchObject({
//       checked: true,
//       checkedAmount: 1000,
//     });
//     expect(find(list, "pasta")!.checked).toBe(false);
//   });

//   it("clears the remembered amount when unchecking", () => {
//     const next = setChecked(setChecked(list, "pasta", true), "pasta", false);
//     expect(find(next, "pasta")).toMatchObject({
//       checked: false,
//       checkedAmount: undefined,
//     });
//   });

//   it("counts progress", () => {
//     expect(getProgress(list)).toEqual({ checked: 0, total: 2, fraction: 0 });
//     expect(getProgress(setChecked(list, "pasta", true))).toEqual({
//       checked: 1,
//       total: 2,
//       fraction: 0.5,
//     });
//   });

//   it("has no progress for an empty list", () => {
//     expect(getProgress({ ...list, items: [] })).toEqual({
//       checked: 0,
//       total: 0,
//       fraction: 0,
//     });
//   });
// });

// describe("addManualItem", () => {
//   const empty: ShoppingList = { startDate: "2026-11-26", days: 7, items: [] };

//   it("adds a free-text item worth one piece", () => {
//     const next = addManualItem(empty, "  Toilet paper ");
//     expect(next.items).toHaveLength(1);
//     expect(next.items[0]).toMatchObject({
//       label: "Toilet paper",
//       ingredientId: null,
//       manual: true,
//       checked: false,
//     });
//     expect(str(next.items[0].toBuy)).toBe("1 piece");
//     expect(empty.items).toHaveLength(0);
//   });

//   it("links an ingredient without a label, so its name always comes from the ingredient", () => {
//     const next = addManualItem(empty, "", q(1, M.LITER), "milk");
//     expect(next.items[0].ingredientId).toBe("milk");
//     expect(next.items[0].label).toBeUndefined();
//     expect(str(next.items[0].toBuy)).toBe("1 l");
//   });

//   it("needs a name or an ingredient", () => {
//     expect(() => addManualItem(empty, "   ")).toThrow();
//   });
// });

// describe("groupByAisle", () => {
//   it("groups by aisle in a fixed order, sorts by name and leaves out empty aisles", () => {
//     let list: ShoppingList = { startDate: "2026-11-26", days: 7, items: [] };
//     list = addManualItem(list, "", q(1, M.LITER), "milk"); // Dairy
//     list = addManualItem(list, "", q(500, M.GRAM), "pasta"); // Dry goods
//     list = addManualItem(list, "", q(1, L.PIECE), "onion"); // Produce
//     list = addManualItem(list, "", q(300, M.GRAM), "flour"); // Dry goods
//     list = addManualItem(list, "Toilet paper"); // no ingredient: Other

//     const groups = groupByAisle(list, INGREDIENTS);
//     expect(groups.map((g) => g.aisle)).toEqual([
//       "Produce",
//       "Dairy",
//       "Dry goods",
//       "Other",
//     ]);
//     const dry = groups.find((g) => g.aisle === "Dry goods")!;
//     expect(dry.items.map((i) => i.ingredientId)).toEqual(["flour", "pasta"]); // Flour before Pasta
//   });
// });

// /* ---------- Changing a pack ---------- */

// describe("changePack", () => {
//   const generated = () =>
//     find(
//       gen({ plan: dayPlan, pantry: [entry("pa", "pasta", 100, M.GRAM)] }).list,
//       "pasta",
//     )!;

//   it("recalculates the packs for the new size and locks it", () => {
//     const changed = changePack(generated(), pasta, q(1000, M.GRAM))!;
//     expect(changed.packs).toBe(1);
//     expect(str(changed.toBuy)).toBe("1000 g");
//     expect(str(changed.leftover!)).toBe("450 g");
//     expect(changed.packLocked).toBe(true);
//   });

//   it("keeps the check mark and updates the checked amount", () => {
//     const checked = { ...generated(), checked: true, checkedAmount: 1000 };
//     const changed = changePack(checked, pasta, q(250, M.GRAM))!;
//     expect(changed.packs).toBe(3); // 550 g needs 3 x 250 g
//     expect(changed.checked).toBe(true);
//     expect(changed.checkedAmount).toBe(750);
//   });

//   it("refuses a pack the ingredient can't convert, a zero pack and a manual item", () => {
//     expect(changePack(generated(), pasta, q(2, L.PIECE))).toBeNull();
//     expect(changePack(generated(), pasta, q(0, M.GRAM))).toBeNull();
//     const manual = addManualItem(
//       { startDate: "2026-11-26", days: 7, items: [] },
//       "",
//       q(500, M.GRAM),
//       "pasta",
//     ).items[0];
//     expect(changePack(manual, pasta, q(1000, M.GRAM))).toBeNull();
//   });
// });

// /* ---------- Finishing and undoing a trip ---------- */

// describe("finishTrip", () => {
//   function tripList() {
//     let list = gen({
//       plan: dayPlan,
//       pantry: [entry("p1", "pasta", 100, M.GRAM)],
//     }).list; // pasta 2 x 500 g, onion 3
//     list = setChecked(list, "pasta", true); // onion stays unchecked
//     list = addManualItem(list, "", q(1, M.LITER), "milk");
//     list = addManualItem(list, "Toilet paper");
//     const milkId = list.items.find((i) => i.ingredientId === "milk")!.id;
//     const paperId = list.items.find((i) => i.label === "Toilet paper")!.id;
//     return setChecked(setChecked(list, milkId, true), paperId, true);
//   }
//   const pantry = [entry("p1", "pasta", 100, M.GRAM)];

//   it("puts what was bought into the pantry, summing into an existing row", () => {
//     const result = finishTrip(tripList(), pantry, INGREDIENTS, {}, DAY);
//     expect(result.pantry.find((e) => e.id === "p1")!.quantity.amount).toBe(
//       1100,
//     ); // 100 + 2 x 500
//     const milkRow = result.pantry.find((e) => e.ingredientId === "milk")!;
//     expect(str(milkRow.quantity)).toBe("1 l");
//     expect(result.added).toBe(2);
//   });

//   it("ignores free-text items and keeps the unchecked ones on the list", () => {
//     const result = finishTrip(tripList(), pantry, INGREDIENTS, {}, DAY);
//     expect(result.list.items.map((i) => i.id)).toEqual(["onion"]);
//     expect(result.pantry).toHaveLength(2); // pasta + milk, nothing for the toilet paper
//   });

//   it("teaches the pack that was bought to the history, once per trip", () => {
//     const result = finishTrip(tripList(), pantry, INGREDIENTS, {}, DAY);
//     expect(result.history.pasta).toHaveLength(1);
//     expect(result.history.pasta[0]).toMatchObject({
//       count: 1,
//       lastBought: "2026-11-26",
//     });
//     expect(str(result.history.pasta[0].pack)).toBe("500 g");
//   });

//   it("does not change what it was given", () => {
//     const list = tripList();
//     finishTrip(list, pantry, INGREDIENTS, {}, DAY);
//     expect(pantryText(pantry)).toBe("p1=100 g");
//     expect(list.items.length).toBe(4);
//   });

//   it("records the trip so it can be undone", () => {
//     const { trip } = finishTrip(tripList(), pantry, INGREDIENTS, {}, DAY);
//     expect(trip.count).toBe(2);
//     expect(trip.added.find((c) => c.ingredientId === "pasta")).toMatchObject({
//       entryId: "p1",
//       created: false,
//     });
//     expect(
//       str(trip.added.find((c) => c.ingredientId === "pasta")!.quantity),
//     ).toBe("1000 g");
//     expect(trip.added.find((c) => c.ingredientId === "milk")!.created).toBe(
//       true,
//     );
//     expect(trip.list.items).toHaveLength(4); // the list as it was
//   });

//   it("does nothing when nothing is checked", () => {
//     const list = gen({ plan: dayPlan }).list;
//     const result = finishTrip(list, pantry, INGREDIENTS, {}, DAY);
//     expect(result.added).toBe(0);
//     expect(result.list.items).toHaveLength(list.items.length);
//   });
// });

// describe("revertTrip", () => {
//   const pantry = [entry("p1", "pasta", 100, M.GRAM)];
//   const history: PurchaseHistory = {};

//   function finished() {
//     let list = gen({ plan: dayPlan, pantry }).list;
//     list = setChecked(list, "pasta", true);
//     list = addManualItem(list, "", q(1, M.LITER), "milk");
//     list = setChecked(list, list.items[list.items.length - 1].id, true);
//     return finishTrip(list, pantry, INGREDIENTS, history, DAY);
//   }

//   it("takes back exactly what the trip added and removes rows the trip created", () => {
//     const f = finished();
//     const back = revertTrip(f.trip, f.pantry, INGREDIENTS, f.list);
//     expect(pantryText(back.pantry)).toBe("p1=100 g");
//   });

//   it("restores the pack history", () => {
//     const f = finished();
//     expect(f.history.pasta).toBeDefined();
//     expect(revertTrip(f.trip, f.pantry, INGREDIENTS, f.list).history).toEqual(
//       {},
//     );
//   });

//   it("puts the checked items back on the list, still checked", () => {
//     const f = finished();
//     const back = revertTrip(f.trip, f.pantry, INGREDIENTS, f.list);
//     expect(back.list.items).toHaveLength(f.trip.list.items.length);
//     expect(find(back.list, "pasta")!.checked).toBe(true);
//   });

//   it("keeps changes made after the trip", () => {
//     const f = finished();
//     // A meal used 350 g of the bought pasta, and a new item was added to the list
//     const eaten = f.pantry.map((e) =>
//       e.id === "p1" ? entry("p1", "pasta", 750, M.GRAM) : e,
//     );
//     const current = addManualItem(f.list, "Batteries");
//     const back = revertTrip(f.trip, eaten, INGREDIENTS, current);
//     expect(back.pantry.find((e) => e.id === "p1")!.quantity.amount).toBe(0); // 750 - 1000, never below 0
//     expect(back.list.items.some((i) => i.label === "Batteries")).toBe(true);
//   });

//   it("skips an entry deleted after the trip without failing", () => {
//     const f = finished();
//     const withoutPasta = f.pantry.filter((e) => e.id !== "p1");
//     expect(() =>
//       revertTrip(f.trip, withoutPasta, INGREDIENTS, f.list),
//     ).not.toThrow();
//     expect(
//       revertTrip(f.trip, withoutPasta, INGREDIENTS, f.list).pantry,
//     ).toEqual([]);
//   });

//   it("keeps the current version of an item that stayed on the list during the trip", () => {
//     const f = finished();
//     const current = setChecked(f.list, "onion", true); // checked after the trip
//     const back = revertTrip(f.trip, f.pantry, INGREDIENTS, current);
//     expect(find(back.list, "onion")!.checked).toBe(true);
//   });
// });

// describe("canRevertTrip", () => {
//   const trip = () => {
//     const list = setChecked(gen({ plan: dayPlan }).list, "pasta", true);
//     return finishTrip(list, [], INGREDIENTS, {}, DAY).trip;
//   };
//   const hours = (n: number) => new Date(DAY.getTime() + n * 3_600_000);

//   it("is false when there is no trip", () => {
//     expect(canRevertTrip(null)).toBe(false);
//   });

//   it("is true within the time limit and false after it", () => {
//     expect(canRevertTrip(trip(), hours(2))).toBe(true);
//     expect(canRevertTrip(trip(), hours(TRIP_UNDO_HOURS))).toBe(true);
//     expect(canRevertTrip(trip(), hours(TRIP_UNDO_HOURS + 1))).toBe(false);
//   });

//   it("is false for a time in the future or an unreadable date", () => {
//     expect(canRevertTrip(trip(), hours(-1))).toBe(false);
//     expect(canRevertTrip({ ...trip(), finishedAt: "not a date" })).toBe(false);
//   });
// });

// describe("an ingredient with no shopping data", () => {
//   it("is bought loose in its base unit, rounded up", () => {
//     const rice = createIngredient("Rice", [T.MASS], C.GRAIN, "rice");
//     const plan = planWith(
//       DAY,
//       meal(MT.LUNCH, "12:00", item("rice", 123.4, M.GRAM)),
//     );
//     const { list } = generateShoppingList({
//       ...baseInput,
//       ingredients: [rice],
//       plan,
//     });
//     expect(str(list.items[0].toBuy)).toBe("124 g");
//     expect(list.items[0].packs).toBeUndefined();
//   });
// });
