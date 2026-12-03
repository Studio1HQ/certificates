import { setPublished } from "@/app/organiser/actions";
import { Crumbs, eventCrumbs } from "@/components/organiser/Crumbs";
import { EventTabs } from "@/components/organiser/EventTabs";
import { ActionButton } from "@/components/organiser/forms";
import type { EventSummary } from "@/lib/data";
import { eventTitle, formatDate, KIND_LABELS } from "@/lib/types";

const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {d}
  </svg>
);

// The same header on every event page: where you are, what the event is, and its actions.
export function EventHeader({ event, tail }: { event: EventSummary; tail?: string }) {
  return (
    <header className="o-ehead">
      <Crumbs items={eventCrumbs(event, tail ? { label: tail } : undefined)} />

      <div className="o-ehead-row">
        <div className="o-ehead-main">
          <div className="o-ehead-title">
            <h1>{eventTitle(event)}</h1>
            <span className={`o-pill ${event.published ? "o-pill-green" : "o-pill-grey"}`}>{event.published ? "Live" : "Draft"}</span>
          </div>
          <ul className="o-ehead-meta">
            <li>
              <Icon d={<path d="M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />} />
              {KIND_LABELS[event.kind]}
            </li>
            <li>
              <Icon
                d={
                  <>
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </>
                }
              />
              {formatDate(event.startsOn)}
            </li>
            {event.venue ? (
              <li>
                <Icon
                  d={
                    <>
                      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
                      <circle cx="12" cy="10" r="3" />
                    </>
                  }
                />
                {event.venue}
              </li>
            ) : null}
          </ul>
        </div>

        <div className="o-ehead-actions">
          <a className="o-btn" href={`/organiser/events/${event.id}/export`}>
            <Icon d={<path d="M12 15V3M7 10l5 5 5-5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />} />
            Export CSV
          </a>
          <ActionButton
            action={setPublished.bind(null, event.id, !event.published)}
            className={event.published ? "o-btn" : "o-btn o-btn-dark"}
            pending={event.published ? "Taking offline…" : "Going live…"}
            confirmTitle={event.published ? "Take this event offline?" : "Make this event live?"}
            confirm={
              event.published
                ? "Attendees won't be able to find their certificates until you make it live again. Certificate links already shared keep working."
                : "Attendees will be able to find their certificates on the site with their email."
            }
            confirmLabel={event.published ? "Take offline" : "Go live"}
            danger={event.published}
          >
            {event.published ? "Take offline" : "Go live"}
          </ActionButton>
        </div>
      </div>

      <EventTabs eventId={event.id} />
    </header>
  );
}
