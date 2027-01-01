# 02 – Game state machine

## 1. Design principles

Use a hierarchical state machine implemented with XState. The state machine is the authoritative controller of game flow.

- UI components render the current state and send events.
- UI components must not decide game rules.
- Game rules and scoring must be pure, independently testable functions.
- State transitions must validate guards before changing state.
- Persist state after every meaningful transition.
- Hidden target data must not be included in team-facing view models before reveal.

## 2. State hierarchy

### Game lifecycle

- `setup`
- `ready`
- `playing`
- `paused`
- `finished`

### Round lifecycle inside `playing`

- `selectPsychic`
- `prepareClue`
- `handover`
- `teamGuessing`
- `opponentGuessing`
- `reveal`
- `scoring`
- `roundComplete`

### Game mode

- `normal`
- `suddenDeath`

Sudden death is a game mode, not a separate implementation of the round phases. It reuses the same round lifecycle.

## 3. Mermaid state diagram

```mermaid
stateDiagram-v2
    [*] --> setup
    setup --> ready: CONFIRM_SETUP
    ready --> playing: START_GAME

    state playing {
        [*] --> selectPsychic
        selectPsychic --> prepareClue: SELECT_PSYCHIC
        prepareClue --> handover: CONFIRM_CLUE
        handover --> teamGuessing: CONFIRM_HANDOVER
        teamGuessing --> opponentGuessing: CONFIRM_TEAM_GUESS [opponentGuessRequired]
        teamGuessing --> reveal: CONFIRM_TEAM_GUESS [!opponentGuessRequired]
        opponentGuessing --> reveal: CONFIRM_DIRECTION
        reveal --> scoring: REVEAL_TARGET
        scoring --> roundComplete: SCORE_COMMITTED
        roundComplete --> selectPsychic: NEXT_ROUND
    }

    playing --> paused: PAUSE
    paused --> playing: RESUME

    playing --> finished: GAME_WON
    finished --> setup: NEW_GAME
```

The state machine must also support a catch-up transition where the same team remains active for the next round. The transition still enters `selectPsychic`, but does not switch `activeTeamId`.

## 4. Events

Use explicit, typed events. Suggested event names:

```ts
type GameEvent =
  | { type: "CONFIRM_SETUP" }
  | { type: "START_GAME" }
  | { type: "SELECT_PSYCHIC"; playerId: string }
  | { type: "CONFIRM_CLUE"; clue: string }
  | { type: "CONFIRM_HANDOVER" }
  | { type: "UPDATE_TEAM_GUESS"; position: number }
  | { type: "CONFIRM_TEAM_GUESS" }
  | { type: "SELECT_DIRECTION"; direction: "LEFT" | "RIGHT" }
  | { type: "CONFIRM_DIRECTION" }
  | { type: "REVEAL_TARGET" }
  | { type: "SCORE_COMMITTED" }
  | { type: "NEXT_ROUND" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "NEW_GAME" };
```

## 5. Transition table

| Current state | Event | Next state | Guard / effect |
|---|---|---|---|
| `setup` | `CONFIRM_SETUP` | `ready` | Both teams valid |
| `ready` | `START_GAME` | `playing.selectPsychic` | Initialize game |
| `selectPsychic` | `SELECT_PSYCHIC` | `prepareClue` | Player belongs to active team |
| `prepareClue` | `CONFIRM_CLUE` | `handover` | Clue is non-empty |
| `handover` | `CONFIRM_HANDOVER` | `teamGuessing` | Handover confirmed |
| `teamGuessing` | `CONFIRM_TEAM_GUESS` | `opponentGuessing` | Opponent guess required |
| `teamGuessing` | `CONFIRM_TEAM_GUESS` | `reveal` | Opponent guess not required |
| `opponentGuessing` | `CONFIRM_DIRECTION` | `reveal` | Direction selected |
| `reveal` | `REVEAL_TARGET` | `scoring` | Reveal is authorized |
| `scoring` | `SCORE_COMMITTED` | `roundComplete` | Score committed exactly once |
| `roundComplete` | `NEXT_ROUND` | `selectPsychic` | No winner; next team determined |
| Any active round state | `PAUSE` | `paused` | Store previous state |
| `paused` | `RESUME` | Previous state | Restore exact state |
| `roundComplete` | Internal win event | `finished` | Winner determined |

## 6. Guards / invariants

- `setupIsValid`: both teams have non-empty names and at least one player.
- `playerBelongsToActiveTeam`: selected Psychic belongs to active team.
- `clueIsValid`: clue is non-empty after trimming whitespace.
- `guessIsInRange`: guess is a finite number between 0 and 100.
- `directionIsSelected`: direction is `LEFT` or `RIGHT`.
- `scoreNotYetCommitted`: prevent duplicate scoring.
- `targetIsHidden`: target is not exposed to team-facing view before reveal.
- `roundIsNotComplete`: reject late changes after round completion.
- `gameIsNotFinished`: reject gameplay events after game end.

## 7. Round progression algorithm

At round completion:

1. Calculate active-team and opposing-team round points using the configured ruleset.
2. Commit both point values once.
3. Update cumulative team scores.
4. Evaluate the winning condition.
5. Evaluate tie / sudden-death condition.
6. Evaluate catch-up condition.
7. Decide the next active team.
8. Increment round number and initialize the next round.

Order matters. A win must take precedence over catch-up. A catch-up rule must not override a finished game.

## 8. Catch-up rule

Initial intended behaviour:

- If the active team scores the configured perfect score and remains behind after both teams' round points have been applied, the active team receives another turn.
- Otherwise, the other team becomes active.

Keep this rule configurable until confirmed against the intended ruleset.

## 9. Pause model

Do not model pause as a destructive replacement of the round state. Store the exact prior state and restore it.

Suggested representation:

```ts
interface PauseContext {
  isPaused: boolean;
  previousStateValue: unknown;
}
```

The persisted state must include the current clue, target, guess position and all selections needed to resume.

## 10. Sudden death

Sudden death must reuse the normal round lifecycle. Track the sudden-death mode and the additional data needed to determine when each team has completed its required turn.

Do not assume the exact sudden-death procedure until the intended ruleset is confirmed. Make the number and order of sudden-death turns configurable.

## 11. State machine implementation guidance

Use XState for orchestration, but keep domain logic outside the machine:

- `scoring.ts`: pure scoring calculations.
- `gameRules.ts`: win, tie, catch-up and turn-order decisions.
- `gameGuards.ts`: transition predicates.
- `gameMachine.ts`: state orchestration and event handling.

The machine must be deterministic when given the same initial state, event sequence and random seed / generated target.
