/** First-party counts only: a random id per tab, no cookies, nothing personal. */
export type TrackType = "visit" | "section" | "blend" | "whatsapp" | "profile" | "review";

function session() {
  try {
    const k = "noir.session";
    let id = sessionStorage.getItem(k);
    if (!id) sessionStorage.setItem(k, (id = crypto.randomUUID()));
    return id;
  } catch {
    return "private";
  }
}

function send(url: string, body: object) {
  const json = JSON.stringify(body);
  if (!navigator.sendBeacon?.(url, new Blob([json], { type: "application/json" })))
    fetch(url, { method: "POST", body: json, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
}

const seen = new Set<string>();

export function track(type: TrackType, detail?: string, once = false) {
  const key = `${type}:${detail}`;
  if (once && seen.has(key)) return;
  seen.add(key);
  let referrer: string | undefined;
  if (type === "visit" && document.referrer) {
    const host = new URL(document.referrer).hostname;
    if (host !== location.hostname) referrer = host;
  }
  send("/api/track", { type, detail, session: session(), referrer });
}

export function recordOrder(order: {
  ref: string;
  kind: "order" | "event";
  items: { slug: string; qty: number }[];
  bottles: number;
  occasion?: string;
  hasProfile?: boolean;
  goals?: string[];
}) {
  send("/api/orders", { ...order, session: session() });
}
