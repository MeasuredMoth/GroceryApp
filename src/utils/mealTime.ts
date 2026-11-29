// Helpers for converting meal times between the formats different parts of the app need.
// - Saved data: every meal stores its time as a 24-hour "HH:mm" string, e.g. "08:00" or "19:30".
//   Strings in this format sort correctly as plain text, which is how meals get ordered by time.
// - Picker: TimePicker works with a JavaScript Date, so the hour and minute can be stepped.
// - Screen: times are shown in 12-hour form with AM/PM, e.g. "7:30 PM".

import dayjs from "dayjs";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Turns a saved "HH:mm" time into a Date so the time picker can start from it.
 * Example: "19:30" -> today's date at 7:30 PM.
 * Only the hour and minute matter; the date part is just today and is ignored.
 * Seconds and milliseconds are set to 0. If the hour or minute can't be read
 * (an empty or malformed string), it uses 12 for the hour and 0 for the minute.
 */
export function timeToDate(time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(Number.isFinite(h) ? h : 12, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

/**
 * Turns a Date from the time picker back into the "HH:mm" string meals are saved in.
 * Example: 7:05 PM -> "19:05".
 * Uses the 24-hour clock and always pads to two digits, so times stay in the same
 * format and sort correctly. The date part of the Date is ignored.
 */
export function dateToTime(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Turns a saved "HH:mm" time into the 12-hour text shown on screen.
 * Examples: "19:30" -> "7:30 PM", "08:00" -> "8:00 AM", "00:15" -> "12:15 AM".
 * Used for the time pills on meal cards and the preview in the time sheet.
 * A malformed string shows as "12:00 PM" (see timeToDate).
 */
export function formatMealTime(time: string): string {
  return dayjs(timeToDate(time)).format("h:mm A");
}
