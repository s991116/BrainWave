import { assign, setup } from "xstate";
import { danishSpectrumCards } from "../../content/spectra/da";
import {
  applyRoundScores,
  nextTeamAfterRound,
  otherTeamId,
  pickSpectrumCard,
  recordSuddenDeathPoints,
  suddenDeathResult,
  winningTeamId,
} from "../engine/gameRules";
import { createId, createRng, type Rng } from "../engine/rng";
import { scoreActiveGuess, scoreOpponentGuess } from "../engine/scoring";
import { generateTarget } from "../engine/targetFactory";
import type {
  CardSide,
  Direction,
  GameContext,
  Round,
  SpectrumCard,
  Team,
} from "../models/GameState";
import { SCHEMA_VERSION, TARGET_WIDTH } from "../models/GameState";
import { canConfirmSetup, guessIsInRange } from "./gameGuards";

export type GameEvent =
  | { type: "CONFIRM_SETUP"; teamNames: [string, string] }
  | { type: "CONFIRM_HANDOVER" }
  | { type: "SELECT_CARD_SIDE"; side: CardSide }
  | { type: "CONFIRM_CLUE" }
  | { type: "UPDATE_TEAM_GUESS"; position: number }
  | { type: "CONFIRM_TEAM_GUESS" }
  | { type: "SELECT_DIRECTION"; direction: Direction }
  | { type: "CONFIRM_DIRECTION" }
  | { type: "REVEAL_TARGET" }
  | { type: "SCORE_COMMITTED" }
  | { type: "NEXT_ROUND" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "NEW_GAME" };

export interface GameMachineInput {
  cards?: SpectrumCard[];
  rng?: Rng;
  now?: () => string;
}

function emptyContext(): GameContext {
  return {
    id: "",
    schemaVersion: SCHEMA_VERSION,
    createdAt: "",
    updatedAt: "",
    teams: [
      { id: "team-1", name: "", score: 0 },
      { id: "team-2", name: "", score: 1 },
    ],
    activeTeamId: "team-1",
    roundNumber: 0,
    gameMode: "NORMAL",
    currentRound: null,
    usedSpectrumIds: [],
    winnerTeamId: null,
    suddenDeath: null,
    lastError: null,
  };
}

function createRound(
  roundNumber: number,
  activeTeamId: string,
  spectrumId: string,
  rng: Rng,
): Round {
  return {
    id: createId("round", rng),
    roundNumber,
    activeTeamId,
    spectrumId,
    cardSide: null,
    targetCenter: null,
    targetWidth: TARGET_WIDTH,
    clueConfirmed: false,
    guessingPosition: null,
    opponentDirection: null,
    activeTeamPoints: null,
    opposingTeamPoints: null,
    scoreCommitted: false,
    revealed: false,
    completed: false,
  };
}

export function createGameMachine(input: GameMachineInput = {}) {
  const cards = input.cards ?? danishSpectrumCards;
  const rng = input.rng ?? createRng();
  const now = input.now ?? (() => new Date().toISOString());

  return setup({
    types: {
      context: {} as GameContext,
      events: {} as GameEvent,
    },
    guards: {
      setupValid: ({ event }) =>
        event.type === "CONFIRM_SETUP" && canConfirmSetup(event.teamNames),
      guessReady: ({ context }) =>
        guessIsInRange(context.currentRound?.guessingPosition ?? null),
      directionReady: ({ context }) =>
        context.currentRound?.opponentDirection === "LEFT" ||
        context.currentRound?.opponentDirection === "RIGHT",
      gameFinished: ({ context }) => context.winnerTeamId !== null,
    },
    actions: {
      startGame: assign(({ event }) => {
        if (event.type !== "CONFIRM_SETUP") {
          return {};
        }
        const timestamp = now();
        const teams: [Team, Team] = [
          { id: "team-1", name: event.teamNames[0].trim(), score: 0 },
          { id: "team-2", name: event.teamNames[1].trim(), score: 1 },
        ];
        const picked = pickSpectrumCard(cards, [], rng);
        return {
          ...emptyContext(),
          id: createId("game", rng),
          createdAt: timestamp,
          updatedAt: timestamp,
          teams,
          activeTeamId: teams[0].id,
          roundNumber: 1,
          gameMode: "NORMAL" as const,
          currentRound: createRound(1, teams[0].id, picked.card.id, rng),
          usedSpectrumIds: picked.usedSpectrumIds,
          winnerTeamId: null,
          suddenDeath: null,
          lastError: null,
        };
      }),
      chooseSide: assign(({ context, event }) => {
        if (event.type !== "SELECT_CARD_SIDE" || !context.currentRound) {
          return {};
        }
        const target = generateTarget(rng);
        return {
          updatedAt: now(),
          currentRound: {
            ...context.currentRound,
            cardSide: event.side,
            targetCenter: target.targetCenter,
            targetWidth: target.targetWidth,
          },
        };
      }),
      confirmClue: assign(({ context }) => ({
        updatedAt: now(),
        currentRound: context.currentRound
          ? { ...context.currentRound, clueConfirmed: true }
          : null,
      })),
      updateGuess: assign(({ context, event }) => {
        if (event.type !== "UPDATE_TEAM_GUESS" || !context.currentRound) {
          return {};
        }
        const position = Math.min(100, Math.max(0, event.position));
        return {
          updatedAt: now(),
          currentRound: {
            ...context.currentRound,
            guessingPosition: position,
          },
        };
      }),
      selectDirection: assign(({ context, event }) => {
        if (event.type !== "SELECT_DIRECTION" || !context.currentRound) {
          return {};
        }
        return {
          updatedAt: now(),
          currentRound: {
            ...context.currentRound,
            opponentDirection: event.direction,
          },
        };
      }),
      revealTarget: assign(({ context }) => ({
        updatedAt: now(),
        currentRound: context.currentRound
          ? { ...context.currentRound, revealed: true }
          : null,
      })),
      commitScore: assign(({ context }) => {
        const round = context.currentRound;
        if (
          !round ||
          round.scoreCommitted ||
          round.guessingPosition === null ||
          round.targetCenter === null ||
          !round.opponentDirection
        ) {
          return {};
        }

        const activeTeamPoints = scoreActiveGuess(
          round.guessingPosition,
          round.targetCenter,
          round.targetWidth,
        );
        const opposingTeamPoints = scoreOpponentGuess(
          round.opponentDirection,
          round.guessingPosition,
          round.targetCenter,
          activeTeamPoints,
        );
        const teams = applyRoundScores(
          context.teams,
          round.activeTeamId,
          activeTeamPoints,
          opposingTeamPoints,
        );

        return {
          updatedAt: now(),
          teams,
          currentRound: {
            ...round,
            activeTeamPoints,
            opposingTeamPoints,
            scoreCommitted: true,
            completed: true,
          },
        };
      }),
      resolveRound: assign(({ context }) => {
        const round = context.currentRound;
        if (!round || round.activeTeamPoints === null) {
          return {};
        }

        if (context.gameMode === "SUDDEN_DEATH" && context.suddenDeath) {
          const opposingTeamId = otherTeamId(context.teams, round.activeTeamId);
          const suddenDeath = recordSuddenDeathPoints(
            context.suddenDeath,
            round.activeTeamId,
            opposingTeamId,
            round.activeTeamPoints,
            round.opposingTeamPoints ?? 0,
          );
          const result = suddenDeath
            ? suddenDeathResult(context.teams, suddenDeath)
            : null;

          if (result && result !== "TIE") {
            return {
              updatedAt: now(),
              suddenDeath,
              winnerTeamId: result,
            };
          }

          if (result === "TIE" && suddenDeath) {
            return {
              updatedAt: now(),
              winnerTeamId: null,
              suddenDeath: {
                firstTeamId: suddenDeath.firstTeamId,
                completedTeamIds: [],
                pointsByTeamId: {
                  [context.teams[0].id]: 0,
                  [context.teams[1].id]: 0,
                },
              },
            };
          }

          return {
            updatedAt: now(),
            suddenDeath,
          };
        }

        const outcome = nextTeamAfterRound(context, round.activeTeamPoints);
        if (outcome.winnerTeamId) {
          return {
            updatedAt: now(),
            winnerTeamId: outcome.winnerTeamId,
          };
        }

        if (outcome.gameMode === "SUDDEN_DEATH") {
          return {
            updatedAt: now(),
            gameMode: "SUDDEN_DEATH" as const,
            suddenDeath: {
              firstTeamId: outcome.activeTeamId,
              completedTeamIds: [],
              pointsByTeamId: {
                [context.teams[0].id]: 0,
                [context.teams[1].id]: 0,
              },
            },
          };
        }

        return {
          updatedAt: now(),
        };
      }),
      beginNextRound: assign(({ context }) => {
        const round = context.currentRound;
        const roundNumber = context.roundNumber + 1;
        let activeTeamId = context.activeTeamId;

        if (context.gameMode === "SUDDEN_DEATH" && context.suddenDeath && round) {
          const cycleReset = context.suddenDeath.completedTeamIds.length === 0;
          activeTeamId = cycleReset
            ? context.suddenDeath.firstTeamId
            : otherTeamId(context.teams, round.activeTeamId);
        } else if (round?.activeTeamPoints !== null && round) {
          activeTeamId = nextTeamAfterRound(
            { ...context, activeTeamId: round.activeTeamId },
            round.activeTeamPoints ?? 0,
          ).activeTeamId;
        }

        const picked = pickSpectrumCard(cards, context.usedSpectrumIds, rng);
        return {
          updatedAt: now(),
          roundNumber,
          activeTeamId,
          currentRound: createRound(roundNumber, activeTeamId, picked.card.id, rng),
          usedSpectrumIds: picked.usedSpectrumIds,
        };
      }),
      resetGame: assign(() => emptyContext()),
    },
  }).createMachine({
    id: "brainwave",
    initial: "setup",
    context: emptyContext(),
    states: {
      setup: {
        on: {
          CONFIRM_SETUP: {
            guard: "setupValid",
            target: "playing",
            actions: "startGame",
          },
        },
      },
      playing: {
        initial: "handoverPsychic",
        on: {
          PAUSE: "paused",
          NEW_GAME: {
            target: "setup",
            actions: "resetGame",
          },
        },
        states: {
          hist: {
            type: "history",
            history: "deep",
          },
          handoverPsychic: {
            on: { CONFIRM_HANDOVER: "chooseCardSide" },
          },
          chooseCardSide: {
            on: {
              SELECT_CARD_SIDE: {
                target: "prepareClue",
                actions: "chooseSide",
              },
            },
          },
          prepareClue: {
            on: {
              CONFIRM_CLUE: {
                target: "handoverTeam",
                actions: "confirmClue",
              },
            },
          },
          handoverTeam: {
            on: { CONFIRM_HANDOVER: "teamGuessing" },
          },
          teamGuessing: {
            on: {
              UPDATE_TEAM_GUESS: { actions: "updateGuess" },
              CONFIRM_TEAM_GUESS: {
                guard: "guessReady",
                target: "handoverOpponent",
              },
            },
          },
          handoverOpponent: {
            on: { CONFIRM_HANDOVER: "opponentGuessing" },
          },
          opponentGuessing: {
            on: {
              SELECT_DIRECTION: { actions: "selectDirection" },
              CONFIRM_DIRECTION: {
                guard: "directionReady",
                target: "reveal",
              },
            },
          },
          reveal: {
            on: {
              REVEAL_TARGET: {
                target: "scoring",
                actions: "revealTarget",
              },
            },
          },
          scoring: {
            entry: ["commitScore", "resolveRound"],
            always: { target: "roundComplete" },
          },
          roundComplete: {
            on: {
              NEXT_ROUND: [
                {
                  guard: "gameFinished",
                  target: "#brainwave.finished",
                },
                {
                  target: "handoverPsychic",
                  actions: "beginNextRound",
                },
              ],
            },
          },
        },
      },
      paused: {
        on: {
          RESUME: "playing.hist",
          NEW_GAME: {
            target: "setup",
            actions: "resetGame",
          },
        },
      },
      finished: {
        on: {
          NEW_GAME: {
            target: "setup",
            actions: "resetGame",
          },
        },
      },
    },
  });
}

export const gameMachine = createGameMachine();

export function previewRoundScore(round: Round | null) {
  if (
    !round ||
    round.guessingPosition === null ||
    round.targetCenter === null ||
    !round.opponentDirection
  ) {
    return null;
  }
  const activeTeamPoints = scoreActiveGuess(
    round.guessingPosition,
    round.targetCenter,
    round.targetWidth,
  );
  const opposingTeamPoints = scoreOpponentGuess(
    round.opponentDirection,
    round.guessingPosition,
    round.targetCenter,
    activeTeamPoints,
  );
  return { activeTeamPoints, opposingTeamPoints };
}

export function currentWinner(context: GameContext) {
  return winningTeamId(context.teams);
}
