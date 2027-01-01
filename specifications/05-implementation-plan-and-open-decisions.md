# 05 – Implementation plan and open decisions

## 1. Recommended implementation phases

### Phase 1 – Project foundation

- Create React + TypeScript + Vite project.
- Add XState, Dexie, vite-plugin-pwa and test dependencies.
- Configure linting, formatting and TypeScript strict mode.
- Add manifest, icons and service worker configuration.
- Create responsive application shell.

**Acceptance:** App builds, runs locally, and can be installed as a basic PWA in supported browsers.

### Phase 2 – Domain model and game engine

- Define typed game, team, player, spectrum and round models.
- Implement scoring as pure functions.
- Implement win, tie, catch-up and turn-order rules as pure functions.
- Implement target generation with injectable randomness.
- Implement state machine and transition guards.
- Add unit tests for all domain rules.

**Acceptance:** Game engine tests pass without rendering React or requiring a browser.

### Phase 3 – Core gameplay UI

- Game setup.
- Team and player management.
- Psychic selection.
- Psychic clue screen.
- Handover screen.
- Team guessing screen and draggable marker.
- Opponent direction screen.
- Reveal and score screen.
- Round progression and game-over screen.

**Acceptance:** A complete local pass-and-play game can be played from start to finish.

### Phase 4 – Persistence and offline

- Add Dexie database and repository.
- Persist state after meaningful transitions.
- Restore saved games.
- Add schema migrations.
- Verify service-worker caching and offline launch.
- Handle storage errors and app updates.

**Acceptance:** A game can be started, interrupted, the app closed or refreshed, and the same game resumed offline.

### Phase 5 – Quality and release

- Test on real iOS and Android devices.
- Test touch dragging and safe areas.
- Test app installation.
- Test offline operation.
- Test interrupted sessions and storage failures.
- Check accessibility and text scaling.
- Prepare production hosting over HTTPS.

**Acceptance:** All critical gameplay and PWA acceptance tests pass.

## 2. Test strategy

### Unit tests

Test:
- Scoring boundaries.
- Target centre and target width handling.
- LEFT / RIGHT comparison.
- Perfect-score exception.
- Catch-up logic.
- Winning condition.
- Sudden-death progression.
- Turn order and Psychic selection.
- State transition guards.
- Duplicate score prevention.

### State machine tests

Test:
- Every valid transition.
- Every invalid transition.
- Pause and resume from each gameplay phase.
- Restoring a saved state.
- End-game precedence over catch-up.
- Correct skipping of opponent guessing when not eligible.

### End-to-end tests

Test:
- Create a game.
- Add teams and players.
- Complete a full round.
- Complete a full game.
- Refresh in the middle of a round.
- Resume after app restart.
- Play offline after caching.
- Install and launch in standalone mode where test environments support it.

## 3. Open rules decisions – must be resolved before final scoring implementation

The earlier product draft contains provisional rules. Do not silently assume that every provisional detail exactly matches the physical game ruleset.

Confirm the following:

1. **Starting scores:** Is the first team at 0 and the second team at 1, or should both start at 0?
2. **Scoring bands:** What exact distance ranges award 4, 3, 2 or 0 points? Are the boundaries inclusive?
3. **Target shape:** Is the scoring area always the same width, or can it vary?
4. **Opponent guess:** Under exactly which active-team scores may the opposing team guess LEFT / RIGHT?
5. **Opponent points:** Does a correct direction always award one point, and are there exceptions?
6. **Catch-up rule:** What exact score and trailing condition trigger an extra turn?
7. **Win condition:** Does reaching 10 points win immediately, or is the round completed first?
8. **Sudden death:** What exact sequence of turns determines the winner when scores are tied?
9. **Team sizes:** Is one player per team permitted, or should the app require a larger minimum?
10. **Psychic rotation:** Should the app automatically rotate players or let teams choose manually?

Represent these as configuration or rule functions rather than scattering constants through UI components.

## 4. Product decisions for MVP

Recommended defaults:

- One device, pass-and-play.
- Two teams.
- Manual Psychic selection initially, with optional automatic rotation.
- Original spectrum prompt content.
- Danish UI initially, with translation structure ready for English.
- Offline-only gameplay.
- One active saved game, with optional game history.
- No accounts, backend, chat or remote multiplayer.

## 5. Future extensions

Keep these out of the MVP unless explicitly requested:

- Online multiplayer.
- Synchronization between devices.
- User accounts.
- Custom spectrum cards.
- Additional card categories.
- More languages.
- Game history and statistics.
- Custom rule sets.
- Shareable game sessions.

## 6. Definition of done

The MVP is complete when:

- The app is installable as a PWA on supported iOS and Android devices.
- The app can launch offline after its required resources have been cached.
- A complete two-team game can be played on one device.
- The state machine controls all gameplay transitions.
- Scoring and turn rules are covered by automated unit tests.
- Hidden target information is not shown in team-facing screens before reveal.
- Game state survives refresh, app backgrounding and restart.
- App updates preserve saved game data.
- No gameplay feature depends on a backend or live internet connection.
