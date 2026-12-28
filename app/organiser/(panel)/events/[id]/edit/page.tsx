import { EventHeader } from "@/components/organiser/EventHeader";
import { notFound } from "next/navigation";
import { deleteEvent } from "@/app/organiser/actions";
import { EventForm } from "@/components/organiser/EventForm";
import { ActionButton } from "@/components/organiser/forms";
import { getEventSummary, listParticipants } from "@/lib/data";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const event = await getEventSummary(Number((await params).id));
  if (!event) notFound();
  // Real attendees from the database, for previewing their certificates.
  const { rows } = await listParticipants(event.id, "", 300);
  const people = rows.map((p) => ({ id: p.id, name: p.name, email: p.email, role: p.role, award: p.award, certificateId: p.certificateId }));

  return (
    <>
      <EventHeader event={event} />
      <EventForm event={event} people={people} />

      <section className="o-card o-card-row">
        <header>
          <h2>Delete event</h2>
          <p>
            {event.issued
              ? "This event has certificates, so it can't be deleted. Take it offline instead."
              : "Removes the event and its attendee list. This can't be undone."}
          </p>
        </header>
        <ActionButton
          action={deleteEvent.bind(null, event.id)}
          confirmTitle={`Delete ${event.name}?`}
          confirm="The event and its attendee list will be deleted. This can't be undone."
          confirmLabel="Delete event"
          danger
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
