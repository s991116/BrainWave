import type {
  GameContext,
  GameMode,
  SpectrumCard,
  Team,
  TeamId,
} from "../models/GameState";
import { PERFECT_SCORE, WINNING_SCORE } from "../models/GameState";
import type { Rng } from "./rng";

export function setupIsValid(teamNames: [string, string]): boolean {
  return teamNames.every((name) => name.trim().length > 0);
}

export function otherTeamId(teams: [Team, Team], teamId: TeamId): TeamId {
  return teams[0].id === teamId ? teams[1].id : teams[0].id;
}

export function getTeam(teams: [Team, Team], teamId: TeamId): Team {
  const team = teams.find((entry) => entry.id === teamId);
  if (!team) {
    throw new Error(`Unknown team ${teamId}`);
  }
  return team;
}

export function applyRoundScores(
  teams: [Team, Team],
  activeTeamId: TeamId,
  activeTeamPoints: number,
  opposingTeamPoints: number,
): [Team, Team] {
  const opposingTeamId = otherTeamId(teams, activeTeamId);
  return teams.map((team) => {
    if (team.id === activeTeamId) {
      return { ...team, score: team.score + activeTeamPoints };
    }
    if (team.id === opposingTeamId) {
      return { ...team, score: team.score + opposingTeamPoints };
    }
    return team;
  }) as [Team, Team];
}

export function winningTeamId(
  teams: [Team, Team],
  winningScore = WINNING_SCORE,
): TeamId | "TIE" | null {
  const reached = teams.some((team) => team.score >= winningScore);
  if (!reached) {
    return null;
  }
  if (teams[0].score === teams[1].score) {
    return "TIE";
  }
  return teams[0].score > teams[1].score ? teams[0].id : teams[1].id;
}

export function shouldCatchUp(
  activeTeamPoints: number,
  activeScore: number,
  opposingScore: number,
  gameMode: GameMode,
): boolean {
  if (gameMode === "SUDDEN_DEATH") {
    return false;
  }
  return activeTeamPoints === PERFECT_SCORE && activeScore < opposingScore;
}

export function nextTeamAfterRound(
  context: GameContext,
  activeTeamPoints: number,
): { activeTeamId: TeamId; gameMode: GameMode; winnerTeamId: TeamId | null } {
  const winner = winningTeamId(context.teams);
  if (winner && winner !== "TIE") {
    return {
      activeTeamId: context.activeTeamId,
      gameMode: context.gameMode,
      winnerTeamId: winner,
    };
  }

  if (winner === "TIE") {
    return {
      activeTeamId: otherTeamId(context.teams, context.activeTeamId),
      gameMode: "SUDDEN_DEATH",
      winnerTeamId: null,
    };
  }

  const active = getTeam(context.teams, context.activeTeamId);
  const opposing = getTeam(
    context.teams,
    otherTeamId(context.teams, context.activeTeamId),
  );

  if (
    shouldCatchUp(
      activeTeamPoints,
      active.score,
      opposing.score,
      context.gameMode,
    )
  ) {
    return {
      activeTeamId: context.activeTeamId,
      gameMode: context.gameMode,
      winnerTeamId: null,
    };
  }

  return {
    activeTeamId: otherTeamId(context.teams, context.activeTeamId),
    gameMode: context.gameMode,
    winnerTeamId: null,
  };
}

export function pickSpectrumCard(
  cards: SpectrumCard[],
  usedSpectrumIds: string[],
  rng: Rng,
): { card: SpectrumCard; usedSpectrumIds: string[] } {
  const unused = cards.filter((card) => !usedSpectrumIds.includes(card.id));
  const pool = unused.length > 0 ? unused : cards;
  const nextUsed = unused.length > 0 ? usedSpectrumIds : [];
  const card = pool[Math.floor(rng() * pool.length)] ?? cards[0];
  if (!card) {
    throw new Error("No spectrum cards available");
  }
  return {
    card,
    usedSpectrumIds: [...nextUsed, card.id],
  };
}

export function recordSuddenDeathPoints(
  suddenDeath: GameContext["suddenDeath"],
  activeTeamId: TeamId,
  opposingTeamId: TeamId,
  activeTeamPoints: number,
  opposingTeamPoints: number,
): GameContext["suddenDeath"] {
  if (!suddenDeath) {
    return null;
  }

  return {
    ...suddenDeath,
    completedTeamIds: suddenDeath.completedTeamIds.includes(activeTeamId)
      ? suddenDeath.completedTeamIds
      : [...suddenDeath.completedTeamIds, activeTeamId],
    pointsByTeamId: {
      ...suddenDeath.pointsByTeamId,
      [activeTeamId]:
        (suddenDeath.pointsByTeamId[activeTeamId] ?? 0) + activeTeamPoints,
      [opposingTeamId]:
        (suddenDeath.pointsByTeamId[opposingTeamId] ?? 0) + opposingTeamPoints,
    },
  };
}

export function suddenDeathResult(
  teams: [Team, Team],
  suddenDeath: NonNullable<GameContext["suddenDeath"]>,
): TeamId | "TIE" | null {
  if (suddenDeath.completedTeamIds.length < 2) {
    return null;
  }
  const first = suddenDeath.pointsByTeamId[teams[0].id] ?? 0;
  const second = suddenDeath.pointsByTeamId[teams[1].id] ?? 0;
  if (first === second) {
    return "TIE";
  }
  return first > second ? teams[0].id : teams[1].id;
}
