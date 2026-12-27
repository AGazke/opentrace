import { isValidGtin, parseDigitalLink, type DigitalLink } from "@/lib/gs1/digitalLink";

/** Open Food Facts lists products as EAN-13 or EAN-8, a digital link pads to 14 digits. */
export function gtinToEan(gtin: string): string {
  if (/^0{6}\d{8}$/.test(gtin)) return gtin.slice(6);
  return /^0\d{13}$/.test(gtin) ? gtin.slice(1) : gtin;
}

/**
 * Page for a scanned code or typed number, or null if it is neither a valid
 * product number nor a GS1 Digital Link. The demo pass is the only known serial.
 */
export function scanTarget(raw: string, demo: DigitalLink | null): string | null {
  const text = raw.trim();
  const digits = text.replace(/[\s-]/g, "");
  if (isValidGtin(digits)) return `/p/${digits}`;
  const link = parseDigitalLink(text);
  if (!link) return null;
  if (demo?.serial && link.gtin === demo.gtin && (link.serial ?? demo.serial) === demo.serial) {
    return `/01/${demo.gtin}/21/${demo.serial}`;
  }
  return `/p/${gtinToEan(link.gtin)}`;
}
