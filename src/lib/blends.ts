export type Blend = {
  slug: string;
  name: string;
  line: string;
  contains: string[];
  /** Used until the admin page says otherwise. */
  availableByDefault: boolean;
};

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
    name: "Turmeric & Ginger",
    line: "A bold botanical blend featuring turmeric and ginger.",
    contains: ["turmeric", "ginger"],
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
    line: "A naturally creamy, refreshing tiger nut drink.",
    contains: ["tiger nuts"],
    availableByDefault: true,
  },
  {
    // Photographed and labelled, but not in the brief's list of current blends.
    // Switch it on from the admin page when it goes on sale.
    slug: "bitterleaf-scent-leaf",
    name: "Bitterleaf & Scent Leaf",
    line: "A green botanical blend of bitterleaf and scent leaf.",
    contains: ["bitterleaf", "scent leaf"],
    availableByDefault: false,
  },
];

export const BOTTLE_SIZE = "250ml";
