import Link from "next/link";

// Where you are in the dashboard: Overview › Studio1 Across the Campus › TMSL.
export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="o-crumbs">
        {items.map((it, i) => (
          <li key={`${it.label}-${i}`}>
            {it.href && i < items.length - 1 ? (
              <Link href={it.href}>{it.label}</Link>
            ) : (
              <span aria-current={i === items.length - 1 ? "page" : undefined}>{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// The trail for an event: series and edition when it has them.
export function eventCrumbs(e: { id: number; name: string; series: string; edition: string }, tail?: { label: string; href?: string }) {
  const items: { label: string; href?: string }[] = [{ label: "Overview", href: "/organiser" }];
  if (e.series) items.push({ label: e.series }, { label: e.edition || e.name, href: `/organiser/events/${e.id}` });
  else items.push({ label: e.edition ? `${e.name} · ${e.edition}` : e.name, href: `/organiser/events/${e.id}` });
  if (tail) items.push(tail);
  return items;
}
