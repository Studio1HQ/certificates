import Link from "next/link";

export default function OrganiserNotFound() {
  return (
    <section className="o-empty">
      <h3>This page doesn&apos;t exist</h3>
      <p>The event or attendee may have been deleted, or the link is incomplete.</p>
      <div className="o-actions">
        <Link href="/organiser" className="o-btn o-btn-primary">
          Back to overview
        </Link>
        <Link href="/organiser/events/new" className="o-btn">
          New event
        </Link>
      </div>
    </section>
  );
}
