# BrainWave

Mobile-first, offline-capable pass-and-play spectrum guessing game.

## Scripts

- `npm run dev` – start the local app
- `npm run build` – typecheck and build the PWA
- `npm test` – run domain and state-machine tests
- `npm run preview` – preview the production build

## Play

1. Enter two team names.
2. Pass the phone through the Psychic, team guess, opponent left/right, and reveal phases.
3. First team to reach 10 with the higher score wins. A tie goes to sudden death.

The UI is Danish. English strings are present for later translation.

## GitHub Pages

The production build uses relative asset paths, so it can be hosted at
`https://s991116.github.io/` or `https://s991116.github.io/BrainWave/`.
Pushing to `main` deploys the app through GitHub Actions.
