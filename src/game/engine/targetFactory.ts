import { TARGET_WIDTH } from "../models/GameState";
import type { Rng } from "./rng";

export interface GeneratedTarget {
  targetCenter: number;
  targetWidth: number;
}

export function generateTarget(
  rng: Rng,
  targetWidth = TARGET_WIDTH,
): GeneratedTarget {
  return {
    targetCenter: rng() * 100,
    targetWidth,
  };
}
