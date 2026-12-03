"use client";

import { useEffect, useState } from "react";

const KEY = "s1-theme";

// Runs before the page paints, so the saved theme shows with no flash.
export const THEME_SCRIPT = `(function(){try{var d=localStorage.getItem("${KEY}")==="dark";document.documentElement.setAttribute("data-o-theme",d?"dark":"light")}catch(e){}})();`;

let audio: AudioContext | null = null;

// A quiet, short tap, like a physical switch: a few milliseconds of filtered noise
// over a soft low "thock". No beep. Synthesised, so there's no audio file to load.
function playClick(toDark: boolean) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    const ctx = audio;
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime + 0.002;

    // The tick: 8ms of noise, band-passed so it sounds crisp, not hissy.
    const len = Math.floor(ctx.sampleRate * 0.008);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const tick = ctx.createBufferSource();
    tick.buffer = buffer;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = toDark ? 2600 : 3400;
    band.Q.value = 1.2;
    const tickGain = ctx.createGain();
    tickGain.gain.value = 0.22;
    tick.connect(band).connect(tickGain).connect(ctx.destination);
    tick.start(t);

    // The body: a very soft, low thump that gives the tap some weight.
    const body = ctx.createOscillator();
    body.type = "sine";
    body.frequency.setValueAtTime(toDark ? 150 : 190, t);
    body.frequency.exponentialRampToValueAtTime(90, t + 0.03);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.06, t + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    body.connect(bodyGain).connect(ctx.destination);
    body.start(t);
    body.stop(t + 0.04);
  } catch {}
}

// One click switches between light and dark: no menu.
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.getAttribute("data-o-theme") === "dark");
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    playClick(next);
    const apply = () => document.documentElement.setAttribute("data-o-theme", next ? "dark" : "light");
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (doc.startViewTransition && !still) doc.startViewTransition(apply);
    else apply();
    try {
      localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      type="button"
      className={`o-theme-dot ${className}`}
      onClick={toggle}
      role="switch"
      aria-checked={dark}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.25" className="o-theme-ring" />
        <path d="M12 3.75a8.25 8.25 0 0 1 0 16.5z" className="o-theme-half" />
      </svg>
    </button>
  );
}
