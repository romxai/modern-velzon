// ─── Booking Utility Functions ─────────────────────────────────────────────
// Pure helpers used across the public booking funnel pages.
// No React imports — safe to use in any context.

import { RULE_TYPES } from "../../../store/booking/availabilitySlice";
import { BOOKING_STATUS } from "../../../store/booking/bookingsSlice";

// ─── Location type icon & label maps ──────────────────────────────────────
export const LOCATION_ICON = {
  google_meet: "ri-vidicon-line",
  zoom: "ri-video-chat-line",
  in_person: "ri-map-pin-2-line",
  phone: "ri-phone-line",
  custom: "ri-links-line",
};

export const LOCATION_LABEL = {
  google_meet: "Google Meet",
  zoom: "Zoom",
  in_person: "In Person",
  phone: "Phone Call",
  custom: "Custom Link",
};

// ─── Calendar helpers ──────────────────────────────────────────────────────

/** Returns the number of days in a given month (1-based). */
export function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

/**
 * Returns the ISO day-of-week (1=Mon … 7=Sun) for the first day of a month.
 * @param {number} year
 * @param {number} month  1-based month
 */
export function firstDayOfMonthISO(year, month) {
  const jsDay = new Date(year, month - 1, 1).getDay(); // 0=Sun, 1=Mon
  return jsDay === 0 ? 7 : jsDay;
}
/**
 * Builds a flat array of calendar cells for a full month grid.
 * Each cell: { day: number|null, dateStr: string|null, isToday, isPast }
 */
export function buildCalendarGrid(year, month) {
  const totalDays = daysInMonth(year, month);
  const startDow = firstDayOfMonthISO(year, month); // 1=Mon … 7=Sun
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const cells = [];

  // FIXED: If startDow is 1 (Monday), it adds 0 padding cells.
  // If startDow is 3 (Wednesday), it adds 2 padding cells (Mon, Tue).
  for (let i = 1; i < startDow; i++) {
    cells.push({ day: null, dateStr: null, isToday: false, isPast: false });
  }

  for (let d = 1; d <= totalDays; d++) {
    const dateObj = new Date(year, month - 1, d);
    const dateStr = formatDateStr(year, month, d);
    cells.push({
      day: d,
      dateStr,
      isToday: dateObj.getTime() === today.getTime(),
      isPast: dateObj < today,
    });
  }

  // Trailing cells to complete the last week row
  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateStr: null, isToday: false, isPast: false });
  }

  return cells;
}

/** Zero-pads date parts and returns "YYYY-MM-DD". */
export function formatDateStr(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Returns today's date string "YYYY-MM-DD" in local time. */
export function todayStr() {
  const t = new Date();
  return formatDateStr(t.getFullYear(), t.getMonth() + 1, t.getDate());
}

// ─── Availability checker ──────────────────────────────────────────────────

/**
 * Given availability rules and a date string "YYYY-MM-DD", returns the
 * effective availability rules for that date (one-time overrides take priority).
 */
export function getRulesForDate(allRules, dateStr) {
  // One-time overrides for this exact date
  const oneTime = allRules.filter(
    (r) => r.rule_type === RULE_TYPES.ONE_TIME && r.date_utc === dateStr,
  );
  if (oneTime.length) return oneTime;

  // Recurring fallback
  const jsDate = new Date(dateStr + "T00:00:00Z");
  const jsDay = jsDate.getUTCDay();
  const isoDay = jsDay === 0 ? 7 : jsDay;
  return allRules.filter(
    (r) => r.rule_type === RULE_TYPES.RECURRING && r.day_of_week === isoDay,
  );
}

/** Returns true if a date has at least one available rule. */
export function isDateAvailable(allRules, dateStr) {
  const rules = getRulesForDate(allRules, dateStr);
  return rules.some((r) => r.is_available);
}

// ─── Slot generation ───────────────────────────────────────────────────────

/**
 * Generates bookable time slots for a specific date.
 *
 * @param {string}   dateStr          "YYYY-MM-DD" (UTC date)
 * @param {object[]} allRules         Full availability rule list from Redux
 * @param {object[]} allBookings      All bookings from Redux
 * @param {number}   durationMins     Event type duration
 * @param {number}   bufferAfterMins  Buffer added after each slot
 * @param {number}   minNoticeMins    Minimum notice before a slot can be booked
 * @returns {Array<{ startISO: string, endISO: string }>}
 */
export function generateSlots(
  dateStr,
  allRules,
  allBookings,
  durationMins,
  bufferAfterMins = 0,
  minNoticeMins = 0,
) {
  const effectiveRules = getRulesForDate(allRules, dateStr).filter(
    (r) => r.is_available,
  );

  if (!effectiveRules.length) return [];

  const slots = [];
  const nowMs = Date.now() + minNoticeMins * 60_000;

  for (const rule of effectiveRules) {
    const [sh, sm] = rule.start_time_utc.split(":").map(Number);
    const [eh, em] = rule.end_time_utc.split(":").map(Number);

    const windowStart = new Date(`${dateStr}T${pad(sh)}:${pad(sm)}:00Z`);
    const windowEnd = new Date(`${dateStr}T${pad(eh)}:${pad(em)}:00Z`);

    let cursor = windowStart.getTime();

    while (cursor + durationMins * 60_000 <= windowEnd.getTime()) {
      const slotStartMs = cursor;
      const slotEndMs = cursor + durationMins * 60_000;

      // Skip slots that are too soon
      if (slotStartMs >= nowMs) {
        const startISO = new Date(slotStartMs).toISOString();
        const endISO = new Date(slotEndMs).toISOString();

        // Double-booking check
        if (!isOverlapping(allBookings, slotStartMs, slotEndMs)) {
          slots.push({ startISO, endISO });
        }
      }

      cursor = slotEndMs + bufferAfterMins * 60_000;
    }
  }

  return slots;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function isOverlapping(bookings, startMs, endMs) {
  return bookings.some((b) => {
    if (b.status === BOOKING_STATUS.CANCELLED) return false;
    const bStart = new Date(b.start_time).getTime();
    const bEnd = new Date(b.end_time).getTime();
    return !(endMs <= bStart || startMs >= bEnd);
  });
}

// ─── Timezone & display formatting ────────────────────────────────────────

/** Returns the user's IANA timezone string detected from the browser. */
export function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

/**
 * Formats an ISO timestamp into "h:mm AM/PM" in the given IANA timezone.
 * Falls back gracefully if the timezone is not supported.
 */
export function formatTimeInTz(isoStr, timezone) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: timezone,
    }).format(new Date(isoStr));
  } catch {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC",
    }).format(new Date(isoStr));
  }
}

/**
 * Formats an ISO timestamp into a human-readable date string:
 * e.g. "Monday, March 3, 2026"
 */
export function formatDateLong(isoStr, timezone) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: timezone,
    }).format(new Date(isoStr));
  } catch {
    return isoStr;
  }
}

/**
 * Formats a month/year header: e.g. "March 2026"
 */
export function formatMonthYear(year, month) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

/**
 * Builds a Google Calendar redirect URL from booking details.
 * Dates must be ISO-8601. Google expects YYYYMMDDTHHmmssZ format.
 */
export function buildGoogleCalendarUrl({
  title,
  startISO,
  endISO,
  description = "",
  meetLink = "",
}) {
  const fmt = (iso) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(startISO)}/${fmt(endISO)}`,
    details: description
      ? `${description}\n\nJoin: ${meetLink}`
      : `Join: ${meetLink}`,
    location: meetLink,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
