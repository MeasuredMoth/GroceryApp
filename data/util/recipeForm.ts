import { PlanItem } from "../../data/recipe/meal-plan";
import { createQuantity } from "../../data/recipe/quantity";

/** Accepts "1,5" as well as "1.5". Returns NaN for anything that isn't a number. */
export function parseAmount(text: string): number {
  const cleaned = text.replace(",", ".").trim();
  return /^\d*\.?\d+$/.test(cleaned) ? Number(cleaned) : NaN;
}

/** Keeps up to 2 decimals and drops trailing zeros: 1.50 -> "1.5". */
export const formatAmount = (n: number) => String(Math.round(n * 100) / 100);

/** Adds the item, or sums it into a line of the same ingredient and unit. */
export function addItem(items: PlanItem[], item: PlanItem): PlanItem[] {
  const index = items.findIndex(
    (i) =>
      i.ingredientId === item.ingredientId &&
      i.quantity.unit === item.quantity.unit,
  );
  if (index === -1) return [...items, item];
  const total = items[index].quantity.amount + item.quantity.amount;
  return items.map((i, n) =>
    n === index
      ? { ...i, quantity: createQuantity(total, i.quantity.unit) }
      : i,
  );
}
