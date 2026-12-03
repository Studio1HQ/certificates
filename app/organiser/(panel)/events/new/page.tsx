import Link from "next/link";
import { EventForm } from "@/components/organiser/EventForm";
import { listTemplates } from "@/lib/data";

export const metadata = { title: "New event" };

export default async function NewEventPage() {
  const templates = await listTemplates();
  return (
    <>
      <Link href="/organiser" className="o-back">
        ← Events
      </Link>
      <div className="o-head">
        <div>
          <h1>New event</h1>
          <p>Set up the details once. Every certificate for this event uses them.</p>
        </div>
      </div>
      <EventForm templates={templates} />
    </>
  );
}
