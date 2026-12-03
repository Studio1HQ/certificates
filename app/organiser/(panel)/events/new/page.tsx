import Link from "next/link";
import { Crumbs, eventCrumbs } from "@/components/organiser/Crumbs";
import { EventForm } from "@/components/organiser/EventForm";

export const metadata = { title: "New event" };

export default function NewEventPage() {
  return (
    <>
      <Crumbs items={[{ label: "Overview", href: "/organiser" }, { label: "New event" }]} />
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
