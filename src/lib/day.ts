const TIME_ZONE = "Europe/Bucharest";
const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar day in Romania, matching the days used in schema.sql. */
export function dayInRomania(daysAgo = 0, from = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(
    from - daysAgo * DAY_MS,
  );
}

/** "azi, 20:00", "mâine, 20:00" or "vineri, 18 decembrie, 20:00". */
export function formatMoment(date: string) {
  const at = Date.parse(date);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("ro-RO", {
      timeZone: TIME_ZONE,
      ...options,
    }).format(at);
  const day = dayInRomania(0, at);
  const name =
    day === dayInRomania()
      ? "azi"
      : day === dayInRomania(-1)
        ? "mâine"
        : format({ weekday: "long", day: "numeric", month: "long" });
  return `${name}, ${format({ hour: "2-digit", minute: "2-digit" })}`;
}

/** "17 decembrie" */
export const formatDay = (date: string) =>
  new Intl.DateTimeFormat("ro-RO", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "long",
  }).format(Date.parse(date));

/** The moment of a local date and time such as "2026-12-18T20:00", or null. */
export function parseRomanianTime(local: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local)) return null;
  const asUtc = Date.parse(`${local}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  // What a clock in Romania shows at that UTC moment tells the offset.
  const clock = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIME_ZONE,
    dateStyle: "short",
    timeStyle: "medium",
  }).format(asUtc);
  const offset = Date.parse(`${clock.replace(" ", "T")}Z`) - asUtc;
  return new Date(asUtc - offset);
}
