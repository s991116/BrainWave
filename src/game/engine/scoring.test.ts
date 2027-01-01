import { describe, expect, it } from "vitest";
import { TARGET_WIDTH } from "../models/GameState";
import {
  BAND_WIDTH,
  scoreActiveGuess,
  scoreOpponentGuess,
  targetBands,
  targetFrameSegments,
  wrapSpectrumRange,
  wrappedDistance,
} from "./scoring";

describe("scoring", () => {
  it("awards 4, 3, 2 or 0 from distance to the centre", () => {
    expect(scoreActiveGuess(50, 50)).toBe(4);
    expect(scoreActiveGuess(50 + BAND_WIDTH / 2, 50)).toBe(4);
    expect(scoreActiveGuess(50 + BAND_WIDTH / 2 + 0.1, 50)).toBe(3);
    expect(scoreActiveGuess(50 + BAND_WIDTH * 1.5, 50)).toBe(3);
    expect(scoreActiveGuess(50 + BAND_WIDTH * 1.5 + 0.1, 50)).toBe(2);
    expect(scoreActiveGuess(50 + TARGET_WIDTH / 2, 50)).toBe(2);
    expect(scoreActiveGuess(50 + TARGET_WIDTH / 2 + 0.1, 50)).toBe(0);
  });

  it("gives the higher score on a band boundary", () => {
    expect(scoreActiveGuess(50 - BAND_WIDTH / 2, 50)).toBe(4);
    expect(scoreActiveGuess(50 - BAND_WIDTH * 1.5, 50)).toBe(3);
    expect(scoreActiveGuess(50 - TARGET_WIDTH / 2, 50)).toBe(2);
  });

  it("scores across the wrapped ends of the scale", () => {
    expect(wrappedDistance(98, 2)).toBe(4);
    expect(scoreActiveGuess(98, 2)).toBe(3);
    expect(scoreActiveGuess(99, 1)).toBe(4);
  });

  it("awards the opponent one point for a correct side unless the active team scored 4", () => {
    expect(scoreOpponentGuess("LEFT", 60, 50, 3)).toBe(1);
    expect(scoreOpponentGuess("RIGHT", 60, 50, 3)).toBe(0);
    expect(scoreOpponentGuess("LEFT", 50, 50, 4)).toBe(0);
    expect(scoreOpponentGuess("RIGHT", 40, 55, 0)).toBe(1);
  });

  it("builds five equal bands at 66 percent of five scale fields", () => {
    const bands = targetBands(50, TARGET_WIDTH);
    expect(bands).toHaveLength(5);
    expect(bands[0]?.end - bands[0]!.start).toBeCloseTo(BAND_WIDTH);
    expect(TARGET_WIDTH).toBeCloseTo((100 / 16) * 5 * 0.66);
    expect(BAND_WIDTH).toBeCloseTo(TARGET_WIDTH / 5);
    expect(bands[0]?.start).toBeCloseTo(50 - TARGET_WIDTH / 2);
    expect(bands[4]?.end).toBeCloseTo(50 + TARGET_WIDTH / 2);
  });

  it("wraps overflow onto the opposite side of the scale", () => {
    expect(wrapSpectrumRange(-4, 2)).toEqual([
      { start: 96, end: 100 },
      { start: 0, end: 2 },
    ]);
    expect(wrapSpectrumRange(97, 104)).toEqual([
      { start: 97, end: 100 },
      { start: 0, end: 4 },
    ]);

    const bands = targetBands(2, TARGET_WIDTH);
    expect(bands.some((band) => band.start >= 90)).toBe(true);
    expect(bands.some((band) => band.end <= 10)).toBe(true);
    expect(targetFrameSegments(2, TARGET_WIDTH)).toHaveLength(2);
  });
});
