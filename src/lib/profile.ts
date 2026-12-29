export const CONDITIONS = [
  "Stomach ulcer",
  "Diabetes",
  "Acid reflux",
  "Pregnancy or breastfeeding",
  "Other",
  "No known condition",
] as const;

export const GOALS = [
  "General wellness",
  "Digestive health",
  "Immune support",
  "Energy and nourishment",
  "Hydration",
] as const;

export type Profile = {
  conditions: string[];
  otherCondition: string;
  goals: string[];
  notes: string;
};

export const EMPTY_PROFILE: Profile = { conditions: [], otherCondition: "", goals: [], notes: "" };

export const hasProfile = (p: Profile) =>
  p.conditions.length > 0 || p.goals.length > 0 || p.notes.trim() !== "";
