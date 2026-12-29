"use client";

import { useSyncExternalStore } from "react";
import { EMPTY_PROFILE, hasProfile, type Profile } from "./profile";
import { newRef } from "./whatsapp";

type State = {
  quantities: Record<string, number>;
  name: string;
  area: string;
  note: string;
  profile: Profile;
  attachProfile: boolean;
  ref: string;
};

const EMPTY: State = { quantities: {}, name: "", area: "", note: "", profile: EMPTY_PROFILE, attachProfile: false, ref: "" };
const KEY = "noir.order";

let state: State = EMPTY;
let restored = false;
const listeners = new Set<() => void>();

function restore() {
  if (restored || typeof window === "undefined") return;
  restored = true;
  try {
    // sessionStorage, so an order or a health note never outlives the tab
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (saved) state = { ...EMPTY, ...saved, profile: { ...EMPTY_PROFILE, ...saved.profile } };
  } catch {}
}

export function update(change: Partial<State> | ((s: State) => Partial<State>)) {
  const next = typeof change === "function" ? change(state) : change;
  state = { ...state, ...next };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}

export const setQuantity = (slug: string, qty: number) =>
  update((s) => ({
    quantities: { ...s.quantities, [slug]: Math.max(0, Math.min(200, qty)) },
    ref: s.ref || newRef(),
  }));

/** Anything filled in goes along with the order, until the customer says to leave it out. */
export const setProfile = (p: Partial<Profile>) =>
  update((s) => {
    const profile = { ...s.profile, ...p };
    return { profile, attachProfile: hasProfile(profile) };
  });
export const clearProfile = () => update({ profile: EMPTY_PROFILE, attachProfile: false });

function subscribe(l: () => void) {
  restore();
  listeners.add(l);
  l();
  return () => listeners.delete(l);
}

export const useOrder = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);
export const getOrder = () => state;

/** A sent order keeps its reference; the next one gets a new one. */
export const startFresh = () => update({ quantities: {}, note: "", ref: "" });
