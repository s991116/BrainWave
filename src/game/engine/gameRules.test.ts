import { describe, expect, it } from "vitest";
import {
  applyRoundScores,
  nextTeamAfterRound,
  pickSpectrumCard,
  setupIsValid,
  shouldCatchUp,
  suddenDeathResult,
  winningTeamId,
} from "./gameRules";
import type { GameContext, SpectrumCard } from "../models/GameState";

const teams = [
  { id: "team-1", name: "A", score: 4 },
  { id: "team-2", name: "B", score: 6 },
] as GameContext["teams"];

function context(overrides: Partial<GameContext> = {}): GameContext {
  return {
    id: "g",
    schemaVersion: 1,
    createdAt: "",
    updatedAt: "",
    teams,
    activeTeamId: "team-1",
    roundNumber: 1,
    gameMode: "NORMAL",
    currentRound: null,
    usedSpectrumIds: [],
    winnerTeamId: null,
    suddenDeath: null,
    lastError: null,
    ...overrides,
  };
}

describe("game rules", () => {
  it("requires two non-empty team names", () => {
    expect(setupIsValid(["Alpha", "Beta"])).toBe(true);
    expect(setupIsValid(["", "Beta"])).toBe(false);
  });

  it("applies round scores once to the correct teams", () => {
    const next = applyRoundScores(teams, "team-1", 3, 1);
    expect(next[0].score).toBe(7);
    expect(next[1].score).toBe(7);
  });

  it("triggers catch-up only after a 4 while still behind", () => {
    expect(shouldCatchUp(4, 5, 6, "NORMAL")).toBe(true);
    expect(shouldCatchUp(4, 6, 6, "NORMAL")).toBe(false);
    expect(shouldCatchUp(3, 5, 6, "NORMAL")).toBe(false);
    expect(shouldCatchUp(4, 5, 6, "SUDDEN_DEATH")).toBe(false);
  });

  it("lets a win take precedence over catch-up", () => {
    const result = nextTeamAfterRound(
      context({
        teams: [
          { id: "team-1", name: "A", score: 10 },
          { id: "team-2", name: "B", score: 11 },
        ],
      }),
      4,
    );
    expect(result.winnerTeamId).toBe("team-2");
  });

  it("enters sudden death on a tie at the winning threshold", () => {
    expect(
      winningTeamId([
        { id: "team-1", name: "A", score: 10 },
        { id: "team-2", name: "B", score: 10 },
      ]),
    ).toBe("TIE");
  });

  it("does not repeat a card until the deck is exhausted", () => {
    const cards: SpectrumCard[] = [
      { id: "c1", sides: { A: { leftLabel: "a", rightLabel: "b" }, B: { leftLabel: "c", rightLabel: "d" } } },
      { id: "c2", sides: { A: { leftLabel: "e", rightLabel: "f" }, B: { leftLabel: "g", rightLabel: "h" } } },
    ];
    const first = pickSpectrumCard(cards, [], () => 0);
    const second = pickSpectrumCard(cards, first.usedSpectrumIds, () => 0);
    expect(second.card.id).not.toBe(first.card.id);
  });

  it("resolves sudden death after both teams have played", () => {
    expect(
      suddenDeathResult(teams, {
        firstTeamId: "team-2",
        completedTeamIds: ["team-2"],
        pointsByTeamId: { "team-1": 1, "team-2": 3 },
      }),
    ).toBeNull();
    expect(
      suddenDeathResult(teams, {
        firstTeamId: "team-2",
        completedTeamIds: ["team-2", "team-1"],
        pointsByTeamId: { "team-1": 1, "team-2": 3 },
      }),
    ).toBe("team-2");
  });
});
