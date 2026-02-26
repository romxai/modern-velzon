import { createSlice } from "@reduxjs/toolkit";

// ─── Rule type constants ───────────────────────────────────────────────────
export const RULE_TYPES = {
  RECURRING: "recurring",   // repeats every week on a specified day
  ONE_TIME: "one_time",     // applies only to a specific calendar date
};

// Day-of-week helpers (ISO: 1=Mon … 7=Sun, matching date-fns / Luxon convention)
export const DAYS_OF_WEEK = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 7,
};

export const DAY_LABELS = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
  7: "Sunday",
};

// ─── Mock seed data ────────────────────────────────────────────────────────
//
// Recurring rules represent the owner's standard weekly working hours.
// start_time_utc / end_time_utc store the wall-clock time as "HH:MM" in UTC.
// For one-time rules, date_utc stores the specific ISO date ("YYYY-MM-DD").
//
const MOCK_AVAILABILITY_RULES = [
  // ── Weekly schedule (Mon–Fri, 09:00–17:00 UTC) ───────────────────────────
  {
    id: "avail_01",
    rule_type: RULE_TYPES.RECURRING,
    day_of_week: DAYS_OF_WEEK.MONDAY,
    start_time_utc: "09:00",
    end_time_utc: "17:00",
    is_available: true,
  },
  {
    id: "avail_02",
    rule_type: RULE_TYPES.RECURRING,
    day_of_week: DAYS_OF_WEEK.TUESDAY,
    start_time_utc: "09:00",
    end_time_utc: "17:00",
    is_available: true,
  },
  {
    id: "avail_03",
    rule_type: RULE_TYPES.RECURRING,
    day_of_week: DAYS_OF_WEEK.WEDNESDAY,
    start_time_utc: "09:00",
    end_time_utc: "17:00",
    is_available: true,
  },
  {
    id: "avail_04",
    rule_type: RULE_TYPES.RECURRING,
    day_of_week: DAYS_OF_WEEK.THURSDAY,
    start_time_utc: "09:00",
    end_time_utc: "17:00",
    is_available: true,
  },
  {
    id: "avail_05",
    rule_type: RULE_TYPES.RECURRING,
    day_of_week: DAYS_OF_WEEK.FRIDAY,
    start_time_utc: "09:00",
    end_time_utc: "17:00",
    is_available: true,
  },
  // Weekend — explicitly unavailable (is_available=false = full block)
  {
    id: "avail_06",
    rule_type: RULE_TYPES.RECURRING,
    day_of_week: DAYS_OF_WEEK.SATURDAY,
    start_time_utc: "00:00",
    end_time_utc: "23:59",
    is_available: false,
  },
  {
    id: "avail_07",
    rule_type: RULE_TYPES.RECURRING,
    day_of_week: DAYS_OF_WEEK.SUNDAY,
    start_time_utc: "00:00",
    end_time_utc: "23:59",
    is_available: false,
  },

  // ── One-time overrides ────────────────────────────────────────────────────
  // Day off — owner blocked the whole day
  {
    id: "avail_08",
    rule_type: RULE_TYPES.ONE_TIME,
    date_utc: "2026-03-06",       // this Friday specifically blocked
    start_time_utc: "00:00",
    end_time_utc: "23:59",
    is_available: false,
    note: "Out of office – conference",
  },
  // Extended availability — owner working extra hours on a Saturday
  {
    id: "avail_09",
    rule_type: RULE_TYPES.ONE_TIME,
    date_utc: "2026-03-07",       // Saturday, special hours
    start_time_utc: "10:00",
    end_time_utc: "14:00",
    is_available: true,
    note: "Available for urgent bookings",
  },
];

// ─── Initial State ─────────────────────────────────────────────────────────
const initialState = {
  rules: MOCK_AVAILABILITY_RULES,
  isLoading: false,
  error: null,
};

// ─── Slice ─────────────────────────────────────────────────────────────────
const availabilitySlice = createSlice({
  name: "availability",
  initialState,
  reducers: {
    addRule(state, action) {
      state.rules.push({ ...action.payload });
    },

    updateRule(state, action) {
      const idx = state.rules.findIndex((r) => r.id === action.payload.id);
      if (idx !== -1) {
        state.rules[idx] = { ...state.rules[idx], ...action.payload };
      }
    },

    deleteRule(state, action) {
      state.rules = state.rules.filter((r) => r.id !== action.payload);
    },

    // Convenience: update just the time window for a recurring day
    setDayHours(state, action) {
      const { day_of_week, start_time_utc, end_time_utc, is_available } =
        action.payload;
      const rule = state.rules.find(
        (r) =>
          r.rule_type === RULE_TYPES.RECURRING &&
          r.day_of_week === day_of_week
      );
      if (rule) {
        if (start_time_utc !== undefined) rule.start_time_utc = start_time_utc;
        if (end_time_utc !== undefined) rule.end_time_utc = end_time_utc;
        if (is_available !== undefined) rule.is_available = is_available;
      }
    },
  },
});

export const { addRule, updateRule, deleteRule, setDayHours } =
  availabilitySlice.actions;

// ─── Selectors ─────────────────────────────────────────────────────────────
export const selectAllRules = (state) => state.Availability.rules;

export const selectRecurringRules = (state) =>
  state.Availability.rules.filter(
    (r) => r.rule_type === RULE_TYPES.RECURRING && r.is_available
  );

export const selectOneTimeRules = (state) =>
  state.Availability.rules.filter(
    (r) => r.rule_type === RULE_TYPES.ONE_TIME
  );

/**
 * Returns the effective availability rules for a given ISO date string (YYYY-MM-DD).
 * One-time rules take priority over recurring ones.
 */
export const selectRulesForDate = (dateStr) => (state) => {
  const rules = state.Availability.rules;

  // One-time override wins for that date
  const oneTimePriority = rules.filter(
    (r) => r.rule_type === RULE_TYPES.ONE_TIME && r.date_utc === dateStr
  );
  if (oneTimePriority.length) return oneTimePriority;

  // Otherwise fall back to the recurring rule for that day-of-week
  const jsDate = new Date(dateStr + "T00:00:00Z");
  // getUTCDay(): 0=Sun, convert to ISO 1=Mon…7=Sun
  const jsDay = jsDate.getUTCDay();
  const isoDay = jsDay === 0 ? 7 : jsDay;

  return rules.filter(
    (r) => r.rule_type === RULE_TYPES.RECURRING && r.day_of_week === isoDay
  );
};

export default availabilitySlice.reducer;
