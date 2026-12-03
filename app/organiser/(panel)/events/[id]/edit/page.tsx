import Link from "next/link";
import { Crumbs, eventCrumbs } from "@/components/organiser/Crumbs";
import { notFound } from "next/navigation";
import { deleteEvent } from "@/app/organiser/actions";
import { EventForm } from "@/components/organiser/EventForm";
import { EventTabs } from "@/components/organiser/EventTabs";
import { eventTitle } from "@/lib/types";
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
      <Crumbs items={eventCrumbs(event, { label: "Edit & preview" })} />
      <div className="o-head">
        <div>
          <h1>{eventTitle(event)}</h1>
          <p>Edit the details and preview the certificate. Changes apply to every certificate for this event.</p>
        </div>
      </div>
      <EventTabs eventId={event.id} />
      <EventForm event={event} people={people} />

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
