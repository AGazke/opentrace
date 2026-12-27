import { describe, expect, it } from "vitest";
import { isValidGtin, parseDigitalLink } from "./digitalLink";

describe("isValidGtin", () => {
  it("accepts all GTIN lengths with a correct check digit", () => {
    expect(isValidGtin("09506000134352")).toBe(true);
    expect(isValidGtin("9506000134352")).toBe(true);
    expect(isValidGtin("20095291")).toBe(true);
    expect(isValidGtin("036000291452")).toBe(true);
  });

  it("rejects wrong check digits, lengths and characters", () => {
    expect(isValidGtin("09506000134353")).toBe(false);
    expect(isValidGtin("950600013435")).toBe(false);
    expect(isValidGtin("123")).toBe(false);
    expect(isValidGtin("0950600013435X")).toBe(false);
    expect(isValidGtin("")).toBe(false);
  });
});

describe("parseDigitalLink", () => {
  it("reads GTIN and serial", () => {
    expect(
      parseDigitalLink("https://opentrace-scan.vercel.app/01/09506000134352/21/DEMO0001"),
    ).toEqual({ gtin: "09506000134352", serial: "DEMO0001" });
  });

  it("works without a serial, on other domains and behind a custom path", () => {
    expect(parseDigitalLink("https://id.gs1.org/01/09506000134352")).toEqual({
      gtin: "09506000134352",
    });
    expect(
      parseDigitalLink("https://example.com/de/shop/01/09506000134352/21/A1?17=271231#x"),
    ).toEqual({ gtin: "09506000134352", serial: "A1" });
  });

  it("skips other key qualifiers before the serial", () => {
    expect(
      parseDigitalLink("https://example.com/01/09506000134352/10/21/21/A1"),
    ).toEqual({ gtin: "09506000134352", serial: "A1" });
  });

  it("pads shorter GTINs to 14 digits", () => {
    expect(parseDigitalLink("https://example.com/01/9506000134352")).toEqual({
      gtin: "09506000134352",
    });
  });

  it("decodes the serial, including an encoded slash", () => {
    expect(
      parseDigitalLink("https://example.com/01/09506000134352/21/A%2F1"),
    ).toEqual({ gtin: "09506000134352", serial: "A/1" });
  });

  it("returns null for everything else", () => {
    for (const input of [
      "",
      "3017620422003",
      "not a url",
      "https://example.com/",
      "https://example.com/01/",
      "https://example.com/01/09506000134353", // wrong check digit
      "https://example.com/01/09506000134352/21/%E0%A4%A", // broken encoding
      "https://example.com/01/09506000134352/21/ABCDEFGHIJKLMNOPQRSTU", // 21 characters
      "ftp://example.com/01/09506000134352",
    ]) {
      expect(parseDigitalLink(input), input).toBeNull();
    }
  });
});
