import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { encodeEan } from "@/lib/barcode/encode";
import { DEMO_LINK } from "@/lib/batterypass/demo";
import { gtinToEan, scanTarget } from "./target";

describe("scanTarget", () => {
  const demoPath = "/01/09506000134352/21/DEMO0001";

  it("opens the result page for product numbers", () => {
    expect(scanTarget("20095291", DEMO_LINK)).toBe("/p/20095291");
    expect(scanTarget(" 3017 6204 22003 ", DEMO_LINK)).toBe("/p/3017620422003");
  });

  it("rejects wrong check digits and other text", () => {
    expect(scanTarget("3017620422004", DEMO_LINK)).toBeNull();
    expect(scanTarget("https://example.com/", DEMO_LINK)).toBeNull();
    expect(scanTarget("", DEMO_LINK)).toBeNull();
  });

  it("opens the demo pass on any domain, with or without the serial number", () => {
    expect(scanTarget(`https://opentrace-scan.vercel.app${demoPath}`, DEMO_LINK)).toBe(demoPath);
    expect(scanTarget("https://id.gs1.org/01/09506000134352", DEMO_LINK)).toBe(demoPath);
  });

  it("treats every other digital link as a product number", () => {
    expect(scanTarget("https://example.com/01/03017620422003/10/A1", DEMO_LINK)).toBe(
      "/p/3017620422003",
    );
    expect(scanTarget("https://example.com/01/09506000134352/21/OTHER", DEMO_LINK)).toBe(
      "/p/9506000134352",
    );
  });

  it("shortens padded numbers", () => {
    expect(gtinToEan("00000020095291")).toBe("20095291");
    expect(gtinToEan("13017620422000")).toBe("13017620422000");
  });
});

describe("encodeEan", () => {
  it("encodes EAN-13 and EAN-8", () => {
    // Reference: the EAN-13 example 5901234123457
    expect(encodeEan("5901234123457")).toBe(
      "10100010110100111011001100100110111101001110101010110011011011001000010101110010011101000100101",
    );
    expect(encodeEan("20095291")).toHaveLength(67);
  });

  it("gives null for numbers without an EAN symbol", () => {
    expect(encodeEan("13017620422000")).toBeNull();
    expect(encodeEan("abc")).toBeNull();
  });
});

describe("scanner file", () => {
  it("in public/ matches the installed zxing-wasm version", () => {
    // After an update: cp node_modules/zxing-wasm/dist/reader/zxing_reader.wasm public/
    const installed = readFileSync("node_modules/zxing-wasm/dist/reader/zxing_reader.wasm");
    expect(readFileSync("public/zxing_reader.wasm").equals(installed)).toBe(true);
  });
});
