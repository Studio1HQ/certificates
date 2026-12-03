// Fire-and-forget activity tracking from the browser.
export function trackAction(id: string, action: string) {
  try {
    const body = JSON.stringify({ id, action });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else void fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
  } catch {}
}
