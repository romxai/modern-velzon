import React, { useState, useMemo, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Container, Row, Col, Card, Button, Spinner } from "reactstrap";

import {
  selectAllEventTypes,
  selectEventType,
  selectAllRules,
  selectAllBookings,
  setPendingSlot,
} from "../../store/booking";
import {
  buildCalendarGrid,
  isDateAvailable,
  generateSlots,
  formatTimeInTz,
  formatDateLong,
  formatMonthYear,
  detectTimezone,
  LOCATION_ICON,
  LOCATION_LABEL,
  todayStr,
} from "./utils/bookingUtils";

const DOW_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const TIMEZONE_OPTIONS = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Africa/Lagos",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
  "UTC",
];

function durationLabel(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

// ─── Sub-component: Month calendar ────────────────────────────────────────
const MonthCalendar = ({
  year,
  month,
  selectedDate,
  availabilityRules,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
}) => {
  const today = todayStr();
  const cells = useMemo(() => buildCalendarGrid(year, month), [year, month]);

  const isSelectable = (cell) => {
    if (!cell.day) return false;
    if (cell.isPast) return false;
    if (!isDateAvailable(availabilityRules, cell.dateStr)) return false;
    return true;
  };

  const calRows = [];
  for (let i = 0; i < cells.length; i += 7) {
    calRows.push(cells.slice(i, i + 7));
  }

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <button
          type="button"
          className="btn btn-light btn-sm border-0 rounded"
          style={{ width: 34, height: 34 }}
          onClick={onPrevMonth}
        >
          <i className="ri-arrow-left-s-line fs-18" />
        </button>
        <h6 className="mb-0 fw-semibold text-dark">
          {formatMonthYear(year, month)}
        </h6>
        <button
          type="button"
          className="btn btn-light btn-sm border-0 rounded"
          style={{ width: 34, height: 34 }}
          onClick={onNextMonth}
        >
          <i className="ri-arrow-right-s-line fs-18" />
        </button>
      </div>

      <table className="w-100 text-center">
        <thead>
          <tr>
            {DOW_HEADERS.map((d) => (
              <th
                key={d}
                className="text-muted fw-normal pb-3"
                style={{ fontSize: 11, width: "14.28%" }}
              >
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calRows.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => {
                if (!cell.day)
                  return <td key={`e-${ri}-${ci}`} style={{ height: 44 }} />;

                const selectable = isSelectable(cell);
                const isSelected = cell.dateStr === selectedDate;
                const isToday = cell.dateStr === today;

                let circleClass =
                  "rounded-circle d-flex align-items-center justify-content-center mx-auto fw-medium";
                if (isSelected) {
                  circleClass += " bg-primary text-white shadow-sm";
                } else if (isToday) {
                  circleClass += " border border-primary text-primary";
                } else if (selectable) {
                  circleClass += " text-dark bg-light-hover";
                } else {
                  circleClass += " text-muted";
                }

                return (
                  <td key={cell.dateStr} style={{ padding: "4px 2px" }}>
                    <div
                      className={circleClass}
                      style={{
                        width: 40,
                        height: 40,
                        fontSize: 14,
                        cursor: selectable ? "pointer" : "default",
                        opacity: selectable ? 1 : 0.4,
                      }}
                      onClick={() => selectable && onSelectDate(cell.dateStr)}
                    >
                      {cell.day}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ─── Sub-component: Time slot list ────────────────────────────────────────
const TimeSlotList = ({
  selectedDate,
  slots,
  timezone,
  onSelectSlot,
  isLoading,
}) => {
  if (!selectedDate) {
    return (
      <div className="text-center text-muted py-5 mt-4">
        <i className="ri-calendar-event-line display-4 d-block mb-3 opacity-25" />
        <h6 className="fs-14 fw-medium text-dark">Select a Date</h6>
        <p className="fs-13 mb-0">Choose a day to see available times.</p>
      </div>
    );
  }

  const dateLabel = formatDateLong(selectedDate + "T12:00:00Z", timezone);

  return (
    <div className="d-flex flex-column h-100">
      <div className="mb-4">
        <h6 className="fw-bold mb-1 fs-15 text-dark">{dateLabel}</h6>
        <p className="text-muted fs-12 mb-0 d-flex align-items-center gap-1">
          <i className="ri-earth-line" /> {timezone.replace(/_/g, " ")}
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-4">
          <Spinner color="primary" size="sm" />
        </div>
      ) : slots.length === 0 ? (
        <div className="text-center text-muted py-4">
          <p className="fs-13 mb-0">No available slots for this day</p>
        </div>
      ) : (
        <div
          className="flex-grow-1 pe-2"
          style={{ maxHeight: "450px", overflowY: "auto" }}
        >
          {slots.map((slot, idx) => (
            <Button
              key={idx}
              color="outline-primary"
              className="d-block w-100 mb-2 py-2 fw-medium text-primary bg-white border-primary"
              style={{ borderRadius: "4px", borderWidth: "1.5px" }}
              onClick={() => onSelectSlot(slot)}
            >
              {formatTimeInTz(slot.startISO, timezone)}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Main Page Component ───────────────────────────────────────────────────
const CalendarTimeSlotPage = () => {
  document.title = "Select a Time";

  const { ownerSlug, eventTypeSlug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const allEventTypes = useSelector(selectAllEventTypes);
  const availabilityRules = useSelector(selectAllRules);
  const allBookings = useSelector(selectAllBookings);

  const eventType = useMemo(
    () => allEventTypes.find((et) => et.slug === eventTypeSlug),
    [allEventTypes, eventTypeSlug],
  );

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState(null);
  const [timezone, setTimezone] = useState(detectTimezone);
  const [showTzDropdown, setShowTzDropdown] = useState(false);

  useEffect(() => {
    if (eventType) dispatch(selectEventType(eventType.id));
  }, [eventType, dispatch]);

  const slots = useMemo(() => {
    if (!selectedDate || !eventType) return [];
    return generateSlots(
      selectedDate,
      availabilityRules,
      allBookings,
      eventType.duration_minutes,
      eventType.buffer_after_mins,
      eventType.min_notice_mins,
    );
  }, [selectedDate, eventType, availabilityRules, allBookings]);

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDate(null);
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDate(null);
  };

  const handleSelectSlot = (slot) => {
    dispatch(
      setPendingSlot({
        date: selectedDate,
        start_time: slot.startISO,
        end_time: slot.endISO,
        event_type_id: eventType.id,
      }),
    );
    navigate(`/book/${ownerSlug}/${eventTypeSlug}/details`);
  };

  if (!eventType)
    return (
      <div className="min-vh-100 bg-light d-flex align-items-center justify-content-center">
        Loading...
      </div>
    );

  const locationIcon =
    LOCATION_ICON[eventType.location_type] || "ri-links-line";
  const locationLabel = LOCATION_LABEL[eventType.location_type] || "Online";
  const ownerDisplayName = ownerSlug
    ?.split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return (
    <div className="min-vh-100 bg-light py-5">
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} xl={10}>
            <Card className="border-0 shadow-sm overflow-hidden rounded-3 mb-4">
              <Row className="g-0 min-vh-50">
                {/* 1. LEFT PANEL — Time Slots */}
                <Col xs={12} md={4} className="p-4 p-md-5 border-end bg-white">
                  <h6 className="fw-bold text-dark mb-4 fs-16">
                    Available Times
                  </h6>
                  <TimeSlotList
                    selectedDate={selectedDate}
                    slots={slots}
                    timezone={timezone}
                    onSelectSlot={handleSelectSlot}
                    isLoading={false}
                  />
                </Col>

                {/* 2. CENTER PANEL — Calendar */}
                <Col
                  xs={12}
                  md={5}
                  className="p-4 p-md-5 border-end bg-white d-flex flex-column"
                >
                  <div className="flex-grow-1">
                    <MonthCalendar
                      year={viewYear}
                      month={viewMonth}
                      selectedDate={selectedDate}
                      availabilityRules={availabilityRules}
                      onSelectDate={setSelectedDate}
                      onPrevMonth={handlePrevMonth}
                      onNextMonth={handleNextMonth}
                    />
                  </div>

                  {/* Timezone picker */}
                  <div className="mt-4 pt-4 border-top">
                    <div
                      className="d-flex align-items-center gap-2 text-dark fw-medium fs-14 mb-2"
                      style={{ cursor: "pointer" }}
                      onClick={() => setShowTzDropdown((v) => !v)}
                    >
                      <span className="flex-grow-1 text-truncate">
                        {timezone.replace(/_/g, " ")}
                      </span>
                      <i className="ri-earth-line fs-16 text-muted" />
                    </div>
                    {showTzDropdown && (
                      <select
                        className="form-select form-select-sm shadow-sm"
                        value={timezone}
                        onChange={(e) => {
                          setTimezone(e.target.value);
                          setShowTzDropdown(false);
                        }}
                      >
                        {!TIMEZONE_OPTIONS.includes(timezone) && (
                          <option value={timezone}>{timezone}</option>
                        )}
                        {TIMEZONE_OPTIONS.map((tz) => (
                          <option key={tz} value={tz}>
                            {tz.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </Col>

                {/* 3. RIGHT PANEL — Meeting Details */}
                <Col
                  xs={12}
                  md={3}
                  className="bg-light p-4 p-md-5 d-flex flex-column align-items-center text-center"
                >
                  <button
                    type="button"
                    className="btn btn-link p-0 text-muted fs-13 mb-5 text-decoration-none d-flex align-items-center"
                    onClick={() => navigate(`/book/${ownerSlug}`)}
                  >
                    All meeting types <i className="ri-arrow-right-line ms-1" />
                  </button>

                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center mb-3 bg-primary shadow-sm"
                    style={{ width: 64, height: 64 }}
                  >
                    <span className="text-white fw-bold fs-22">
                      {ownerSlug?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <h6 className="fw-semibold text-muted mb-4">
                    {ownerDisplayName}
                  </h6>

                  <h4 className="fw-bold text-dark mb-4">{eventType.title}</h4>

                  <ul className="list-unstyled d-flex flex-column gap-3 w-100 text-start ps-3">
                    <li className="d-flex align-items-center gap-2 text-muted fs-14">
                      <i className="ri-time-line fs-16" /> min{" "}
                      {eventType.duration_minutes}
                    </li>
                    <li className="d-flex align-items-center gap-2 text-muted fs-14">
                      <i className={`${locationIcon} fs-16`} /> {locationLabel}
                    </li>
                    {eventType.buffer_after_mins > 0 && (
                      <li className="d-flex align-items-center gap-2 text-muted fs-14">
                        <i className="ri-indent-decrease fs-16" />{" "}
                        {eventType.buffer_after_mins}m buffer after
                      </li>
                    )}
                  </ul>

                  {eventType.description && (
                    <p className="text-muted fs-13 mt-4 lh-lg text-start w-100 px-2 border-top pt-4">
                      {eventType.description}
                    </p>
                  )}
                </Col>
              </Row>
            </Card>

            <div className="text-center pb-5">
              <p className="text-muted fs-12 fw-medium">
                <i className="ri-calendar-check-line me-1" /> Powered by{" "}
                <span className="text-primary">CalScheduler</span>
              </p>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default CalendarTimeSlotPage;
