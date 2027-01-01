# 01 – Product and functional specification

## 1. Product overview

Create a mobile-first social party game in which two teams interpret a clue and position a marker on a spectrum between two opposing concepts. A hidden target area determines the score.

The MVP uses one shared mobile device. Players pass the device between the Psychic and the team as required. The application must work offline after its initial successful load.

## 2. Core concepts

- **Game:** A session containing two teams and multiple rounds.
- **Team:** One of two competing teams.
- **Player:** A person assigned to exactly one team.
- **Active team:** The team currently giving a clue and making the main guess.
- **Psychic:** The active-team player who can see the target and provides the clue.
- **Spectrum:** A pair of opposing concepts representing values from 0 to 100.
- **Target:** A hidden scoring area on the spectrum, defined by a centre and width.
- **Clue:** A word or short phrase supplied by the Psychic.
- **Team guess:** The active team's selected position from 0 to 100.
- **Opponent direction guess:** The opposing team's LEFT or RIGHT choice, where applicable.
- **Round:** One complete clue, guess, reveal and scoring cycle.

## 3. Default game setup

- Exactly two teams.
- At least one player per team.
- Team names must not be empty.
- Each player belongs to exactly one team.
- The first team starts with 0 points and the second team starts with 1 point, following the initial design assumption. Make starting scores configurable until the intended ruleset is confirmed.
- The winning threshold is initially 10 points, but must be configurable.
- The game starts only after setup is valid and confirmed.

## 4. Normal round flow

1. Select the Psychic from the active team.
2. Select a spectrum card and generate a hidden target.
3. Show the spectrum and target only to the Psychic.
4. Psychic enters and confirms a clue.
5. Show a handover screen so the device can be passed to the active team.
6. Active team discusses the clue and moves the marker from 0 to 100.
7. Active team confirms its guess.
8. If required by the scoring rules, the opposing team selects LEFT or RIGHT.
9. Reveal the target.
10. Calculate and display round points.
11. Update total scores.
12. Check win, tie/sudden-death and catch-up conditions.
13. Start the next round or finish the game.

## 5. Functional requirements – Gherkin

### Feature: Game setup

```gherkin
Feature: Game setup

  Scenario: Start a new game
    Given the application is open
    When the user selects "New Game"
    Then a new game setup is displayed
    And the user can enter two team names
    And the user can add players to each team
    And the game has not started yet

  Scenario: Configure team names
    Given a new game is being configured
    When the user enters team names
    Then both team names must be non-empty
    And both names are displayed throughout the game

  Scenario: Add players to teams
    Given a new game is being configured
    When the user adds a player
    Then the player must have a non-empty name
    And the player must belong to exactly one team

  Scenario: Prevent invalid setup
    Given one or both teams have no players
    When the user attempts to start the game
    Then the application prevents the game from starting
    And displays a useful validation message

  Scenario: Start a valid game
    Given both teams have at least one player
    And both team names are valid
    When the user confirms the setup
    Then the game enters the first round
    And the first active team is selected
```

### Feature: Game overview

```gherkin
Feature: Game overview

  Scenario: Display game overview
    Given a game has started
    When the game overview is displayed
    Then both team names and scores are visible
    And the active team is clearly indicated
    And the round number is visible

  Scenario: Update scores
    Given a round has been scored
    When the score changes are committed
    Then both team scores are updated immediately
```

### Feature: Psychic selection

```gherkin
Feature: Psychic selection

  Scenario: Select a Psychic
    Given a new round is starting
    When a player from the active team is selected
    Then that player becomes the Psychic for the round

  Scenario: Prevent selection from opposing team
    Given the active team is selecting a Psychic
    When a player from the opposing team is selected
    Then the selection is rejected

  Scenario: Rotate Psychic
    Given the active team has multiple players
    And a player was Psychic in the previous turn for that team
    When the next Psychic is selected automatically
    Then the system should select another eligible player
```

### Feature: Spectrum and target generation

```gherkin
Feature: Spectrum and target generation

  Scenario: Generate a spectrum
    Given a new round has started
    When the spectrum is prepared
    Then a locally available spectrum card is selected
    And its two opposing concepts are displayed

  Scenario: Generate a target
    Given a spectrum has been selected
    When the target is generated
    Then the target centre is between 0 and 100
    And the target width is valid for the configured scoring model
    And the target remains unchanged for the duration of the round

  Scenario: Show target only to Psychic
    Given the Psychic preparation phase is active
    When the Psychic views the screen
    Then the target area is visible
    And the team-facing view does not display the target

  Scenario: Do not regenerate target on refresh
    Given a round has an existing target
    When the application is refreshed or reopened
    Then the same target is restored
    And a new target is not generated for that round
```

### Feature: Clue preparation

```gherkin
Feature: Clue preparation

  Scenario: Enter a clue
    Given the Psychic can see the target
    When the Psychic enters a clue
    Then the clue is stored in the current round

  Scenario: Prevent empty clue
    Given the Psychic is preparing a clue
    When the Psychic attempts to confirm an empty clue
    Then confirmation is prevented
    And a validation message is displayed

  Scenario: Confirm clue
    Given the Psychic has entered a non-empty clue
    When the Psychic confirms the clue
    Then the clue becomes immutable for the round
    And the game enters the handover phase
    And the target is no longer displayed in the team-facing view
```

### Feature: Handover

```gherkin
Feature: Handover

  Scenario: Hand over the device
    Given the Psychic has confirmed the clue
    When the handover screen is displayed
    Then the application instructs the Psychic to pass the device
    And the target remains hidden
    And the team can continue when handover is confirmed

  Scenario: Confirm handover
    Given the handover screen is displayed
    When the user confirms handover
    Then the game enters the team guessing phase
```

### Feature: Team guessing

```gherkin
Feature: Team guessing

  Scenario: Display spectrum for guessing
    Given the clue has been confirmed
    And handover has been confirmed
    When team guessing begins
    Then both spectrum endpoints are visible
    And the clue is visible
    And the target is hidden

  Scenario: Move guessing marker
    Given team guessing is active
    When a player drags the marker
    Then the marker follows the touch position
    And the selected value remains between 0 and 100

  Scenario: Confirm team guess
    Given the team has positioned the marker
    When the team confirms the guess
    Then the position becomes immutable
    And the application proceeds according to the opponent-guess rules

  Scenario: Prevent changes after confirmation
    Given the team guess has been confirmed
    When a player attempts to move the marker
    Then the change is rejected
```

### Feature: Opponent direction guess

```gherkin
Feature: Opponent direction guess

  Scenario: Offer direction guess when eligible
    Given the active team's result makes an opponent guess available
    When the opponent-guess phase begins
    Then LEFT and RIGHT options are displayed

  Scenario: Confirm direction
    Given the opposing team has selected LEFT or RIGHT
    When the selection is confirmed
    Then the direction becomes immutable
    And the game proceeds to reveal

  Scenario: Skip direction guess when not eligible
    Given the active team's result makes an opponent guess unavailable
    When scoring rules are evaluated
    Then the opponent-guess phase is skipped
    And the game proceeds to reveal
```

### Feature: Reveal and scoring

```gherkin
Feature: Reveal and scoring

  Scenario: Reveal target
    Given all required guesses have been confirmed
    When the reveal phase starts
    Then the target area becomes visible
    And the team marker remains visible
    And scoring is calculated

  Scenario: Calculate active team score
    Given the target has been revealed
    When the active team's guess is evaluated
    Then the score is calculated from the distance to the target centre
    And the configured scoring bands are applied

  Scenario: Calculate opposing team score
    Given an opponent direction guess was required and confirmed
    When the target centre is compared with the team marker
    Then the opposing team's point is awarded only if the direction is correct
    And any exception for a perfect active-team score is applied

  Scenario: Commit score once
    Given the round has been scored
    When the scoring transition is processed again
    Then the same round points are not added a second time
```

### Feature: Round progression

```gherkin
Feature: Round progression

  Scenario: Start next round
    Given a round is complete
    And the game has not been won
    And no special rule grants the active team another turn
    When the next round starts
    Then the opposing team becomes active
    And the round number increases
    And round-specific data is reset

  Scenario: Keep same team active after catch-up trigger
    Given a round is complete
    And the catch-up rule has been triggered
    When the next round starts
    Then the same team remains active
    And a new round is initialized
```

### Feature: Catch-up rule

```gherkin
Feature: Catch-up rule

  Scenario: Trigger catch-up
    Given the active team has scored the configured perfect score
    And the active team is still behind after all round scores are applied
    When round progression is evaluated
    Then the active team receives another turn

  Scenario: Do not trigger catch-up
    Given the active team has scored the configured perfect score
    And the active team is no longer behind
    When round progression is evaluated
    Then the opposing team becomes active
```

### Feature: Winning and sudden death

```gherkin
Feature: Winning and sudden death

  Scenario: Determine a winner
    Given a round has been scored
    When the configured winning condition is met
    Then the game checks the final scores
    And declares a winner when the ruleset determines one

  Scenario: Enter sudden death
    Given the configured winning threshold has been reached
    And the teams are tied
    When the end-of-round rules are evaluated
    Then the game enters sudden death

  Scenario: Continue tied sudden death
    Given sudden death is active
    And the teams remain tied after the required sudden-death turns
    When the sudden-death round is completed
    Then another sudden-death cycle begins
```

### Feature: Pause and resume

```gherkin
Feature: Pause and resume

  Scenario: Pause game
    Given a game is in progress
    When the user selects pause
    Then the current game state is saved
    And the game enters the paused state

  Scenario: Resume game
    Given the game is paused
    When the user selects resume
    Then the exact previous round state is restored
    And all round data is preserved
```

### Feature: Mobile user experience

```gherkin
Feature: Mobile user experience

  Scenario: Display on mobile
    Given the application is opened on a mobile device
    When a game screen is displayed
    Then the interface fits the viewport
    And horizontal scrolling is not required
    And portrait orientation is supported

  Scenario: Drag marker with touch
    Given team guessing is active
    When a player touches and drags the marker
    Then the marker follows the finger
    And the marker is constrained to the spectrum

  Scenario: Prevent accidental confirmation
    Given an action will become irreversible
    When the user confirms the action
    Then the interface clearly communicates that the action is final
```

### Feature: Local persistence

```gherkin
Feature: Local persistence

  Scenario: Save game state
    Given a game is in progress
    When a meaningful state transition occurs
    Then the complete resumable game state is saved locally

  Scenario: Restore game
    Given a saved game exists
    When the application is reopened
    Then the application offers to resume the saved game
    And restores the saved state if accepted

  Scenario: Preserve target
    Given a round has started
    When the application is refreshed
    Then the existing target is restored
    And the target is not regenerated

  Scenario: Handle storage failure
    Given the application attempts to save game data
    When local storage fails
    Then the user is informed
    And the application does not claim the save succeeded
```
