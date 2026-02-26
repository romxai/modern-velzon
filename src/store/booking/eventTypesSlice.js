import { createSlice } from "@reduxjs/toolkit";

// ─── Location type constants ───────────────────────────────────────────────
export const LOCATION_TYPES = {
  GOOGLE_MEET: "google_meet",
  ZOOM: "zoom",
  IN_PERSON: "in_person",
  PHONE: "phone",
  CUSTOM: "custom",
};

// ─── Mock seed data ────────────────────────────────────────────────────────
const MOCK_EVENT_TYPES = [
  {
    id: "evt_01",
    title: "Quick Intro Call",
    slug: "quick-intro-call",
    description:
      "A brief 15-minute call to introduce ourselves and understand your needs before diving into details.",
    duration_minutes: 15,
    buffer_before_mins: 0,
    buffer_after_mins: 5,
    min_notice_mins: 60,        // at least 1 hour notice
    location_type: LOCATION_TYPES.GOOGLE_MEET,
    color: "#3b82f6",           // display accent colour
    is_active: true,
    owner_slug: "john-doe",
  },
  {
    id: "evt_02",
    title: "Discovery Meeting",
    slug: "discovery-meeting",
    description:
      "A focused 30-minute session to explore project requirements, timelines, and decide on next steps.",
    duration_minutes: 30,
    buffer_before_mins: 5,
    buffer_after_mins: 10,
    min_notice_mins: 120,       // at least 2 hours notice
    location_type: LOCATION_TYPES.GOOGLE_MEET,
    color: "#10b981",
    is_active: true,
    owner_slug: "john-doe",
  },
  {
    id: "evt_03",
    title: "In-Depth Consultation",
    slug: "in-depth-consultation",
    description:
      "A comprehensive 60-minute deep-dive consultation covering strategy, architecture, and detailed planning.",
    duration_minutes: 60,
    buffer_before_mins: 10,
    buffer_after_mins: 15,
    min_notice_mins: 1440,      // at least 24 hours notice
    location_type: LOCATION_TYPES.GOOGLE_MEET,
    color: "#8b5cf6",
    is_active: true,
    owner_slug: "john-doe",
  },
  {
    id: "evt_04",
    title: "Product Demo",
    slug: "product-demo",
    description:
      "A 30-minute live walkthrough of the product tailored to your specific use case and industry.",
    duration_minutes: 30,
    buffer_before_mins: 5,
    buffer_after_mins: 5,
    min_notice_mins: 240,       // at least 4 hours notice
    location_type: LOCATION_TYPES.ZOOM,
    color: "#f59e0b",
    is_active: true,
    owner_slug: "john-doe",
  },
  {
    id: "evt_05",
    title: "Follow-Up Review",
    slug: "follow-up-review",
    description:
      "A 20-minute check-in to review progress, address blockers, and realign on priorities.",
    duration_minutes: 20,
    buffer_before_mins: 0,
    buffer_after_mins: 0,
    min_notice_mins: 30,        // at least 30 minutes notice
    location_type: LOCATION_TYPES.PHONE,
    color: "#ef4444",
    is_active: false,           // draft / inactive
    owner_slug: "john-doe",
  },
];

// ─── Initial State ─────────────────────────────────────────────────────────
const initialState = {
  items: MOCK_EVENT_TYPES,
  selectedEventType: null,   // used on the booking funnel
  isLoading: false,
  error: null,
};

// ─── Slice ─────────────────────────────────────────────────────────────────
const eventTypesSlice = createSlice({
  name: "eventTypes",
  initialState,
  reducers: {
    // Select an event type during the booking flow
    selectEventType(state, action) {
      state.selectedEventType =
        state.items.find((et) => et.id === action.payload) ?? null;
    },

    clearSelectedEventType(state) {
      state.selectedEventType = null;
    },

    // Admin CRUD
    addEventType(state, action) {
      state.items.push({ ...action.payload });
    },

    updateEventType(state, action) {
      const idx = state.items.findIndex((et) => et.id === action.payload.id);
      if (idx !== -1) {
        state.items[idx] = { ...state.items[idx], ...action.payload };
      }
    },

    deleteEventType(state, action) {
      state.items = state.items.filter((et) => et.id !== action.payload);
    },

    toggleEventTypeActive(state, action) {
      const item = state.items.find((et) => et.id === action.payload);
      if (item) item.is_active = !item.is_active;
    },
  },
});

export const {
  selectEventType,
  clearSelectedEventType,
  addEventType,
  updateEventType,
  deleteEventType,
  toggleEventTypeActive,
} = eventTypesSlice.actions;

// ─── Selectors ─────────────────────────────────────────────────────────────
export const selectAllEventTypes = (state) => state.EventTypes.items;
export const selectActiveEventTypes = (state) =>
  state.EventTypes.items.filter((et) => et.is_active);
export const selectEventTypeById = (id) => (state) =>
  state.EventTypes.items.find((et) => et.id === id);
export const selectCurrentEventType = (state) =>
  state.EventTypes.selectedEventType;

export default eventTypesSlice.reducer;
