import { describe, expect, it } from "vitest";
import { numberWall } from "@/landing/numbers";

describe("numberWall", () => {
  it("is deterministic, mixes all three sports and stays within the limit", () => {
    const a = numberWall(), b = numberWall();
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(60);
    expect(a.length).toBeLessThanOrEqual(160);
    expect(new Set(a.map((n) => n.sport))).toEqual(new Set(["football", "basketball", "ufc"]));
    for (const n of a) expect(n.text).toMatch(/\d/);
  });
});
