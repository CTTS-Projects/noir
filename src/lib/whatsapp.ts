import { BOTTLE_SIZE } from "./blends";
import { hasProfile, type Profile } from "./profile";

export const WHATSAPP_NUMBER = "2349162379953";

export type OrderLine = { name: string; qty: number };

export type OrderDetails = {
  lines: OrderLine[];
  name?: string;
  area?: string;
  note?: string;
  profile?: Profile | null;
  ref?: string;
};

export const link = (text: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

const bottles = (n: number) => `${n} ${n === 1 ? "bottle" : "bottles"}`;

export function profileLines(p: Profile) {
  const out: string[] = [];
  const conditions = p.conditions.map((c) => (c === "Other" && p.otherCondition.trim() ? `Other (${p.otherCondition.trim()})` : c));
  if (conditions.length) out.push(`Health conditions: ${conditions.join(", ")}`);
  if (p.goals.length) out.push(`Wellness goals: ${p.goals.join(", ")}`);
  if (p.notes.trim()) out.push(`Please note: ${p.notes.trim()}`);
  return out;
}

export function orderMessage({ lines, name, area, note, profile, ref }: OrderDetails) {
  const picked = lines.filter((l) => l.qty > 0);
  const out: string[] = [];
  if (picked.length) {
    out.push("Hello NOIR, I'd like to order:", "");
    picked.forEach((l) => out.push(`${l.qty} x ${l.name} (${BOTTLE_SIZE})`));
    out.push(`Total: ${bottles(picked.reduce((n, l) => n + l.qty, 0))}`, "");
    if (name?.trim()) out.push(`Name: ${name.trim()}`);
    if (area?.trim()) out.push(`Delivery area: ${area.trim()}`);
    if (note?.trim()) out.push(`Note: ${note.trim()}`);
  } else {
    // nothing picked yet: hand over a form the customer can fill in the chat
    out.push("Hello NOIR, I'd like to order.", "", "Blend: ", `Number of bottles (${BOTTLE_SIZE}): `, "Name: ", "Delivery area: ");
  }
  if (profile && hasProfile(profile)) out.push("", "My wellness profile:", ...profileLines(profile));
  if (picked.length && ref) out.push("", `Order ref: ${ref}`);
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd();
}

export function eventMessage(e: { bottles: number; occasion: string; date?: string; place?: string; ref?: string }) {
  const out = ["Hello NOIR, I'd like a quote for a group order.", "", `Occasion: ${e.occasion}`, `Bottles: about ${e.bottles} (${BOTTLE_SIZE})`];
  if (e.date) out.push(`Date: ${e.date}`);
  if (e.place?.trim()) out.push(`Location: ${e.place.trim()}`);
  if (e.ref) out.push("", `Order ref: ${e.ref}`);
  return out.join("\n");
}

const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newRef() {
  const r = crypto.getRandomValues(new Uint8Array(5));
  return `NOIR-${[...r].map((n) => LETTERS[n % LETTERS.length]).join("")}`;
}
