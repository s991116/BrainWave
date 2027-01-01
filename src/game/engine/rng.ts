export type Rng = () => number;

export function createRng(seed?: number): Rng {
  if (seed === undefined) {
    return () => Math.random();
  }

  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function createId(prefix: string, rng: Rng = Math.random): string {
  return `${prefix}-${Math.floor(rng() * 1_000_000_000).toString(16)}`;
}
