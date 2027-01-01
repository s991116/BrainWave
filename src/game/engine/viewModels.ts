import type {
  GameContext,
  PsychicRoundView,
  SpectrumCard,
  SpectrumView,
  TeamRoundView,
} from "../models/GameState";

export function toSpectrumView(
  card: SpectrumCard,
  side: "A" | "B",
): SpectrumView {
  return {
    id: card.id,
    side,
    leftLabel: card.sides[side].leftLabel,
    rightLabel: card.sides[side].rightLabel,
  };
}

export function getTeamRoundView(
  context: GameContext,
  card: SpectrumCard | undefined,
  phase: string,
): TeamRoundView | null {
  const round = context.currentRound;
  if (!round?.cardSide || !card) {
    return null;
  }

  return {
    spectrum: toSpectrumView(card, round.cardSide),
    guessingPosition: round.guessingPosition,
    phase,
  };
}

export function getPsychicRoundView(
  context: GameContext,
  card: SpectrumCard | undefined,
  phase: string,
): PsychicRoundView | null {
  const teamView = getTeamRoundView(context, card, phase);
  const round = context.currentRound;
  if (!teamView || round?.targetCenter === null || round?.targetCenter === undefined) {
    return null;
  }

  return {
    ...teamView,
    targetCenter: round.targetCenter,
    targetWidth: round.targetWidth,
  };
}
