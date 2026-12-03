"use client";

import { useEffect, useRef, useState } from "react";
import { EVENT } from "@/lib/event";

const HASHTAGS = ["#Studio1", "#Studio1AcrossTheCampus", "#Studio1Certified", "#RCCIIT", "#ACM", "#AI", "#OpenSource", "#LearningInPublic"];

export function buildCaption(url: string) {
  const hosts = EVENT.hosts.map((h) => h.name).join(" and ");
  return [
    `I'm happy to share that I've received a Certificate of Participation from Studio1 for attending ${EVENT.name} at ${EVENT.venue}, held in partnership with the ${EVENT.partner}.`,
    `The session covered AI, open-source models and what's next in tech. Thank you to ${hosts} for hosting, and to the ${EVENT.partner} for bringing it to campus.`,
    `Verify my certificate: ${url}`,
    HASHTAGS.join(" "),
  ].join("\n\n");
}

// X allows 280 characters, so it gets a shorter version.
function shortCaption() {
  return `I've earned a Certificate of Participation from Studio1 for ${EVENT.name} at ${EVENT.venue}. #Studio1 #Studio1Certified #AI #OpenSource`;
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
  onClose,
  url,
  onCopyImage,
  imageCopied,
  copyingImage,
}: {
  open: boolean;
  onClose: () => void;
  url: string;
  onCopyImage: () => void;
  imageCopied: boolean;
  copyingImage: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [caption, setCaption] = useState(() => buildCaption(url));
  const [note, setNote] = useState("");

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

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      flash("Caption copied");
    } catch {
      flash("Couldn't copy the caption. Select it and copy it yourself.");
    }
  }

  async function shareTo(network: Network) {
    const u = encodeURIComponent(url);
    const links: Record<Network, string> = {
      linkedin: `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(caption)}`,
      x: `https://x.com/intent/post?text=${encodeURIComponent(shortCaption())}&url=${u}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(caption)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    };
    // Some networks ignore pre-filled text, so the caption is also on the clipboard to paste.
    if (network === "linkedin" || network === "facebook") {
      try {
        await navigator.clipboard.writeText(caption);
        flash("Caption copied. Paste it into your post.");
      } catch {}
    }
    window.open(links[network], "_blank", "noopener,noreferrer,width=720,height=720");
  }

  return (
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
            <p>A caption is ready for you. Edit it however you like.</p>
          </div>
          <button type="button" className="share-close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </header>

        <label className="share-label" htmlFor="share-caption">
          Caption
          <span>{caption.length} characters</span>
        </label>
        <textarea id="share-caption" className="share-caption" value={caption} onChange={(e) => setCaption(e.target.value)} rows={10} spellCheck />

        <div className="share-copy">
          <button type="button" className="btn-ghost" onClick={copyCaption}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="8.5" y="8.5" width="12" height="12" rx="2.5" />
              <path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" />
            </svg>
            Copy caption
          </button>
          <button type="button" className="btn-ghost" onClick={onCopyImage} disabled={copyingImage}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
              <circle cx="9" cy="10" r="1.6" />
              <path d="M20.5 15.5l-4.6-4.6a1.5 1.5 0 0 0-2.1 0L5 19.5" />
            </svg>
            {copyingImage ? "Copying image…" : imageCopied ? "Image copied" : "Copy image"}
          </button>
        </div>

        <p className="share-label">Share on</p>
        <div className="share-networks">
          {NETWORKS.map((n) => (
            <button key={n.key} type="button" className={`share-net share-${n.key}`} onClick={() => shareTo(n.key)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[n.key]} />
              </svg>
              {n.label}
            </button>
          ))}
        </div>

        <p className="share-tip" role="status">
          {note || "Tip: copy the image first, then paste it into your post with the caption."}
        </p>
      </div>
    </dialog>
  );
}
