export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

export const ORDER_STATUS = [
  { value: "new", label: "New" },
  { value: "confirmed", label: "Confirmed" },
  { value: "delivered", label: "Delivered" },
  { value: "not-sent", label: "Not sent" },
] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number]["value"];

export type OrderRow = {
  ref: string;
  kind: "order" | "event";
  items: { name: string; qty: number }[];
  bottles: number;
  occasion: string | null;
  hasProfile: boolean;
  status: OrderStatus;
  at: number;
};

export type ReviewRow = {
  id: number;
  name: string;
  about: string;
  rating: number;
  body: string;
  canPublish: boolean;
  status: "new" | "published" | "hidden";
  at: number;
};

export type Count = { label: string; value: number };

const LAGOS = { timeZone: "Africa/Lagos" } as const;
const day = new Intl.DateTimeFormat("en-GB", { ...LAGOS, day: "numeric", month: "short" });
const time = new Intl.DateTimeFormat("en-GB", { ...LAGOS, hour: "2-digit", minute: "2-digit" });
const full = new Intl.DateTimeFormat("en-GB", { ...LAGOS, weekday: "short", day: "numeric", month: "short" });

export const shortDay = (ms: number) => day.format(ms);
export const fullDay = (ms: number) => full.format(ms);
export const dayAndTime = (ms: number) => `${day.format(ms)}, ${time.format(ms)}`;
export const number = (n: number) => n.toLocaleString("en-NG");
export const count = (n: number, one: string, many = `${one}s`) => `${number(n)} ${n === 1 ? one : many}`;
