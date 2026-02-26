import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Container, Row, Col, Card, CardBody } from "reactstrap";

import { selectActiveEventTypes, selectEventType } from "../../store/booking";
import { LOCATION_ICON, LOCATION_LABEL } from "./utils/bookingUtils";

// ─── Duration badge helper ─────────────────────────────────────────────────
function durationLabel(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

// ─── Single event type card ────────────────────────────────────────────────
const EventTypeCard = ({ eventType, onSelect }) => {
  const locationIcon =
    LOCATION_ICON[eventType.location_type] || "ri-links-line";
  const locationLabel = LOCATION_LABEL[eventType.location_type] || "Online";
  const noticeStr =
    eventType.min_notice_mins >= 1440
      ? `${eventType.min_notice_mins / 1440}d notice`
      : eventType.min_notice_mins >= 60
        ? `${eventType.min_notice_mins / 60}h notice`
        : null;

  return (
    <Card
      className="mb-3 shadow-sm card-animate"
      style={{ cursor: "pointer" }}
      onClick={() => onSelect(eventType)}
    >
      <CardBody className="p-4">
        <div className="d-flex align-items-center gap-4">
          {/* Left column: accent icon circle + Select link */}
          <div className="d-flex flex-column align-items-center gap-2 flex-shrink-0">
            <div
              className="rounded-circle d-flex align-items-center justify-content-center"
              style={{
                width: 52,
                height: 52,
                background: `${eventType.color || "#3b82f6"}18`,
              }}
            >
              <i
                className="ri-calendar-event-line fs-22"
                style={{ color: eventType.color || "#3b82f6" }}
              />
            </div>
            <span className="text-primary fw-semibold fs-12 d-flex align-items-center">
              Select&nbsp;
              <i className="ri-arrow-right-s-line" />
            </span>
          </div>

          {/* Right column: title + description + meta footer (right-aligned) */}
          <div className="flex-grow-1 text-end">
            <h5 className="fw-bold mb-1 text-dark">{eventType.title}</h5>
            {eventType.description && (
              <p className="text-muted fs-13 mb-2 lh-base">
                {eventType.description}
              </p>
            )}
            <div className="d-flex justify-content-end flex-wrap gap-3">
              {noticeStr && (
                <span className="text-muted fs-12 d-flex align-items-center gap-1">
                  <i className="ri-alarm-line" />
                  {noticeStr}
                </span>
              )}
              <span className="text-muted fs-12 d-flex align-items-center gap-1">
                <i className={locationIcon} />
                {locationLabel}
              </span>
              <span className="text-muted fs-12 d-flex align-items-center gap-1">
                <i className="ri-time-line" />
                {durationLabel(eventType.duration_minutes)}
              </span>
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

// ─── Page component ────────────────────────────────────────────────────────
const EventSelectionPage = () => {
  document.title = "Book a Meeting";

  const { ownerSlug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const allActiveEventTypes = useSelector(selectActiveEventTypes);

  // Filter to this owner's event types (mock: match by ownerSlug field)
  const eventTypes = allActiveEventTypes.filter(
    (et) => et.owner_slug === ownerSlug,
  );

  // If slug doesn't match any owner in mock data, show all (dev convenience)
  const displayEventTypes =
    eventTypes.length > 0 ? eventTypes : allActiveEventTypes;

  // Derive a display name from the slug: "john-doe" → "John Doe"
  const ownerDisplayName = ownerSlug
    ? ownerSlug
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "Your Host";

  const handleSelectEventType = (et) => {
    dispatch(selectEventType(et.id));
    navigate(`/book/${ownerSlug}/${et.slug}`);
  };

  return (
    <div className="min-vh-100 bg-light py-5">
      <Container>
        <Row className="justify-content-center">
          <Col md={6} lg={5}>
            {/* ── Owner profile header ────────────────────────────────── */}
            <div className="text-center mb-4">
              <div
                className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3 bg-primary"
                style={{ width: 72, height: 72 }}
              >
                <span className="text-white fw-bold fs-24">
                  {ownerDisplayName.charAt(0)}
                </span>
              </div>
              <h4 className="fw-bold mb-1">{ownerDisplayName}</h4>
              <p className="text-muted fs-14 mb-0">
                Select a meeting type to get started
              </p>
            </div>

            <hr className="mb-4" />

            {/* ── Event type list ─────────────────────────────────────── */}
            {displayEventTypes.length === 0 ? (
              <Card className="border-0 shadow-sm text-center">
                <CardBody className="py-5">
                  <i className="ri-calendar-close-line display-5 text-muted" />
                  <h5 className="mt-3 text-muted">No meetings available</h5>
                  <p className="text-muted fs-14 mb-0">
                    {ownerDisplayName} currently has no active meeting types.
                  </p>
                </CardBody>
              </Card>
            ) : (
              displayEventTypes.map((et) => (
                <EventTypeCard
                  key={et.id}
                  eventType={et}
                  onSelect={handleSelectEventType}
                />
              ))
            )}

            {/* ── Footer ──────────────────────────────────────────────── */}
            <div className="text-center mt-4">
              <p className="text-muted fs-12 mb-0">
                <i className="ri-calendar-check-line me-1" />
                Powered by{" "}
                <strong className="text-primary">CalScheduler</strong>
              </p>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default EventSelectionPage;
