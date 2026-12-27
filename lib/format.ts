const rounded = new Intl.NumberFormat("de-DE", { maximumSignificantDigits: 2 });

/** Two significant digits, so an estimate does not look more exact than it is. */
export const formatRounded = (value: number): string => rounded.format(value);

/** "3 bis 7", or one number if both ends look the same after rounding. */
export function formatRange(min: number, max: number): string {
  const [from, to] = [formatRounded(min), formatRounded(max)];
  return from === to ? from : `${from} bis ${to}`;
}

/** "2026-12-27" becomes "27.12.2026". */
export const formatIsoDate = (iso: string): string => iso.split("-").reverse().join(".");
