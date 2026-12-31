export type Blend = {
  slug: string;
  name: string;
  line: string;
  contains: string[];
  /** Used until the admin page says otherwise. */
  availableByDefault: boolean;
};

/** The price of one bottle, in naira, until the admin page says otherwise. */
export const DEFAULT_PRICE_NGN = 3000;

export type LiveBlend = Blend & { priceNgn: number | null };

export const BLENDS: Blend[] = [
  {
    slug: "watermelon-pineapple",
    name: "Watermelon & Pineapple",
    line: "A refreshing fruity blend with a naturally sweet and tropical taste.",
    contains: ["watermelon", "pineapple"],
    availableByDefault: true,
  },
  {
    slug: "cucumber-ginger",
    name: "Cucumber & Ginger",
    line: "A light, refreshing blend with a gentle ginger kick.",
    contains: ["cucumber", "ginger"],
    availableByDefault: true,
  },
  {
    slug: "turmeric-ginger",
    name: "Turmeric & Ginger with Garlic",
    line: "A bold botanical blend featuring turmeric, ginger and garlic.",
    contains: ["turmeric", "ginger", "garlic"],
    availableByDefault: true,
  },
  {
    slug: "beetroot-watermelon",
    name: "Beetroot & Watermelon",
    line: "A vibrant, refreshing fruit and vegetable blend.",
    contains: ["beetroot", "watermelon"],
    availableByDefault: true,
  },
  {
    slug: "tiger-nut",
    name: "Tiger Nut",
    line: "A naturally creamy, refreshing drink of tiger nuts and dates.",
    contains: ["tiger nuts", "dates"],
    availableByDefault: true,
  },
  {
    slug: "bitterleaf-scent-leaf",
    name: "Bitterleaf & Scent Leaf",
    line: "A green botanical blend of bitterleaf and scent leaf.",
    contains: ["bitterleaf", "scent leaf"],
    availableByDefault: true,
  },
];

export const BOTTLE_SIZE = "250ml";
