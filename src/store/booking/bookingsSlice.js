import { createSlice } from "@reduxjs/toolkit";

// ─── Status constants ──────────────────────────────────────────────────────
export const BOOKING_STATUS = {
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
  RESCHEDULED: "rescheduled",
  COMPLETED: "completed",
};

// ─── Helper: generate a mock Google Meet link ─────────────────────────────
const mockMeetLink = (id) =>
  `https://meet.google.com/mock-${id.split("_")[1]}-xxxx`;

// ─── Mock seed data ────────────────────────────────────────────────────────
// All times are ISO-8601 strings in UTC.
// Current date context: 2026-02-26
const MOCK_BOOKINGS = [
  // ── Upcoming bookings ─────────────────────────────────────────────────────
  {
    id: "book_01",
    event_type_id: "evt_02",           // Discovery Meeting (30 min)
    attendee_name: "Sarah Thompson",
    attendee_email: "sarah.thompson@example.com",
    attendee_timezone: "America/New_York",
    start_time: "2026-02-27T14:00:00Z",
    end_time: "2026-02-27T14:30:00Z",
    meet_link: mockMeetLink("book_01"),
    status: BOOKING_STATUS.CONFIRMED,
    notes: "Interested in the enterprise plan.",
    created_at: "2026-02-24T09:15:00Z",
    custom_fields: {
      company: "Acme Corp",
      how_did_you_hear: "LinkedIn",
    },
  },
  {
    id: "book_02",
    event_type_id: "evt_03",           // In-Depth Consultation (60 min)
    attendee_name: "Marcus Rivera",
    attendee_email: "m.rivera@techstart.io",
    attendee_timezone: "Europe/London",
    start_time: "2026-02-28T10:00:00Z",
    end_time: "2026-02-28T11:00:00Z",
    meet_link: mockMeetLink("book_02"),
    status: BOOKING_STATUS.CONFIRMED,
    notes: "Needs architecture review for microservices migration.",
    created_at: "2026-02-23T14:00:00Z",
    custom_fields: {
      company: "TechStart IO",
      team_size: "11-50",
    },
  },
  {
    id: "book_03",
    event_type_id: "evt_01",           // Quick Intro Call (15 min)
    attendee_name: "Priya Nair",
    attendee_email: "priya.nair@globalops.com",
    attendee_timezone: "Asia/Kolkata",
    start_time: "2026-03-02T07:30:00Z",
    end_time: "2026-03-02T07:45:00Z",
    meet_link: mockMeetLink("book_03"),
    status: BOOKING_STATUS.CONFIRMED,
    notes: "",
    created_at: "2026-02-25T11:45:00Z",
    custom_fields: {
      company: "Global Ops",
    },
  },
  {
    id: "book_04",
    event_type_id: "evt_04",           // Product Demo (30 min)
    attendee_name: "James O'Brien",
    attendee_email: "jobrien@innovate.co",
    attendee_timezone: "America/Chicago",
    start_time: "2026-03-03T16:00:00Z",
    end_time: "2026-03-03T16:30:00Z",
    meet_link: mockMeetLink("book_04"),
    status: BOOKING_STATUS.CONFIRMED,
    notes: "Focus on CRM integration capabilities.",
    created_at: "2026-02-26T08:00:00Z",
    custom_fields: {
      company: "Innovate Co",
      role: "VP of Sales",
    },
  },
  {
    id: "book_05",
    event_type_id: "evt_02",           // Discovery Meeting (30 min)
    attendee_name: "Lena Müller",
    attendee_email: "lena.muller@eurotech.de",
    attendee_timezone: "Europe/Berlin",
    start_time: "2026-03-04T13:00:00Z",
    end_time: "2026-03-04T13:30:00Z",
    meet_link: mockMeetLink("book_05"),
    status: BOOKING_STATUS.CONFIRMED,
    notes: "",
    created_at: "2026-02-26T10:30:00Z",
    custom_fields: {
      company: "EuroTech GmbH",
    },
  },

  // ── Rescheduled booking ────────────────────────────────────────────────────
  {
    id: "book_06",
    event_type_id: "evt_03",           // In-Depth Consultation (60 min)
    attendee_name: "Carlos Mendez",
    attendee_email: "carlos@latamventures.mx",
    attendee_timezone: "America/Mexico_City",
    start_time: "2026-03-05T15:00:00Z",
    end_time: "2026-03-05T16:00:00Z",
    meet_link: mockMeetLink("book_06"),
    status: BOOKING_STATUS.RESCHEDULED,
    previous_start_time: "2026-02-26T15:00:00Z",
    previous_end_time: "2026-02-26T16:00:00Z",
    notes: "Rescheduled at client request.",
    created_at: "2026-02-20T12:00:00Z",
    custom_fields: {
      company: "LATAM Ventures",
    },
  },

  // ── Past / completed bookings ─────────────────────────────────────────────
  {
    id: "book_07",
    event_type_id: "evt_01",           // Quick Intro Call (15 min)
    attendee_name: "Aiko Tanaka",
    attendee_email: "atanaka@tokyosoft.jp",
    attendee_timezone: "Asia/Tokyo",
    start_time: "2026-02-24T09:00:00Z",
    end_time: "2026-02-24T09:15:00Z",
    meet_link: mockMeetLink("book_07"),
    status: BOOKING_STATUS.COMPLETED,
    notes: "Followed up via email.",
    created_at: "2026-02-22T06:00:00Z",
    custom_fields: {},
  },
  {
    id: "book_08",
    event_type_id: "evt_02",           // Discovery Meeting (30 min)
    attendee_name: "Nathan Brooks",
    attendee_email: "nbrooks@startupnation.us",
    attendee_timezone: "America/Los_Angeles",
    start_time: "2026-02-20T18:00:00Z",
    end_time: "2026-02-20T18:30:00Z",
    meet_link: mockMeetLink("book_08"),
    status: BOOKING_STATUS.CANCELLED,
    notes: "Attendee did not show up.",
    created_at: "2026-02-18T14:00:00Z",
    custom_fields: {
      company: "Startup Nation",
    },
  },
];

// ─── Initial State ─────────────────────────────────────────────────────────
const initialState = {
  bookings: MOCK_BOOKINGS,
  // Funnel state — holds the slot chosen in the Calendar view
  pendingSlot: null,    // { date: "YYYY-MM-DD", start_time: ISO, end_time: ISO, event_type_id }
  confirmedBooking: null, // last successfully created booking (for Confirmation page)
  isLoading: false,
  error: null,
};

// ─── Slice ─────────────────────────────────────────────────────────────────
const bookingsSlice = createSlice({
  name: "bookings",
  initialState,
  reducers: {
    // ── Booking funnel ────────────────────────────────────────────────────
    setPendingSlot(state, action) {
      state.pendingSlot = action.payload;
    },

    clearPendingSlot(state) {
      state.pendingSlot = null;
    },

    // Simulate "confirm booking" — called from the Booking Form page
    confirmBooking(state, action) {
      const newBooking = {
        ...action.payload,
        id: `book_${Date.now()}`,
        meet_link: `https://meet.google.com/mock-${Math.random()
          .toString(36)
          .substring(2, 8)}`,
        status: BOOKING_STATUS.CONFIRMED,
        created_at: new Date().toISOString(),
      };
      state.bookings.push(newBooking);
      state.confirmedBooking = newBooking;
      state.pendingSlot = null;
    },

    clearConfirmedBooking(state) {
      state.confirmedBooking = null;
    },

    // ── Admin actions ─────────────────────────────────────────────────────
    cancelBooking(state, action) {
      const booking = state.bookings.find((b) => b.id === action.payload);
      if (booking) booking.status = BOOKING_STATUS.CANCELLED;
    },

    rescheduleBooking(state, action) {
      // payload: { id, start_time, end_time }
      const { id, start_time, end_time } = action.payload;
      const booking = state.bookings.find((b) => b.id === id);
      if (booking) {
        booking.previous_start_time = booking.start_time;
        booking.previous_end_time = booking.end_time;
        booking.start_time = start_time;
        booking.end_time = end_time;
        booking.status = BOOKING_STATUS.RESCHEDULED;
      }
    },
  },
});

export const {
  setPendingSlot,
  clearPendingSlot,
  confirmBooking,
  clearConfirmedBooking,
  cancelBooking,
  rescheduleBooking,
} = bookingsSlice.actions;

// ─── Selectors ─────────────────────────────────────────────────────────────
export const selectAllBookings = (state) => state.Bookings.bookings;

export const selectUpcomingBookings = (state) => {
  const now = new Date().toISOString();
  return state.Bookings.bookings.filter(
    (b) =>
      b.start_time > now &&
      b.status !== BOOKING_STATUS.CANCELLED
  );
};

export const selectPastBookings = (state) => {
  const now = new Date().toISOString();
  return state.Bookings.bookings.filter((b) => b.start_time <= now);
};

export const selectPendingSlot = (state) => state.Bookings.pendingSlot;
export const selectConfirmedBooking = (state) => state.Bookings.confirmedBooking;

/**
 * Returns all confirmed/rescheduled bookings for a specific event type.
 * Used by the calendar page to detect double-booking conflicts.
 */
export const selectBookingsByEventType = (eventTypeId) => (state) =>
  state.Bookings.bookings.filter(
    (b) =>
      b.event_type_id === eventTypeId &&
      b.status !== BOOKING_STATUS.CANCELLED
  );

/**
 * Checks whether a proposed [slotStart, slotEnd] ISO window overlaps with
 * any existing non-cancelled booking. Used for client-side double-booking prevention.
 */
export const selectIsSlotBooked = (proposedStart, proposedEnd) => (state) => {
  const start = new Date(proposedStart).getTime();
  const end = new Date(proposedEnd).getTime();
  return state.Bookings.bookings.some((b) => {
    if (b.status === BOOKING_STATUS.CANCELLED) return false;
    const bStart = new Date(b.start_time).getTime();
    const bEnd = new Date(b.end_time).getTime();
    // Overlap condition: not (end <= bStart || start >= bEnd)
    return !(end <= bStart || start >= bEnd);
  });
};

export default bookingsSlice.reducer;
