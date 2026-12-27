/** Bar pattern of an EAN-8 or EAN-13 as ones (bar) and zeros (space). */
const LEFT = [
  "0001101", "0011001", "0010011", "0111101", "0100011",
  "0110001", "0101111", "0111011", "0110111", "0001011",
];
const RIGHT = LEFT.map((code) => code.replace(/./g, (bit) => (bit === "0" ? "1" : "0")));
const LEFT_EVEN = RIGHT.map((code) => [...code].reverse().join(""));
/** The first digit of an EAN-13 is not printed as bars, it selects this pattern. */
const PARITY = [
  "LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG",
  "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL",
];

/** Null for other lengths, e.g. a 14-digit GTIN: those have no EAN symbol. */
export function encodeEan(ean: string): string | null {
  // A UPC-A is an EAN-13 with a leading zero.
  const digits = [...(ean.length === 12 ? `0${ean}` : ean)].map(Number);
  if (digits.some(Number.isNaN)) return null;
  const right = (part: number[]) => part.map((digit) => RIGHT[digit]).join("");
  if (digits.length === 8) {
    const left = digits.slice(0, 4).map((digit) => LEFT[digit]).join("");
    return `101${left}01010${right(digits.slice(4))}101`;
  }
  if (digits.length !== 13) return null;
  const parity = PARITY[digits[0]];
  const left = digits
    .slice(1, 7)
    .map((digit, i) => (parity[i] === "L" ? LEFT : LEFT_EVEN)[digit])
    .join("");
  return `101${left}01010${right(digits.slice(7))}101`;
}
