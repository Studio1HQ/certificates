import Link from "next/link";

export default function OrganiserNotFound() {
  return (
    <section className="o-nf">
      <p className="o-nf-code" aria-hidden="true">
        404
      </p>
      <h1>This page doesn&apos;t exist</h1>
      <p>The event, attendee or template may have been deleted, or the link is incomplete.</p>
      <div className="o-nf-actions">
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
