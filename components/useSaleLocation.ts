"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_SALE, type SaleLocation } from "@/lib/chain";

/**
 * Point of sale for all result pages. Lives only in the memory of this tab:
 * nothing is stored, nothing is sent (SPEC.md section 11).
 */
let current: SaleLocation = DEFAULT_SALE;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setSaleLocation(location: SaleLocation) {
  current = location;
  listeners.forEach((listener) => listener());
}

export function useSaleLocation(): SaleLocation {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => DEFAULT_SALE,
  );
}
