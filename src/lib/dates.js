// Date helpers that behave the same in every browser and timezone.
//
// The API sends two kinds of values:
//  - Timestamps (created_at, created_on...) as naive ISO strings with no
//    offset, e.g. "2026-03-01T09:30:00.123456". The server writes them in UTC,
//    but a browser parses an offset-less string as *local* time, which shifts
//    "time ago" by the viewer's UTC offset (and goes negative west of UTC).
//  - Event dates and times as wall-clock parts: "2026-03-01" and "14:00".
//    `new Date("2026-03-01")` is parsed as UTC midnight, so anyone west of
//    UTC sees the previous day. Building the date from its parts avoids that.

const HAS_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/i;

/** Parse an API timestamp. Offset-less values are treated as UTC. */
export function parseServerDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  let str = String(value).trim().replace(" ", "T");
  // Trim microseconds to milliseconds: Safari rejects more than 3 digits.
  str = str.replace(/(\.\d{3})\d+/, "$1");
  if (/^\d{4}-\d{2}-\d{2}T/.test(str) && !HAS_OFFSET.test(str)) str += "Z";
  const date = new Date(str);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Parse "YYYY-MM-DD" (optionally with "HH:MM[:SS]") as a local date. */
export function parseLocalDate(dateStr, timeStr) {
  if (!dateStr) return null;
  const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const [h = 0, min = 0, s = 0] = String(timeStr || "")
    .split(":")
    .map((n) => parseInt(n, 10) || 0);
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), h, min, s);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Local start of an event, from its date and time fields. */
export function eventStart(event) {
  return parseLocalDate(event?.date ?? event?.rawDate, event?.time ?? event?.rawTime);
}

/** True if the event starts now or later (today's later events count). */
export function isUpcoming(event, now = new Date()) {
  const start = eventStart(event);
  return !!start && start.getTime() >= now.getTime();
}

/** "YYYY-MM-DDTHH:MM:SS" in local time, for calendar widgets. */
export function toLocalIso(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

export function addHours(date, hours) {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}
