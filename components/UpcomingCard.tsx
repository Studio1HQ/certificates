"use client";

import { useEffect, useState } from "react";
import type { Promo } from "@/lib/data";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function when(iso: string) {
  if (!iso) return "Date to be announced";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// A small card that slides in on the certificate site, inviting people to register for the next event on Luma.
// Dismissing it hides that event's card for good on this browser.
export function UpcomingCard({ promo }: { promo: Promo }) {
  const key = `s1-promo-dismissed-${promo.id}`;
  const [shown, setShown] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(key)) return;
    } catch {}
    const t = setTimeout(() => setShown(true), 1400);
    return () => clearTimeout(t);
  }, [key]);

  function dismiss() {
    setShown(false);
    try {
      localStorage.setItem(key, "1");
    } catch {}
  }

  return (
    <aside className={`promo${shown ? " is-shown" : ""}`} aria-label="Upcoming Studio1 event" aria-hidden={!shown}>
      <div className="promo-tab" aria-hidden="true" />
      <div className="promo-body">
        <div className="promo-top">
          <p className="promo-eyebrow">Upcoming · Register on</p>
          <span className="promo-luma" aria-label="Luma">
            <img src="/partners/luma.png" alt="" width={18} height={18} />
            luma
          </span>
          <button type="button" className="promo-close" aria-label="Dismiss" onClick={dismiss} tabIndex={shown ? 0 : -1}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="promo-main">
          {promo.logo ? (
            <span className="promo-logo">
              <img src={promo.logo} alt={promo.partner || ""} />
            </span>
          ) : null}
          <div className="promo-text">
            <p className="promo-title">{promo.title}</p>
            <p className="promo-meta">
              {when(promo.date)}
              {promo.venue ? ` · ${promo.venue}` : ""}
            </p>
          </div>
        </div>

        <a className="promo-cta" href={promo.url} target="_blank" rel="noopener noreferrer" tabIndex={shown ? 0 : -1}>
          Register
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 17 17 7M8 7h9v9" />
          </svg>
        </a>
      </div>
    </aside>
  );
}
