export const EXPIRING_SOON_DAYS = 3;
const MS_PER_DAY = 86_400_000;

export type ExpiryFilter = "any" | "soon" | "expired" | "fresh" | "none";
export type StockFilter = "any" | "in" | "out";
export type SortOption = "name" | "expiry" | "quantity";

export interface PantryFilters {
  expiry: ExpiryFilter;
  stock: StockFilter;
  sort: SortOption;
}

export const DEFAULT_FILTERS: PantryFilters = {
  expiry: "any",
  stock: "any",
  sort: "name",
};

/** Minimal shape needed, so this works with your Row type without importing it. */
export interface FilterableRow {
  entry: {
    expiresOn?: string | null;
    quantity: { amount: number };
  };
  ingredient: { name: string };
}

// Assumes expiresOn is an ISO date string like "2026-11-20".
// Parsed as a local date so the day count doesn't shift with timezones.
export function parseLocalDate(isoDate: string): Date | null {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function daysUntil(isoDate: string): number | null {
  const date = parseLocalDate(isoDate);
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((date.getTime() - today.getTime()) / MS_PER_DAY);
}

/**
 * "soon" includes already-expired items (they need attention most).
 * Out-of-stock items never count as expiring, matching the summary card.
 */
export function matchesExpiry(
  row: FilterableRow,
  expiry: ExpiryFilter,
): boolean {
  if (expiry === "any") return true;
  const { expiresOn, quantity } = row.entry;
  const days = expiresOn ? daysUntil(expiresOn) : null;
  if (expiry === "none") return days === null;
  if (days === null || quantity.amount <= 0) return false;
  if (expiry === "soon") return days <= EXPIRING_SOON_DAYS;
  if (expiry === "expired") return days < 0;
  return days > EXPIRING_SOON_DAYS;
}

function matchesStock(row: FilterableRow, stock: StockFilter): boolean {
  if (stock === "any") return true;
  const inStock = row.entry.quantity.amount > 0;
  return stock === "in" ? inStock : !inStock;
}

function expiryDays(row: FilterableRow): number {
  const { expiresOn } = row.entry;
  const days = expiresOn ? daysUntil(expiresOn) : null;
  return days ?? Number.POSITIVE_INFINITY; // no date -> last
}

function compare(sort: SortOption) {
  return (a: FilterableRow, b: FilterableRow): number => {
    if (sort === "expiry") {
      const diff = expiryDays(a) - expiryDays(b);
      if (diff !== 0 && !Number.isNaN(diff)) return diff;
    } else if (sort === "quantity") {
      const diff = a.entry.quantity.amount - b.entry.quantity.amount;
      if (diff !== 0) return diff;
    }
    return a.ingredient.name.localeCompare(b.ingredient.name);
  };
}

/** Returns a new, filtered and sorted array. */
export function applyFilters<T extends FilterableRow>(
  rows: T[],
  filters: PantryFilters,
): T[] {
  return rows
    .filter(
      (row) =>
        matchesExpiry(row, filters.expiry) && matchesStock(row, filters.stock),
    )
    .sort(compare(filters.sort));
}

/** Number of narrowing filters on (sorting isn't counted). */
export function countActiveFilters(filters: PantryFilters): number {
  return (filters.expiry !== "any" ? 1 : 0) + (filters.stock !== "any" ? 1 : 0);
}
