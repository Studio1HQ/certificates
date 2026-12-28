"use client";

import { useEffect, useRef, useState } from "react";
import { ShareDialog, type ShareInfo } from "@/components/ShareDialog";
import { trackAction } from "@/lib/track-client";

type Format = "png" | "pdf" | "copy";

// A4 landscape at 300 dpi.
const PRINT_WIDTH = 3508;

async function capture(width: number) {
  const node = document.getElementById("certificate");
  if (!node) throw new Error("Certificate not found");
  const { toPng } = await import("html-to-image");
  await document.fonts.ready;
  // The file keeps the paper colour of its design: white, or ivory for the Buildathon.
  const backgroundColor = getComputedStyle(node).backgroundColor;
  const options = { pixelRatio: width / node.offsetWidth, cacheBust: true, backgroundColor };
  // The first pass warms up fonts and images in some browsers; the second is the one we keep.
  await toPng(node, options);
  return toPng(node, options);
}

// Rendering takes a moment, so the copy is prepared in advance and reused.
// Kept with its certificate's ID, because one visit can show several certificates.
let prepared: { id: string; blob: Promise<Blob> } | null = null;

function prepareCopy(id: string) {
  if (prepared?.id !== id) {
    const blob = capture(2400)
      .then((png) => fetch(png))
      .then((r) => r.blob())
      .catch((err) => {
        if (prepared?.id === id) prepared = null;
        throw err;
      });
    prepared = { id, blob };
  }
  return prepared!.blob;
}

// The A4 PDF, as a file: used for downloads and for attaching to shares.
async function makePdf(name: string, id: string, url: string): Promise<Blob> {
  const png = await capture(PRINT_WIDTH);
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: `Studio1 Certificate · ${name}`, subject: id, author: "Studio1", creator: "Studio1 Certification" });
  pdf.addImage(png, "PNG", 0, 0, 297, 210, undefined, "FAST");
  pdf.link(0, 0, 297, 210, { url });
  return pdf.output("blob");
}

function save(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
}

export function CertificateActions({ name, id, url, issuedAt, share }: { name: string; id: string; url: string; issuedAt: string; share: ShareInfo }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<Format | null>(null);
  const [imageCopied, setImageCopied] = useState(false);
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const base = `Studio1-Certificate-${name.replace(/[^\p{L}\p{N}]+/gu, "-")}-${id}`;

  // In India, like the issue date printed on the certificate.
  const issued = (part: "year" | "month") => new Intl.DateTimeFormat("en-GB", { [part]: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(issuedAt));
  const profileUrl = `https://www.linkedin.com/profile/add?${new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: `${share.credential} · ${share.event}`,
    organizationName: "Studio1",
    issueYear: issued("year"),
    issueMonth: issued("month"),
    certUrl: url,
    certId: id,
  })}`;

  async function download(format: Format) {
    setOpen(false);
    setBusy(format);
    setError("");
    try {
      trackAction(id, format === "png" ? "download_png" : "download_pdf");
      if (format === "png") {
        save(await capture(PRINT_WIDTH), `${base}.png`);
      } else {
        const blob = await makePdf(name, id, url);
        const href = URL.createObjectURL(blob);
        save(href, `${base}.pdf`);
        setTimeout(() => URL.revokeObjectURL(href), 10_000);
      }
    } catch {
      setError("The download didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function copyImage() {
    setOpen(false);
    setBusy("copy");
    setError("");
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("Clipboard images not supported");
      const blob = prepareCopy(id);
      try {
        // Passing the promise keeps the click's permission in Safari while the image renders.
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      } catch {
        // Browsers that don't accept a promise get the finished image instead.
        await navigator.clipboard.write([new ClipboardItem({ "image/png": await blob })]);
      }
      trackAction(id, "copy_image");
      setImageCopied(true);
      setTimeout(() => setImageCopied(false), 2200);
    } catch (err) {
      console.error("Copy image failed", err);
      setError("Your browser blocked copying the image. Use Download → PNG image instead.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="actions">
      <div className="dropdown" ref={root}>
        <button
          type="button"
          className="btn-primary btn-download"
          aria-haspopup="menu"
          aria-expanded={open}
          disabled={busy !== null}
          onClick={() => {
            if (!open) prepareCopy(id).catch(() => {});
            setOpen((v) => !v);
          }}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 3v9m0 0l-3.5-3.5M10 12l3.5-3.5M4 15.5h12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {busy === "copy" ? "Copying image…" : busy ? `Preparing ${busy.toUpperCase()}…` : imageCopied ? "Image copied" : "Download"}
          {busy || imageCopied ? null : (
            <svg className="chev" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M6 8l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
        {open ? (
          <div className="menu" role="menu">
            <button type="button" role="menuitem" onClick={() => download("pdf")}>
              <span className="menu-icon menu-pdf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 16.5h4" /></svg></span>
              <span>
                <strong>PDF document</strong>
                <small>A4 landscape, ready to print</small>
              </span>
            </button>
            <button type="button" role="menuitem" onClick={() => download("png")}>
              <span className="menu-icon menu-png"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="M20.5 15.5l-4.6-4.6a1.5 1.5 0 0 0-2.1 0L5 19.5" /></svg></span>
              <span>
                <strong>PNG image</strong>
                <small>High resolution, for LinkedIn and socials</small>
              </span>
            </button>
            <button type="button" role="menuitem" onClick={copyImage}>
              <span className="menu-icon menu-copy"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" /><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" /></svg></span>
              <span>
                <strong>Copy image</strong>
                <small>Paste straight into LinkedIn, WhatsApp or Slack</small>
              </span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Adds it to the person's LinkedIn profile, under Licenses & certifications. */}
      <a className="btn-ghost" href={profileUrl} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 20 20" aria-hidden="true" className="in-mark">
          <path d="M17 1.5H3A1.5 1.5 0 0 0 1.5 3v14A1.5 1.5 0 0 0 3 18.500h14a1.500 1.500 0 0 0 1.500-1.500V3A1.500 1.500 0 0 0 17 1.500zM6.600 15.800H4.100V7.800h2.500v8zM5.350 6.700a1.450 1.450 0 1 1 0-2.900 1.450 1.450 0 0 1 0 2.900zM16 15.800h-2.500v-3.900c0-.930-.020-2.130-1.300-2.130s-1.500 1.020-1.500 2.060v3.970H8.200v-8h2.400v1.090h.030c.330-.630 1.150-1.300 2.370-1.300 2.530 0 3 1.670 3 3.840v4.370z" fill="currentColor" />
        </svg>
        Add to profile
      </a>

      <ShareDialog
        open={sharing}
        onOpen={() => {
          prepareCopy(id).catch(() => {});
          setSharing(true);
        }}
        onClose={() => setSharing(false)}
        url={url}
        id={id}
        info={share}
        getImage={() => prepareCopy(id)}
        getPdf={() => makePdf(name, id, url)}
        fileBase={base}
      />

      {error ? <p className="actions-error" role="alert">{error}</p> : null}
    </div>
  );
}
