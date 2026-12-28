import type { Metadata } from "next";
import { Suspense } from "react";
import { logout } from "@/app/organiser/actions";
import { NavProgress } from "@/components/organiser/NavProgress";
import { Nudge } from "@/components/organiser/Nudge";
import { Sidebar } from "@/components/organiser/Sidebar";
import { requireAdmin } from "@/lib/admin-session";
import { listEvents } from "@/lib/data";
import "../dashboard.css";

export const metadata: Metadata = {
  title: { default: "Organiser", template: "%s · Organiser" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function OrganiserLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  // The sidebar still renders if the database is slow; the page shows its own error.
  const events = await listEvents().catch(() => []);

  return (
    <div className="o-app">
      <Nudge />
      <Suspense>
        <NavProgress />
      </Suspense>
      <Sidebar events={events.map((e) => ({ id: e.id, name: e.name, kind: e.kind, series: e.series, edition: e.edition, published: e.published, startsOn: e.startsOn, due: e.due }))} logout={logout} />
      <div className="o-content">
        <main className="o-main">{children}</main>
      </div>
    </div>
  );
}
