# 03 – Technical architecture

## 1. Architecture goals

Build a maintainable, mobile-first PWA that:

- Runs locally on one device without a backend.
- Works offline after initial installation / successful load.
- Separates game rules from UI and browser APIs.
- Persists the active game reliably.
- Can later be extended to online multiplayer.
- Supports Danish player-facing content initially and additional languages later.

## 2. Recommended technology stack

| Concern | Recommendation |
|---|---|
| UI framework | React |
| Language | TypeScript |
| Build tool | Vite |
| State machine | XState |
| Styling | CSS Modules or structured CSS |
| Local database | IndexedDB |
| IndexedDB wrapper | Dexie.js |
| PWA integration | vite-plugin-pwa |
| Service worker caching | Workbox through vite-plugin-pwa |
| Unit tests | Vitest |
| Browser / E2E tests | Playwright |
| Hosting | Static HTTPS hosting |

Avoid a backend for the first release.

## 3. Logical architecture

```mermaid
flowchart TB
    PWA[Installed Mobile PWA]
    UI[React UI Components]
    SM[XState Game Machine]
    RULES[Domain Rules and Scoring]
    REPO[Persistence Repository]
    DB[(IndexedDB)]
    CONTENT[Local Spectrum Content]
    SW[Service Worker and Cache Storage]

    PWA --> UI
    UI --> SM
    SM --> RULES
    SM --> REPO
    REPO --> DB
    SM --> CONTENT
    PWA --> SW
```

## 4. Project structure

```text
wavelength/
├── public/
│   ├── icons/
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── apple-touch-icon.png
│   └── favicon.ico
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers.tsx
│   ├── game/
│   │   ├── machine/
│   │   │   ├── gameMachine.ts
│   │   │   ├── gameGuards.ts
│   │   │   ├── gameActions.ts
│   │   │   └── gameTransitions.ts
│   │   ├── engine/
│   │   │   ├── scoring.ts
│   │   │   ├── roundManager.ts
│   │   │   └── gameRules.ts
│   │   └── models/
│   │       ├── GameState.ts
│   │       ├── Team.ts
│   │       ├── Player.ts
│   │       └── Round.ts
│   ├── components/
│   │   ├── setup/
│   │   ├── game/
│   │   ├── psychic/
│   │   ├── guessing/
│   │   ├── reveal/
│   │   └── common/
│   ├── content/
│   │   ├── spectra/
│   │   ├── translations/
│   │   └── categories/
│   ├── persistence/
│   │   ├── database.ts
│   │   ├── gameRepository.ts
│   │   └── migrations.ts
│   ├── hooks/
│   │   ├── useGame.ts
│   │   └── useInstallPrompt.ts
│   ├── styles/
│   │   ├── global.css
│   │   └── variables.css
│   └── main.tsx
├── index.html
├── manifest.webmanifest
├── vite.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

## 5. Domain model

Use explicit domain types. The following is an initial model and may be refined during implementation.

```ts
export type TeamId = string;
export type PlayerId = string;

export interface Player {
  id: PlayerId;
  name: string;
  teamId: TeamId;
}

export interface Team {
  id: TeamId;
  name: string;
  score: number;
  playerIds: PlayerId[];
}

export interface Spectrum {
  id: string;
  leftLabel: string;
  rightLabel: string;
  category?: string;
}

export interface Round {
  id: string;
  roundNumber: number;
  activeTeamId: TeamId;
  psychicId: PlayerId;
  spectrumId: string;

  // Hidden until reveal. Do not expose through team-facing view models.
  targetCenter: number;
  targetWidth: number;

  clue: string | null;
  guessingPosition: number | null;
  opponentDirection: "LEFT" | "RIGHT" | null;

  activeTeamPoints: number | null;
  opposingTeamPoints: number | null;

  scoreCommitted: boolean;
  revealed: boolean;
  completed: boolean;
}

export type GameMode = "NORMAL" | "SUDDEN_DEATH";

export interface GameRecord {
  id: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;

  teams: Team[];
  players: Player[];

  activeTeamId: TeamId;
  roundNumber: number;
  gameMode: GameMode;

  currentRound: Round | null;
  lifecycle: "SETUP" | "READY" | "IN_PROGRESS" | "PAUSED" | "FINISHED";

  winnerTeamId: TeamId | null;
}
```

## 6. Hidden information and view models

The internal game state may contain the target before reveal. The team-facing UI must not receive it.

Use separate view models:

```ts
interface TeamRoundView {
  spectrum: Spectrum;
  clue: string;
  guessingPosition: number | null;
  phase: string;
}

interface PsychicRoundView extends TeamRoundView {
  targetCenter: number;
  targetWidth: number;
}
```

Only the Psychic view may use `PsychicRoundView` before reveal. The team-facing screen must use `TeamRoundView`.

For the single-device MVP, this is primarily a UI and accidental-disclosure safeguard. If online multiplayer is added, hidden information must also be protected at the server/API boundary.

## 7. Separation of responsibilities

### React UI

- Render the state.
- Collect user input.
- Send typed events to the game machine.
- Do not calculate scores or decide turns.

### State machine

- Validate transitions.
- Coordinate game phases.
- Call domain functions.
- Trigger persistence after meaningful transitions.

### Domain engine

- Pure scoring functions.
- Catch-up and winning rules.
- Turn order.
- Target generation interfaces.
- No React imports, DOM access, localStorage or IndexedDB calls.

### Persistence

- Save and restore game records.
- Handle schema migrations.
- Expose repository methods, not raw database operations to UI components.

### Content

- Store original spectrum prompts locally.
- Keep content separate from code.
- Support language-specific labels.
- Do not bundle copied commercial card content without permission.

## 8. Persistence design

Use Dexie.js over IndexedDB.

Suggested tables:

- `games`
- `gameHistory`
- `settings`

Persist after each meaningful transition, including clue confirmation, guess changes (debounced if needed), confirmations, reveal and scoring.

Use a schema version and migration strategy. Do not clear existing game data when deploying a new app version.

## 9. Randomness

Generate the target once when the round is initialized. Persist the generated target immediately. Never regenerate it on refresh or restore.

For deterministic tests, inject a random-number generator or target factory. Tests should be able to supply a known target.

## 10. Future multiplayer boundary

Do not implement multiplayer in the MVP. Keep the game engine independent of persistence and UI so a future remote repository / server-authoritative game service can be introduced.

Do not pretend that hiding a field in React is sufficient security for a future multiplayer implementation.
