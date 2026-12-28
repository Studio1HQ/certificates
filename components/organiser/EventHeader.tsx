import { setPublished } from "@/app/organiser/actions";
import { BackLink } from "@/components/organiser/BackLink";
import { EventTabs } from "@/components/organiser/EventTabs";
import { ActionButton } from "@/components/organiser/forms";
import type { EventSummary } from "@/lib/data";
import { eventTitle, formatDate, KIND_LABELS } from "@/lib/types";

// The same header on every event page: what the event is, whether it's live, and its two tabs.
export function EventHeader({ event }: { event: EventSummary }) {
  const live = event.published;
  return (
    <header className="o-ehead">
      <BackLink href="/organiser" label="Overview" className="o-phone-only" />

      <div className="o-ehead-row">
        <div className="o-ehead-main">
          <h1>
            {eventTitle(event)} <span className={`o-pill${live ? " is-live" : ""}`}>{live ? "Live" : "Draft"}</span>
          </h1>
          <p>{[KIND_LABELS[event.kind], formatDate(event.startsOn), event.venue].filter(Boolean).join(" · ")}</p>
        </div>

        <div className="o-ehead-end">
          <EventTabs eventId={event.id} />
          <ActionButton
            action={setPublished.bind(null, event.id, !live)}
            className={live ? "o-btn" : "o-btn o-btn-dark"}
            pending={live ? "Taking offline…" : "Going live…"}
            confirmTitle={live ? "Take this event offline?" : "Make this event live?"}
            confirm={
              live
                ? "Nobody will be able to find or open its certificates until you make it live again, including links already shared."
                : "Attendees will be able to find their certificates with their email, and certificate links will open."
            }
            confirmLabel={live ? "Take offline" : "Go live"}
            danger={live}
          >
            {live ? "Take offline" : "Go live"}
          </ActionButton>
        </div>
      </div>
    </header>
  );
}
