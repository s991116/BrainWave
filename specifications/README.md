# Wavelength – Grok Builder project specification

**Purpose:** Build a mobile-first, installable Progressive Web App (PWA) for a team-based spectrum guessing game inspired by the general mechanics of Wavelength.

**Audience:** Grok Builder / implementation agent  
**Specification language:** English for implementation requirements and identifiers  
**Player-facing language:** Initially Danish and English-ready  
**Target:** iOS and Android mobile browsers, with install-to-home-screen support

## Documents

1. [01-product-and-functional-spec.md](01-product-and-functional-spec.md) – product scope, gameplay and Gherkin acceptance criteria.
2. [02-state-machine.md](02-state-machine.md) – game states, transitions, guards and lifecycle rules.
3. [03-technical-architecture.md](03-technical-architecture.md) – recommended stack, code structure and domain model.
4. [04-pwa-and-offline.md](04-pwa-and-offline.md) – installation, service worker, offline behaviour and persistence.
5. [05-implementation-plan-and-open-decisions.md](05-implementation-plan-and-open-decisions.md) – delivery phases, testing and decisions to validate.

## Primary product direction

- Build a **single-device, pass-and-play MVP** first.
- The app must be an installable **offline-first PWA**.
- Use React + TypeScript + Vite.
- Use XState for the state machine.
- Use IndexedDB (through Dexie.js) for persistent local game data.
- Keep the game engine independent of React and browser APIs.
- Do not require a backend for the MVP.
- Design boundaries so online multiplayer can be added later without rewriting the game rules.

## Important implementation instruction

Treat this document set as a starting product specification, not as permission to reproduce proprietary Wavelength card content, artwork, branding, or exact commercial assets. Create original spectrum prompts and original visual design. The exact scoring bands, catch-up rule, winning condition and sudden-death behaviour must be checked against the intended ruleset before being hard-coded; see the open decisions document.

## Global requirements

- Mobile-first, portrait-friendly interface.
- Touch controls with accessible hit areas.
- No horizontal scrolling at normal mobile viewport widths.
- Save state after every meaningful game transition.
- Never expose the hidden target to the team before the reveal phase.
- A refresh, backgrounding or app restart must not silently reset an active game.
- The UI must render from the authoritative game state; components must not implement their own game rules.
