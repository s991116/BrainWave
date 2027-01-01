import { createActor } from "xstate";
import { describe, expect, it } from "vitest";
import { danishSpectrumCards } from "../../content/spectra/da";
import { createRng } from "../engine/rng";
import { createGameMachine } from "./gameMachine";

function playUntilGuess(actor: ReturnType<typeof createActor>) {
  actor.send({ type: "CONFIRM_SETUP", teamNames: ["Nord", "Syd"] });
  actor.send({ type: "CONFIRM_HANDOVER" });
  actor.send({ type: "SELECT_CARD_SIDE", side: "A" });
  actor.send({ type: "CONFIRM_CLUE" });
  actor.send({ type: "CONFIRM_HANDOVER" });
}

describe("game machine", () => {
  it("rejects invalid setup and starts a valid game", () => {
    const actor = createActor(createGameMachine({ rng: createRng(1) })).start();
    actor.send({ type: "CONFIRM_SETUP", teamNames: ["", "Syd"] });
    expect(actor.getSnapshot().matches("setup")).toBe(true);
    actor.send({ type: "CONFIRM_SETUP", teamNames: ["Nord", "Syd"] });
    expect(actor.getSnapshot().matches({ playing: "handoverPsychic" })).toBe(true);
    expect(actor.getSnapshot().context.teams[0].score).toBe(0);
    expect(actor.getSnapshot().context.teams[1].score).toBe(1);
  });

  it("does not regenerate the target after it is created", () => {
    const actor = createActor(
      createGameMachine({ rng: createRng(7), cards: danishSpectrumCards }),
    ).start();
    playUntilGuess(actor);
    const target = actor.getSnapshot().context.currentRound?.targetCenter;
    actor.send({ type: "UPDATE_TEAM_GUESS", position: 40 });
    expect(actor.getSnapshot().context.currentRound?.targetCenter).toBe(target);
  });

  it("requires a marker before the guess can be confirmed", () => {
    const actor = createActor(createGameMachine({ rng: createRng(3) })).start();
    playUntilGuess(actor);
    actor.send({ type: "CONFIRM_TEAM_GUESS" });
    expect(actor.getSnapshot().matches({ playing: "teamGuessing" })).toBe(true);
  });

  it("always asks the opponent for left or right and commits the score once", () => {
    const actor = createActor(createGameMachine({ rng: createRng(9) })).start();
    playUntilGuess(actor);
    actor.send({ type: "UPDATE_TEAM_GUESS", position: 50 });
    actor.send({ type: "CONFIRM_TEAM_GUESS" });
    actor.send({ type: "CONFIRM_HANDOVER" });
    actor.send({ type: "SELECT_DIRECTION", direction: "LEFT" });
    actor.send({ type: "CONFIRM_DIRECTION" });
    actor.send({ type: "REVEAL_TARGET" });
    const scored = actor.getSnapshot().context.teams.map((team) => team.score);
    expect(actor.getSnapshot().matches({ playing: "roundComplete" })).toBe(true);
    actor.send({ type: "REVEAL_TARGET" });
    expect(actor.getSnapshot().context.teams.map((team) => team.score)).toEqual(
      scored,
    );
  });

  it("ends the game from Team B psychic handover after Team A finishes a turn", () => {
    const actor = createActor(createGameMachine({ rng: createRng(11) })).start();
    playUntilGuess(actor);
    actor.send({ type: "UPDATE_TEAM_GUESS", position: 50 });
    actor.send({ type: "CONFIRM_TEAM_GUESS" });
    actor.send({ type: "CONFIRM_HANDOVER" });
    actor.send({ type: "SELECT_DIRECTION", direction: "LEFT" });
    actor.send({ type: "CONFIRM_DIRECTION" });
    actor.send({ type: "REVEAL_TARGET" });
    actor.send({ type: "NEXT_ROUND" });
    expect(actor.getSnapshot().matches({ playing: "handoverPsychic" })).toBe(true);
    expect(actor.getSnapshot().context.activeTeamId).toBe("team-2");
    actor.send({ type: "NEW_GAME" });
    expect(actor.getSnapshot().matches("setup")).toBe(true);
    expect(actor.getSnapshot().context.currentRound).toBeNull();
    expect(actor.getSnapshot().context.teams.map((team) => team.score)).toEqual([
      0, 1,
    ]);
    actor.send({ type: "CONFIRM_SETUP", teamNames: ["Nord", "Syd"] });
    expect(actor.getSnapshot().context.teams.map((team) => team.score)).toEqual([
      0, 1,
    ]);
  });

  it("restores the exact phase after pause", () => {
    const actor = createActor(createGameMachine({ rng: createRng(4) })).start();
    playUntilGuess(actor);
    actor.send({ type: "PAUSE" });
    expect(actor.getSnapshot().matches("paused")).toBe(true);
    actor.send({ type: "RESUME" });
    expect(actor.getSnapshot().matches({ playing: "teamGuessing" })).toBe(true);
  });
});
