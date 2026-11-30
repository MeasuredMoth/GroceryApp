import { daysUntil, parseLocalDate } from "@/components/pantryFilters";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Up to this many days away, show the weekday: it's unambiguous within a week. */
const WEEKDAY_WINDOW_DAYS = 6;

/**
 * "2026-12-03" ->
 *   past        "Expired yesterday" / "Expired 3 days ago"
 *   today       "Expires today"
 *   tomorrow    "Expires tomorrow"
 *   this week   "Expires Thursday, in 3 days"
 *   later       "Expires Dec 20"  (adds the year only if it isn't this year)
 */
export function formatExpiry(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  const days = daysUntil(isoDate);
  if (!date || days === null) return `Expires ${isoDate}`;

  if (days < -1) return `Expired ${-days} days ago`;
  if (days === -1) return "Expired yesterday";
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  if (days <= WEEKDAY_WINDOW_DAYS) {
    return `Expires ${WEEKDAYS[date.getDay()]}, in ${days} days`;
  }

  const monthDay = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  const year = date.getFullYear();
  return year === new Date().getFullYear()
    ? `Expires ${monthDay}`
    : `Expires ${monthDay}, ${year}`;
}
