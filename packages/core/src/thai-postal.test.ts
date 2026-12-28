import { describe, expect, it } from "vitest";
import { THAI_PROVINCES } from "./profile.ts";
import { POSTAL_PREFIX_PROVINCES, provincesForPostalCode } from "./thai-postal.ts";

describe("thai postal prefixes", () => {
  it("names only provinces from THAI_PROVINCES and covers every one of them exactly once", () => {
    const named = Object.values(POSTAL_PREFIX_PROVINCES).flat();
    expect(new Set(named).size).toBe(named.length);
    expect([...named].sort()).toEqual([...THAI_PROVINCES].sort());
  });

  it("suggests provinces from a full 5-digit code only", () => {
    expect(provincesForPostalCode("13000")).toEqual(["พระนครศรีอยุธยา"]);
    expect(provincesForPostalCode("10270")).toEqual(["กรุงเทพมหานคร", "สมุทรปราการ"]);
    expect(provincesForPostalCode("5020")).toEqual([]);
    expect(provincesForPostalCode("99999")).toEqual([]);
  });
});
