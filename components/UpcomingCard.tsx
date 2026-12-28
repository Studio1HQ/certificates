"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { Promo } from "@/lib/data";
import { BRAND_ORANGE, LOGO_INNER, LOGO_OUTER } from "./brand-paths";

// The Luma wordmark, as used on luma.com.
const LUMA_WORDMARK = "M38.53 260.65H.43V27.86h38.1zm86.46 2.77c-42.25 0-66.48-22.96-66.48-63V89.33h38.1v108.28c0 23.61 8.7 32.39 32.12 32.39 30.35 0 42.73-14.54 42.73-50.17v-90.5h38.1v171.33h-36.54v-29.91c-4.99 22.98-27.12 32.67-48.03 32.67m347.2-2.77H434.4V149.87c0-22.5-7.01-30.87-25.88-30.87-24.28 0-37.11 14.45-37.11 41.79v99.86h-37.79V149.87c0-21.93-7.23-30.87-24.94-30.87-31.59 0-38.05 32.96-38.05 41.79v99.86h-38.1V89.33h36.54v29.96c6.49-21.02 27.02-33.71 47.72-33.71 20.69 0 38.09 7.9 45.64 33.71 10.13-26.76 28.35-33.71 50.15-33.71 37.88 0 59.61 18.88 59.61 51.81zm76.65 2.77c-52.62 0-61.55-33.45-61.55-50.52 0-20.1 8.83-38.21 27.93-45.55 8.41-3.11 16.52-5.43 24.84-7.1 7.33-1.47 18.64-3.03 26.91-4.17l2.73-.38c14.38-2 29.67-9.21 29.67-18.62 0-16-20.51-18.39-32.74-18.39-13.87 0-23.64 3.57-27.53 10.05-3.49 6.46-3.73 7.97-4.62 13.6l-.62 4.43h-38.1l.68-5.61c1.35-11.14 3.41-19.03 6.48-24.83 10.54-20.39 31.77-30.75 63.08-30.75 26.11 0 44.63 8.23 53.26 15.94 5.31 4.6 9.1 9.84 11.89 16.46 5.84 12.36 6.32 20.63 6.32 29.4v86.43c0 8.07.78 14.97 2.31 20.5l1.76 6.35h-38.91l-.7-4.19c-.5-2.96-.67-19.75-.88-26.23-8.99 23.61-28.27 33.18-52.21 33.18m50.53-93.72c-7.97 6.11-20.47 9.6-38.62 13.23-31.27 5.78-36.54 13.06-36.54 27.22 0 12.5 10.63 20.26 27.75 20.26 33.23 0 47.41-15.48 47.41-51.77zm124.2-105.51C688.46 64.19 660 35.73 660 .62c0 35.11-28.46 63.57-63.57 63.57 35.11 0 63.57 28.46 63.57 63.57 0-35.11 28.46-63.57 63.57-63.57";

function LumaWordmark() {
  return (
    <svg className="tk-luma" viewBox="0 0 724 264" role="img" aria-label="Luma">
      <path fill="currentColor" d={LUMA_WORDMARK} />
    </svg>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function when(iso: string) {
  if (!iso) return "Date to be announced";
  const [y, m, d] = iso.split("-").map(Number);
  const day = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${day}, ${d} ${MONTHS[m - 1]} ${y}`;
}

// "12 – 26 Dec 2026" for a multi-day event.
function span(start: string, end: string) {
  if (!start || !end || end === start) return when(start);
  const [y1, m1, d1] = start.split("-").map(Number);
  const [y2, m2, d2] = end.split("-").map(Number);
  if (y1 === y2 && m1 === m2) return `${d1} – ${d2} ${MONTHS[m2 - 1]} ${y2}`;
  if (y1 === y2) return `${d1} ${MONTHS[m1 - 1]} – ${d2} ${MONTHS[m2 - 1]} ${y2}`;
  return `${d1} ${MONTHS[m1 - 1]} ${y1} – ${d2} ${MONTHS[m2 - 1]} ${y2}`;
}

// A Luma link gets the Luma wordmark; any other link (an event's own site) is named by its host.
function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// The next Studio1 event as a ticket on the certificate site. The stub carries a QR code to the Luma page;
// until registration opens it is blurred. The ticket stays until closed, and closing hides it for that event.
export function UpcomingCard({ promo }: { promo: Promo }) {
  const key = `s1-promo-dismissed-${promo.id}`;
  const [shown, setShown] = useState(false);
  const [closed, setClosed] = useState(false);
  const [qr, setQr] = useState("");
  const [torn, setTorn] = useState(false);
  const [tug, setTug] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(key)) {
        setClosed(true);
        return;
      }
    } catch {}
    const t = setTimeout(() => setShown(true), 1200);
    return () => clearTimeout(t);
  }, [key]);

  useEffect(() => {
    // Without a link the code is only a blurred placeholder, so it points at nothing useful on purpose.
    QRCode.toDataURL(promo.url || "https://luma.com", { margin: 0, width: 240, errorCorrectionLevel: "M", color: { dark: "#1c1917", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [promo.url]);

  function dismiss() {
    setShown(false);
    setTimeout(() => setClosed(true), 450); // after the fade
    try {
      localStorage.setItem(key, "1");
    } catch {}
  }

  // Clicking a live ticket rips the stub off along the perforation, then opens Luma
  // (still within the click's user activation, so the new tab isn't blocked).
  function tear(event: React.MouseEvent<HTMLAnchorElement>) {
    if (torn) return;
    event.preventDefault();
    setTorn(true);
    setTimeout(() => {
      window.open(promo.url, "_blank", "noopener,noreferrer");
      setTimeout(() => setTorn(false), 500);
    }, 650);
  }

  // Before registration opens, the perforation holds: the stub only tugs.
  function tugStub() {
    if (tug) return;
    setTug(true);
    setTimeout(() => setTug(false), 450);
  }

  if (closed) return null;

  const open = Boolean(promo.url);
  const host = hostOf(promo.url);
  const luma = !open || /(^|\.)(lu\.ma|luma\.com)$/.test(host);
  const stub = (
    <>
      <span className="tk-admit">{promo.live ? "Live now" : "Admit one"}</span>
      <span className={`tk-qr${open ? "" : " is-soon"}`}>
        {qr ? <img src={qr} alt={open ? (luma ? "QR code to register on Luma" : `QR code to ${host}`) : ""} /> : null}
      </span>
      <span className="tk-reg">
        {luma ? (
          <>
            {open ? "Register on" : "Opens soon on"}
            <LumaWordmark />
          </>
        ) : (
          <>
            {promo.live ? "Follow it on" : "Details on"}
            <b className="tk-host">{host}</b>
          </>
        )}
      </span>
    </>
  );

  return (
    <aside className={`promo${shown ? " is-shown" : ""}${torn ? " is-torn" : ""}${tug ? " is-tug" : ""}`} aria-label="Upcoming Studio1 event" aria-hidden={!shown}>
      <div className="tk">
        <div className="tk-body">
          <div className="tk-top">
            <span className="tk-pill">
              <svg viewBox="0 0 160 160" aria-hidden="true">
                <path d={LOGO_INNER} fill="#ffffff" />
                <path fillRule="evenodd" d={LOGO_OUTER} fill={BRAND_ORANGE} />
              </svg>
              {promo.live ? "Happening now" : "A Studio1 event"}
            </span>
            {promo.logo ? <img className="tk-logo" src={promo.logo} alt={promo.partner || ""} /> : null}
          </div>
          <p className="tk-title">{promo.name}</p>
          {promo.venue ? (
            <p className="tk-sub">
              {promo.venue}
            </p>
          ) : null}
          <div className="tk-foot">
            <span>{promo.endDate ? span(promo.date, promo.endDate) : when(promo.date)}</span>
          </div>
        </div>

        {open ? (
          <a className="tk-stub" href={promo.url} target="_blank" rel="noopener noreferrer" onClick={tear} tabIndex={shown ? 0 : -1}>
            {stub}
          </a>
        ) : (
          <div className="tk-stub" onClick={tugStub}>
            {stub}
          </div>
        )}
      </div>

      <button type="button" className="tk-close" aria-label="Close" onClick={dismiss} tabIndex={shown ? 0 : -1}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </aside>
  );
}
