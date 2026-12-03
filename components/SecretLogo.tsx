"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

const DOUBLE_MS = 320;

// The Studio1 logo, with a hidden way in for organisers: double-click (or double-tap) opens the
// organiser sign-in. A single click still does what the logo normally does (go home, if `href` is set).
// The organiser area stays password-protected; this only keeps its address out of sight.
export function SecretLogo({ children, href, className }: { children: React.ReactNode; href?: string; className?: string }) {
  const router = useRouter();
  const last = useRef(0);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  function onClick(e: React.MouseEvent<HTMLElement>) {
    e.preventDefault();
    const now = Date.now();
    if (now - last.current < DOUBLE_MS) {
      last.current = 0;
      if (pending.current) clearTimeout(pending.current);
      router.push("/organiser");
      return;
    }
    last.current = now;
    if (href) pending.current = setTimeout(() => router.push(href), DOUBLE_MS);
  }

  const Tag = href ? "a" : "span";
  return (
    <Tag
      className={className}
      href={href}
      onClick={onClick}
      onDoubleClick={(e) => e.preventDefault()}
      style={{ userSelect: "none", WebkitUserSelect: "none", WebkitTapHighlightColor: "transparent", touchAction: "manipulation", WebkitTouchCallout: "none" }}
    >
      {children}
    </Tag>
  );
}
