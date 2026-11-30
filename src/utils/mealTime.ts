// Meal time helpers. Meals store time as "HH:mm" (24h); the picker uses minutes since
// midnight (0-1439); the screen shows "h:mm AM/PM".

import dayjs from "dayjs";
import { Meal } from "../../data/recipe/meal-plan";

export const FIRST_MINUTE = 0; // 12:00 AM
export const LAST_MINUTE = 24 * 60 - 1; // 11:59 PM

// Pads a number to two digits: 5 -> "05".
const pad2 = (n: number) => String(n).padStart(2, "0");

// "HH:mm" -> today's Date at that time. Malformed input becomes 12:00 PM.
export function timeToDate(time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(Number.isFinite(h) ? h : 12, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

// "HH:mm" -> minutes since midnight: "13:05" -> 785.
export function timeToMinutes(time: string): number {
  const d = timeToDate(time);
  return d.getHours() * 60 + d.getMinutes();
}

// Minutes since midnight -> "HH:mm": 785 -> "13:05".
export function minutesToTime(minutes: number): string {
  const m = clampMinutes(minutes, FIRST_MINUTE, LAST_MINUTE);
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

// "HH:mm" -> display text: "19:30" -> "7:30 PM".
export function formatMealTime(time: string): string {
  return dayjs(timeToDate(time)).format("h:mm A");
}

// Keeps `minutes` within [min, max].
export function clampMinutes(minutes: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, minutes));
}

// Earliest and latest allowed time, in minutes since midnight.
export type TimeBounds = { min: number; max: number };

// Allowed range for a meal: 1 minute after the previous meal to 1 minute before the next.
// `dayMeals` must be sorted by time (mealsFor does this). min > max means no room.
export function mealTimeBounds(dayMeals: Meal[], meal: Meal): TimeBounds {
  const i = dayMeals.findIndex((m) => m.id === meal.id);
  const prev = i > 0 ? dayMeals[i - 1] : undefined;
  const next = i >= 0 && i < dayMeals.length - 1 ? dayMeals[i + 1] : undefined;
  return {
    min: prev ? timeToMinutes(prev.time) + 1 : FIRST_MINUTE,
    max: next ? timeToMinutes(next.time) - 1 : LAST_MINUTE,
  };
}
