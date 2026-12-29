"use client";

import type { ReactNode } from "react";
import { hasProfile } from "@/lib/profile";
import { getOrder, setQuantity, useOrder } from "@/lib/store";
import { recordOrder, track } from "@/lib/track";
import { link, orderMessage } from "@/lib/whatsapp";
import type { LiveBlend } from "@/lib/blends";

export const plural = (n: number) => `${n} ${n === 1 ? "bottle" : "bottles"}`;
export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export function WhatsAppIcon() {
  return (
    <svg className="wa" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2Zm0 1.8a8.13 8.13 0 1 1-4.3 15.02l-.3-.19-3.03.88.9-2.95-.2-.31A8.12 8.12 0 0 1 12.05 3.8ZM8.4 7.33c-.17 0-.45.06-.69.32-.23.26-.9.88-.9 2.13 0 1.26.92 2.48 1.05 2.65.13.17 1.8 2.86 4.43 3.9 2.2.86 2.64.69 3.11.65.48-.05 1.54-.63 1.76-1.24.21-.6.21-1.12.15-1.23-.07-.11-.24-.17-.5-.3l-1.78-.87c-.24-.09-.41-.13-.58.13-.18.26-.67.86-.83 1.03-.15.17-.3.2-.56.07-.26-.14-1.1-.41-2.09-1.3a7.8 7.8 0 0 1-1.45-1.8c-.15-.26-.01-.4.12-.53l.4-.46c.12-.15.16-.26.25-.43.09-.18.04-.33-.02-.46l-.79-1.92c-.2-.5-.42-.43-.58-.44Z" />
    </svg>
  );
}

/** Opens WhatsApp with whatever the customer has picked so far. */
export function WhatsAppLink({ blends, className = "button", children, from }: { blends: LiveBlend[]; className?: string; children: ReactNode; from: string }) {
  const o = useOrder();
  const lines = blends.map((b) => ({ name: b.name, qty: o.quantities[b.slug] ?? 0 }));
  const href = link(orderMessage({ lines, name: o.name, area: o.area, note: o.note, ref: o.ref, profile: o.attachProfile ? o.profile : null }));
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer" onClick={() => noteOrder(blends, from)}>
      <WhatsAppIcon />
      <span>{children}</span>
    </a>
  );
}

function noteOrder(blends: LiveBlend[], from: string) {
  const o = getOrder();
  track("whatsapp", from);
  const items = blends.map((b) => ({ slug: b.slug, qty: o.quantities[b.slug] ?? 0 })).filter((l) => l.qty > 0);
  if (!items.length) return;
  const shared = o.attachProfile && hasProfile(o.profile);
  recordOrder({
    ref: o.ref, kind: "order", items, bottles: items.reduce((n, l) => n + l.qty, 0),
    hasProfile: shared, goals: shared ? o.profile.goals : [],
  });
}

export function Stepper({ blend, className = "" }: { blend: LiveBlend; className?: string }) {
  const qty = useOrder().quantities[blend.slug] ?? 0;
  return (
    <div className={`stepper ${className}`} role="group" aria-label={`${blend.name}, number of bottles`}>
      <button type="button" onClick={() => setQuantity(blend.slug, qty - 1)} disabled={qty === 0} aria-label={`One less ${blend.name}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" /></svg>
      </button>
      <output aria-live="polite">{qty}</output>
      <button type="button" onClick={() => setQuantity(blend.slug, qty + 1)} aria-label={`One more ${blend.name}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" /></svg>
      </button>
    </div>
  );
}
