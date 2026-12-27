import { describe, expect, it } from "vitest";
import { nearestCity } from "./nearestCity";

describe("nearestCity", () => {
  it("names the nearest town for rounded positions", () => {
    expect(nearestCity([8.7, 50.1])).toBe("Frankfurt am Main");
    expect(nearestCity([11.6, 48.1])).toBe("München");
    expect(nearestCity([16.4, 48.2])).toBe("Wien");
    expect(nearestCity([8.8, 50.1])).toBe("Offenbach");
  });

  it("gives no name far away from every listed town", () => {
    expect(nearestCity([2.3, 48.9])).toBeUndefined(); // Paris
    expect(nearestCity([0, 0])).toBeUndefined();
  });
});
