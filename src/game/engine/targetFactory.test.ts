import { describe, expect, it } from "vitest";
import { TARGET_WIDTH } from "../models/GameState";
import { createRng } from "./rng";
import { generateTarget } from "./targetFactory";

describe("target factory", () => {
  it("places the target centre on the scale without requiring full containment", () => {
    const rng = createRng(42);
    for (let i = 0; i < 100; i += 1) {
      const target = generateTarget(rng);
      expect(target.targetWidth).toBe(TARGET_WIDTH);
      expect(target.targetCenter).toBeGreaterThanOrEqual(0);
      expect(target.targetCenter).toBeLessThanOrEqual(100);
    }
  });
});
