export type TeamId = string;
export type CardSide = "A" | "B";
export type Direction = "LEFT" | "RIGHT";
export type GameMode = "NORMAL" | "SUDDEN_DEATH";
export type Lifecycle = "SETUP" | "IN_PROGRESS" | "PAUSED" | "FINISHED";

export interface Team {
  id: TeamId;
  name: string;
  score: number;
}

export interface SpectrumSide {
  leftLabel: string;
  rightLabel: string;
}

export interface SpectrumCard {
  id: string;
  sides: Record<CardSide, SpectrumSide>;
}

export interface SpectrumView {
  id: string;
  side: CardSide;
  leftLabel: string;
  rightLabel: string;
}

export interface Round {
  id: string;
  roundNumber: number;
  activeTeamId: TeamId;
  spectrumId: string;
  cardSide: CardSide | null;
  targetCenter: number | null;
  targetWidth: number;
  clueConfirmed: boolean;
  guessingPosition: number | null;
  opponentDirection: Direction | null;
  activeTeamPoints: number | null;
  opposingTeamPoints: number | null;
  scoreCommitted: boolean;
  revealed: boolean;
  completed: boolean;
}

export interface SuddenDeathState {
  firstTeamId: TeamId;
  completedTeamIds: TeamId[];
  pointsByTeamId: Record<TeamId, number>;
}

export interface GameContext {
  id: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  teams: [Team, Team];
  activeTeamId: TeamId;
  roundNumber: number;
  gameMode: GameMode;
  currentRound: Round | null;
  usedSpectrumIds: string[];
  winnerTeamId: TeamId | null;
  suddenDeath: SuddenDeathState | null;
  lastError: string | null;
}

export interface TeamRoundView {
  spectrum: SpectrumView;
  guessingPosition: number | null;
  phase: string;
}

export interface PsychicRoundView extends TeamRoundView {
  targetCenter: number;
  targetWidth: number;
}

export const SCHEMA_VERSION = 1;
export const SPECTRUM_TICK_COUNT = 17;
export const SPECTRUM_FIELD_COUNT = SPECTRUM_TICK_COUNT - 1;
export const SPECTRUM_FIELD_WIDTH = 100 / SPECTRUM_FIELD_COUNT;
export const TARGET_WIDTH = SPECTRUM_FIELD_WIDTH * 5 * 0.66;
export const WINNING_SCORE = 10;
export const PERFECT_SCORE = 4;
