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

- Removed the user-requested sound feature:
  - `src/components/GlobalSoundControl.tsx`
  - `src/contexts/AudioSettingsContext.tsx`
  - `src/hooks/useAuctionAudioCues.ts`
  - `src/lib/soundFx.ts`
  - `tests/lib/soundFx.test.ts`
  - Removed the soundboard section from `src/components/DeployPanel.tsx` while keeping deployment runbooks.
  - Proof: repository-wide reference search showed sound playback, settings, and cue detection were only used by these modules, the listed console controls/hooks, the deployment soundboard, and the deleted dedicated test file. Those call sites were removed.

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

## Follow-up: UI access, hover states, and sound removal

- `npm run lint`: passed.
- `npm test`: 26 passed after removing the dedicated sound-feature tests.
- `npm run build`: passed with the existing 500 KB chunk-size warning.
- Browser hover check: button filter changes from `none` to `brightness(1.15)`.
- Local `/` and `/api/state`: HTTP 200.
- Direct unauthenticated `/operator`: rendered the Host authentication gate.
- Deploy tab still renders the Local/LAN, Firebase, and Vercel runbooks.
- Dashboard shortcut is absent until the main Host login is active; sub-operator sessions do not satisfy the route guard.
