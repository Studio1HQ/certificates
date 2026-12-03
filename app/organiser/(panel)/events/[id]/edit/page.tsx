import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteEvent } from "@/app/organiser/actions";
import { EventForm } from "@/components/organiser/EventForm";
import { ActionButton } from "@/components/organiser/forms";
import { getEventSummary } from "@/lib/data";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const event = await getEventSummary(Number((await params).id));
  if (!event) notFound();

  return (
    <>
      <Link href={`/organiser/events/${event.id}`} className="o-back">
        ← {event.name}
      </Link>
      <div className="o-head">
        <div>
          <h1>Edit event</h1>
          <p>Changes show on every certificate for this event straight away.</p>
        </div>
      </div>
      <EventForm event={event} />

      <section className="o-card o-danger">
        <header className="o-card-head">
          <h2>Delete event</h2>
          <p>
            {event.issued
              ? "This event has certificates, so it can't be deleted. Take it offline by unticking Live instead."
              : "Removes the event and its attendee list. This can't be undone."}
          </p>
        </header>
        <ActionButton
          action={deleteEvent.bind(null, event.id)}
          confirm={`Delete ${event.name} and its attendee list?`}
          className="o-btn o-btn-danger"
          pending="Deleting…"
          disabled={event.issued > 0}
        >
          Delete event
        </ActionButton>
      </section>
    </>
  );
}
