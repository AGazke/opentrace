/**
 * Parser for GS1 Digital Link URIs (URI syntax 1.7.0).
 * Only the GTIN (01) and the serial number (21) are read. The domain does not
 * matter, because every brand may host its links on its own domain.
 */

export interface DigitalLink {
  gtin: string; // always 14 digits, shorter GTINs are padded with zeros
  serial?: string;
}

const GTIN_FORMAT = /^(\d{8}|\d{12}|\d{13}|\d{14})$/;
/** AI (21): 1 to 20 characters from GS1 character set 82. */
const SERIAL_FORMAT = /^[!"%&'()*+,\-./0-9:;<=>?A-Z_a-z]{1,20}$/;

/** GS1 mod-10 check digit. Weights 3 and 1 alternate, starting at the right. */
export function isValidGtin(gtin: string): boolean {
  if (!GTIN_FORMAT.test(gtin)) return false;
  const digits = gtin.padStart(14, "0").split("").map(Number);
  const sum = digits
    .slice(0, 13)
    .reduce((acc, digit, i) => acc + digit * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === digits[13];
}

export function parseDigitalLink(url: string): DigitalLink | null {
  let segments: string[];
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    // Split before decoding, so an encoded slash stays part of its value.
    segments = parsed.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return null; // not a URL, or broken percent encoding
  }

  // A custom path may come first, e.g. https://example.com/shop/01/{gtin}
  const start = segments.findIndex(
    (segment, i) => segment === "01" && isValidGtin(segments[i + 1] ?? ""),
  );
  if (start === -1) return null;

  const link: DigitalLink = { gtin: segments[start + 1].padStart(14, "0") };

  // After the GTIN come key/value pairs, e.g. /10/{lot}/21/{serial}
  for (let i = start + 2; i + 1 < segments.length; i += 2) {
    if (segments[i] !== "21") continue;
    if (!SERIAL_FORMAT.test(segments[i + 1])) return null;
    link.serial = segments[i + 1];
    break;
  }
  return link;
}
