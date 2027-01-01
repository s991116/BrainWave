import type { Direction } from "../models/GameState";
import { PERFECT_SCORE, TARGET_WIDTH } from "../models/GameState";

export const BAND_WIDTH = TARGET_WIDTH / 5;
const SPECTRUM_SIZE = 100;

export function clampGuess(position: number): number {
  if (!Number.isFinite(position)) {
    return 0;
  }
  return Math.min(100, Math.max(0, position));
}

export function wrappedDistance(a: number, b: number): number {
  const distance = Math.abs(a - b);
  return Math.min(distance, SPECTRUM_SIZE - distance);
}

export function wrapSpectrumRange(
  start: number,
  end: number,
): Array<{ start: number; end: number }> {
  if (end <= start) {
    return [];
  }

  if (start >= 0 && end <= SPECTRUM_SIZE) {
    return [{ start, end }];
  }

  if (end <= 0 || start >= SPECTRUM_SIZE) {
    const shift = end <= 0 ? SPECTRUM_SIZE : -SPECTRUM_SIZE;
    return wrapSpectrumRange(start + shift, end + shift);
  }

  if (start < 0) {
    return [
      { start: SPECTRUM_SIZE + start, end: SPECTRUM_SIZE },
      { start: 0, end },
    ];
  }

  return [
    { start, end: SPECTRUM_SIZE },
    { start: 0, end: end - SPECTRUM_SIZE },
  ];
}

export function scoreActiveGuess(
  guess: number,
  targetCenter: number,
  targetWidth = TARGET_WIDTH,
): number {
  const bandWidth = targetWidth / 5;
  const distance = wrappedDistance(guess, targetCenter);
  if (distance <= bandWidth / 2) {
    return 4;
  }
  if (distance <= bandWidth / 2 + bandWidth) {
    return 3;
  }
  if (distance <= targetWidth / 2) {
    return 2;
  }
  return 0;
}

export function actualDirection(
  guess: number,
  targetCenter: number,
): Direction | null {
  if (targetCenter === guess) {
    return null;
  }
  return targetCenter < guess ? "LEFT" : "RIGHT";
}

export function scoreOpponentGuess(
  direction: Direction,
  guess: number,
  targetCenter: number,
  activeTeamPoints: number,
): number {
  if (activeTeamPoints === PERFECT_SCORE) {
    return 0;
  }
  return actualDirection(guess, targetCenter) === direction ? 1 : 0;
}

export function targetBands(targetCenter: number, targetWidth = TARGET_WIDTH) {
  const half = targetWidth / 2;
  const band = targetWidth / 5;
  return [
    { points: 2, start: targetCenter - half, end: targetCenter - half + band },
    {
      points: 3,
      start: targetCenter - half + band,
      end: targetCenter - half + band * 2,
    },
    {
      points: 4,
      start: targetCenter - band / 2,
      end: targetCenter + band / 2,
    },
    {
      points: 3,
      start: targetCenter + half - band * 2,
      end: targetCenter + half - band,
    },
    { points: 2, start: targetCenter + half - band, end: targetCenter + half },
  ].flatMap((segment) =>
    wrapSpectrumRange(segment.start, segment.end).map((wrapped) => ({
      points: segment.points,
      start: wrapped.start,
      end: wrapped.end,
    })),
  );
}

export function targetFrameSegments(
  targetCenter: number,
  targetWidth = TARGET_WIDTH,
) {
  return wrapSpectrumRange(
    targetCenter - targetWidth / 2,
    targetCenter + targetWidth / 2,
  );
}
