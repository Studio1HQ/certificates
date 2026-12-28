"use client";

import { useEffect, useRef, useState } from "react";
import { trackAction } from "@/lib/track-client";
import { isVenue } from "@/lib/types";

export type ShareInfo = {
  event: string;
  venue: string;
  partner: string;
  hosts: string[];
  credential: string;
  kind: string;
  role: string; // participant, winner, mentor…
  roleLabel: string; // "Mentor"
  award: string | null;
  sessions: string[];
};

// "Studio1 Across the Campus" -> "#Studio1AcrossTheCampus"
const tag = (s: string) =>
  "#" +
  s
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");

function hashtags(info: ShareInfo) {
  return [...new Set(["#Studio1", tag(info.event)])].join(" ");
}

const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

// The first line says plainly what happened: attended, won, mentored…
function headline(info: ShareInfo) {
  const at = info.venue ? ` at ${info.venue}` : "";
  if (info.role === "winner") return `Won ${info.award?.trim() || "first place"} at ${info.event}${at}.`;
  if (info.role === "track_winner") return `Won the ${info.award?.trim() ? info.award.trim().replace(/\s+track$/i, "") + " track" : "track prize"} at ${info.event}${at}.`;
  if (info.role === "finalist") return `Finished in the Top 30 at ${info.event}${at}.`;
  if (info.role === "runner_up") return `Finished ${info.award?.trim() || "runner-up"} at ${info.event}${at}.`;
  const verbs: Record<string, string> = {
    mentor: "Mentored at",
    judge: "Judged at",
    speaker: "Spoke at",
    volunteer: "Volunteered at",
    organizer: "Helped organise",
  };
  return `${verbs[info.role] ?? "Attended"} ${info.event}${at}.`;
}

// LinkedIn, WhatsApp and Facebook.
export function buildCaption(url: string, info: ShareInfo) {
  const lines: string[] = [];
  let first = headline(info);
  if (info.partner && !isVenue(info, info.partner)) first = first.replace(/\.$/, `, organised with the ${info.partner}.`);
  // For a hackathon these are its themes, which would only pad out a personal post.
  if (info.sessions.length && info.kind !== "hackathon") first += ` Sessions: ${joinNames(info.sessions)}.`;
  lines.push(first);
  if (info.hosts.length) lines.push(`Thanks to ${joinNames(info.hosts)} from Studio1 for hosting.`);
  lines.push(`Certificate: ${url}`);
  lines.push(hashtags(info));
  return lines.join("\n\n");
}

// X: one short post, within 280 characters (links count as 23).
function shortCaption(url: string, info: ShareInfo) {
  const head = headline(info).replace(/\.$/, " with @Studio1HQ.");
  return `${head}\n\nCertificate: ${url}\n\n#Studio1`;
}

const ICONS = {
  linkedin:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  x: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
  whatsapp:
    "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z",
  facebook:
    "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
};

type Network = keyof typeof ICONS;

const NETWORKS: { key: Network; label: string }[] = [
  { key: "linkedin", label: "LinkedIn" },
  { key: "x", label: "X" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "facebook", label: "Facebook" },
];

export function ShareDialog({
  open,
  onOpen,
  onClose,
  url,
  id,
  info,
  getImage,
  getPdf,
  fileBase,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  url: string;
  id: string;
  info: ShareInfo;
  getImage: () => Promise<Blob>;
  getPdf: () => Promise<Blob>;
  fileBase: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const caption = buildCaption(url, info);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [attach, setAttach] = useState<"image" | "pdf">("image");
  // Read after mounting: the server can't know the device, and the two must print the same text first.
  const [isMac, setIsMac] = useState(false);
  useEffect(() => setIsMac(/Mac|iPhone|iPad/.test(navigator.userAgent)), []);

  async function makeFile(as = attach) {
    if (as === "pdf") return new File([await getPdf()], `${fileBase}.pdf`, { type: "application/pdf" });
    return new File([await getImage()], `${fileBase}.png`, { type: "image/png" });
  }

  function download(file: File) {
    const href = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = href;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 10_000);
  }

  // The device share sheet (phones, Chrome and Edge on Windows) can attach the image itself.
  useEffect(() => {
    try {
      const probe = new File([new Blob(["x"], { type: "image/png" })], "probe.png", { type: "image/png" });
      setCanShareFiles(typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] }));
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  async function shareNative() {
    setBusy(true);
    try {
      const file = await makeFile();
      trackAction(id, "share_native");
      if (navigator.canShare && !navigator.canShare({ files: [file] })) throw new Error("unsupported");
      await navigator.share({ files: [file], text: caption, title: `${info.credential} · ${info.event}` });
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") flash("Sharing didn't work here. Use a button below instead.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function flash(text: string) {
    setNote(text);
    setTimeout(() => setNote(""), 2600);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      flash("Link copied");
    } catch {
      flash("Copy the link from the address bar.");
    }
  }

  async function shareTo(network: Network, as = attach) {
    const u = encodeURIComponent(url);
    const links: Record<Network, string> = {
      linkedin: `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(caption)}`,
      x: `https://x.com/intent/post?text=${encodeURIComponent(shortCaption(url, info))}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(caption)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    };
    trackAction(id, `share_${network}`);

    // Share links can't carry files. An image goes on the clipboard (paste it into the post);
    // a PDF is downloaded so it can be attached. Facebook doesn't prefill text, so it gets the caption too.
    setBusy(true);
    try {
      if (as === "pdf") {
        download(await makeFile(as));
        flash("PDF downloaded. Attach it to your post.");
      } else {
        const image = getImage();
        const text: Record<string, Blob> = network === "facebook" ? { "text/plain": new Blob([caption], { type: "text/plain" }) } : {};
        try {
          // Passing the promise keeps the click's permission in Safari while the image renders.
          await navigator.clipboard.write([new ClipboardItem({ "image/png": image, ...text })]);
        } catch {
          // Browsers that don't accept a promise get the finished image instead.
          await navigator.clipboard.write([new ClipboardItem({ "image/png": await image, ...text })]);
        }
        flash(`Image copied. Press ${isMac ? "⌘" : "Ctrl"} + V in your post to attach it.`);
      }
    } catch {
      flash("Opening the post. Use Download to save the certificate and attach it.");
    } finally {
      setBusy(false);
    }
    // Not "noopener": with it, open() always answers null, which looks the same as a blocked window.
    const win = window.open(links[network], "_blank", "width=760,height=760");
    if (win) win.opener = null;
    else window.location.href = links[network];
  }

  return (
    <>
    <div className="quick" role="group" aria-label="Share your certificate">
      <p className="quick-head">
        <span>Share it</span>
        <span role="status">{open ? "" : note || (busy ? "Preparing your certificate…" : "")}</span>
      </p>
      <div className="quick-row">
        {NETWORKS.filter((n) => n.key !== "facebook").map((n) => (
          <button key={n.key} type="button" className={`quick-btn quick-${n.key}`} aria-label={`Share on ${n.label}`} title={`Share on ${n.label}`} disabled={busy} onClick={() => shareTo(n.key, "image")}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={ICONS[n.key]} />
            </svg>
          </button>
        ))}
        <button type="button" className="quick-btn quick-line" aria-label="Copy link" title="Copy link" onClick={copyLink}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10 13.5a4.5 4.5 0 0 0 6.6.4l2.6-2.6a4.5 4.5 0 0 0-6.4-6.4l-1.4 1.4M14 10.5a4.5 4.5 0 0 0-6.6-.4l-2.6 2.6a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4" />
          </svg>
        </button>
        <button type="button" className="quick-btn quick-line" aria-label="More ways to share" title="More ways to share" aria-haspopup="dialog" onClick={onOpen}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5.5 12h.01M12 12h.01M18.5 12h.01" strokeWidth="2.8" />
          </svg>
        </button>
      </div>
    </div>
    <dialog
      ref={ref}
      className="share"
      aria-labelledby="share-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="share-panel">
        <header className="share-head">
          <div>
            <h2 id="share-title">Share your certificate</h2>
            <p>Post it with a ready-made caption and your certificate attached.</p>
          </div>
          <button type="button" className="share-close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </header>

        <div className="share-attach" role="radiogroup" aria-label="Attach">
          <span>Attach</span>
          <div className="share-seg">
            <button type="button" role="radio" aria-checked={attach === "image"} className={attach === "image" ? "is-on" : ""} onClick={() => setAttach("image")}>
              Image
            </button>
            <button type="button" role="radio" aria-checked={attach === "pdf"} className={attach === "pdf" ? "is-on" : ""} onClick={() => setAttach("pdf")}>
              PDF
            </button>
          </div>
        </div>

        {canShareFiles ? (
          <button type="button" className="share-native" onClick={shareNative} disabled={busy}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 12.5V3.5m0 0L6.5 7M10 3.5L13.5 7M5 10.5v4A2 2 0 0 0 7 16.5h6a2 2 0 0 0 2-2v-4" />
            </svg>
            Share with {attach === "pdf" ? "PDF" : "image"} attached
          </button>
        ) : null}

        <div className="share-networks">
          {NETWORKS.map((n) => (
            <button key={n.key} type="button" className={`share-net share-${n.key}`} onClick={() => shareTo(n.key)} disabled={busy}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[n.key]} />
              </svg>
              {n.label}
            </button>
          ))}
        </div>

        <p className="share-tip" role="status">
          {note || (busy ? `Preparing your certificate ${attach === "pdf" ? "PDF" : "image"}…` : "")}
        </p>
        <p className="share-hint">
          {attach === "pdf"
            ? "The PDF is downloaded for you. Attach it to the post."
            : `The image is copied for you. Press ${isMac ? "⌘" : "Ctrl"} + V in the post to attach it.`}
        </p>
      </div>
    </dialog>
    </>
  );
}
