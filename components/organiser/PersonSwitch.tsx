"use client";

import { useRouter } from "next/navigation";

// Moves between one person's roles at an event, each with its own certificate.
export function PersonSwitch({ id, options }: { id: number; options: { id: number; label: string }[] }) {
  const router = useRouter();
  return (
    <select className="o-select o-select-pick" aria-label="Certificate to show" value={id} onChange={(e) => router.push(`/organiser/participants/${e.target.value}`)}>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
