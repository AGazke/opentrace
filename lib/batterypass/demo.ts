import demo from "@/data/batterypass-demo.json";
import { parseDigitalLink } from "@/lib/gs1/digitalLink";
import type { BatteryPass } from "./types";

export const DEMO_PASS = demo as BatteryPass;

/** GTIN and serial are read from the pass itself, so they exist only once. */
export const DEMO_LINK = parseDigitalLink(
  DEMO_PASS.mandatory.uniqueProductIdentifier,
);

export function findBatteryPass(gtin: string, serial: string): BatteryPass | null {
  return gtin === DEMO_LINK?.gtin && serial === DEMO_LINK.serial ? DEMO_PASS : null;
}
