import { setupIsValid } from "../engine/gameRules";
import type { GameContext } from "../models/GameState";

export function canConfirmSetup(teamNames: [string, string]): boolean {
  return setupIsValid(teamNames);
}

export function guessIsInRange(position: number | null): boolean {
  return (
    position !== null &&
    Number.isFinite(position) &&
    position >= 0 &&
    position <= 100
  );
}

export function scoreNotYetCommitted(context: GameContext): boolean {
  return context.currentRound !== null && !context.currentRound.scoreCommitted;
}
