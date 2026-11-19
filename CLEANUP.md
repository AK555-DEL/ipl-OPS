# Cleanup Manifest

## Stack and protected configuration

- Stack: Vite, React 19, TypeScript, Express, Firebase Authentication/Firestore
- Package manager: npm with `bun.lock` also present
- Entry points: `server/index.ts`, `src/main.tsx`, `api/index.ts`
- Protected infrastructure:
  - `firebase.json`
  - `.firebaserc`
  - `firestore.rules`
  - `firebase-applet-config.json`
  - `firebase-blueprint.json`
  - `vercel.json`
  - `.env*`

## Moves

- `server.ts` -> `server/index.ts`
- `src/firebase.ts` -> `src/lib/firebase.ts`
- `src/utils/arenaDashboard.ts` -> `src/lib/arenaDashboard.ts`
- `src/utils/bidderPanel.ts` -> `src/lib/bidderPanel.ts`
- `src/utils/playerMedia.ts` -> `src/lib/playerMedia.ts`
- `src/utils/soundFx.ts` -> `src/lib/soundFx.ts`
- `src/utils/stageCard.ts` -> `src/lib/stageCard.ts`
- `src/auction/*.test.ts` -> `tests/auction/*.test.ts`
- `src/utils/*.test.ts` -> `tests/lib/*.test.ts`

## Deletions

- None. No file was deleted because the generated-looking `public/assets/aistudio` files include active player and franchise assets referenced by application code and tests.

## Readability and tooling changes

- Updated `package.json`:
  - `npm test` now discovers every `tests/**/*.test.ts` file.
  - `npm run clean` now uses Node and works on Windows as well as POSIX systems.

## Verification

- Baseline `npm test`: 11 passed.
- Baseline `npm run lint`: passed.
- Baseline `npm run build`: passed with a 500 KB chunk-size warning.
- Explicit full test discovery: 32 passed.
- Final `npm test`: 32 passed.
- Final `npm run lint`: passed.
- Final `npm run clean`: passed.
- Final `npm run build`: passed with a 500 KB chunk-size warning.
- Live server check: `npm start` served HTTP 200 at `http://127.0.0.1:3000`.
