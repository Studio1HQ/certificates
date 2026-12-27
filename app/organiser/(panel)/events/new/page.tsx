import { BackLink } from "@/components/organiser/BackLink";
import { EventForm } from "@/components/organiser/EventForm";

export const metadata = { title: "New event" };

export default function NewEventPage() {
  return (
    <>
      <BackLink href="/organiser" label="Overview" />
      <div className="o-head">
        <div>
          <h1>New event</h1>
          <p>Set up the details once. Every certificate for this event uses them.</p>
        </div>
      </div>
      <EventForm />
    </>
  );
}
