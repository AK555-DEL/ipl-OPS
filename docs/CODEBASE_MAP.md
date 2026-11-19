# IPL Auction Ops — Codebase & UI Map

This is a guide to the checked-in application source. Generated `dist/` output and installed `node_modules/` are intentionally excluded.

## At a glance

- **Stack:** React 19 + TypeScript + Vite/Tailwind CSS, served by an Express/Node process.
- **UI routes:** landing, operator, arena display, bidder, bids operator, login, deploy.
- **Live state:** Express owns the auction state; clients receive Server-Sent Events (SSE) and send commands over HTTP.
- **Firebase:** Google sign-in and Firestore room/profile integration; the auction engine itself is local server state persisted under `data/`.
- **UI component count:** 21 files in `src/components/` contain 23 component functions (22 exported and one local helper). `App.tsx` adds `App` and `AuctionAppShell`; the two context providers are React components too. That is **27 React component functions total**, counting providers and the local helper. Icons from `lucide-react` are not included.

## 1. System architecture

```mermaid
flowchart LR
  Browser["Browser"]
  Main["src/main.tsx<br/>mount App + global CSS"]
  App["src/App.tsx<br/>route selection, shared state,<br/>SSE, commands, modals"]
  UI["src/components/*<br/>route views + reusable UI"]
  Context["src/contexts/*<br/>auth + sound settings"]
  Lib["src/lib/*<br/>Firebase, media, sound,<br/>view-model helpers"]
  Engine["src/auction/*<br/>rules, tokens, domain types"]
  API["api/index.ts<br/>Vercel adapter"]
  Server["server/index.ts<br/>Express API + persistence"]
  Data["data/*<br/>events, tokens, backups"]
  Seed["seed/players.csv"]
  Assets["public/assets/*<br/>player and franchise imagery"]
  Firebase["Firebase Auth + Firestore"]

  Browser --> Main --> App
  App --> UI
  App --> Context
  UI --> Context
  UI --> Lib
  Context --> Lib
  Lib --> Engine
  API --> Server
  Server --> Engine
  Server --> Data
  Server --> Seed
  UI -. image URLs .-> Assets
  Lib --> Firebase
  Context --> Firebase
  App -- "GET /api/state, /api/players<br/>EventSource /api/stream<br/>POST /api/cmd, /api/reset" --> Server
  Server -- "current auction view" --> App
```

### Runtime state flow

```mermaid
sequenceDiagram
  participant UI as React UI
  participant App as App.tsx
  participant Server as Express server
  participant Engine as Auction engine
  participant Disk as data/ + seed/
  UI->>App: User action
  App->>Server: POST /api/cmd (auth headers + command)
  Server->>Engine: Validate and apply command
  Engine-->>Server: Updated auction state
  Server->>Disk: Persist event/token data
  Server-->>App: Updated view model
  Server-->>App: SSE /api/stream updates
  App-->>UI: Render current view
```

The page initially fetches players and current state, then subscribes to `/api/stream`. If SSE disconnects, `App.tsx` periodically fetches `/api/state`. Route navigation uses the browser History API in `App.tsx` rather than a routing library.

## 2. Routes and screen composition

```mermaid
flowchart TD
  App["App + AuctionAppShell"]
  Landing["/ — LandingPage"]
  Login["/login — LoginPage"]
  Deploy["/deploy — DeployPage"]
  Arena["/arena — ArenaDisplay"]
  Bidder["/bid — BidderConsole"]
  BidsOp["/bids-op, /subop — BidsOperatorConsole"]
  Operator["/operator — Operator Desk"]
  Header["OperatorHeader"]
  Stage["OperatorStage"]
  Squads["OperatorSquads"]
  Stats["OperatorTeamStats"]
  Overlays["App-level overlays<br/>PIN, hotkey guide, share,<br/>join room, sub-op PIN, toast"]

  App --> Landing
  App --> Login
  App --> Deploy
  App --> Arena
  App --> Bidder
  App --> BidsOp
  App --> Operator
  Operator --> Header
  Operator --> Stage
  Operator --> Squads
  Operator --> Stats
  App --> Overlays
  Landing --> HostLogin["HostLoginPanel"]
  Landing --> DeployPanel
  Login --> HostLogin
  Deploy --> DeployPanel["DeployPanel"]
  Arena --> LivePrice["ArenaLivePrice"]
  Arena --> StageCard["StagePlayerCard"]
  Arena --> Shared["Shared pieces"]
  Bidder --> Shared
  BidsOp --> Shared
  Stage --> Shared
  Squads --> Shared
  Stats --> Shared
  Shared --> Portrait["PlayerPortrait"]
  Shared --> Badge["TeamLogoBadge / PlayerTeamLogoPill"]
  Shared --> Sound["GlobalSoundControl"]
```

### Screen responsibilities

| Route | Main file | What it is for |
|---|---|---|
| `/` | `src/components/LandingPage.tsx` | Entry point, event status, role navigation, joining a room, host/deploy panels. |
| `/operator` | `src/App.tsx` + `OperatorHeader`, `OperatorStage`, `OperatorSquads`, `OperatorTeamStats` | Main host control desk. Header switches stage/squad/stats tabs; stage drives the live lot and auction actions. Requires host auth. |
| `/arena` | `src/components/ArenaDisplay.tsx` | Read-mostly broadcast screen with current lot, live price, timer, team standings, recent activity, and auction dashboard. |
| `/bid` | `src/components/BidderConsole.tsx` | Team bidding view; can be locked to a team using the room token. |
| `/bids-op` or `/subop` | `src/components/BidsOperatorConsole.tsx` | Dedicated bid-entry console for the bids sub-operator. |
| `/login` | `src/components/LoginPage.tsx` + `HostLoginPanel` | Host sign-in and session/token management. |
| `/deploy` | `src/components/DeployPage.tsx` + `DeployPanel` | In-app deployment instructions and configuration guidance. |

## 3. Component inventory

The `src/components/` folder has **21 files**. Most exports are page-level screens or shared UI; `TeamRemainingPurseList` is a local helper component in `ArenaLivePrice.tsx`.

| File | Role / notable children |
|---|---|
| `ArenaDisplay.tsx` | Arena/broadcast route; composes `ArenaLivePrice`, `StagePlayerCard`, portraits, team marks, and dashboard sections. |
| `ArenaLivePrice.tsx` | Current lot, bid clock/price, lead team, recent bids, purse data; includes `TeamRemainingPurseList`. |
| `BidderConsole.tsx` | Team room bidding, active lot and controls, history, player list/filter. |
| `BidsOperatorConsole.tsx` | Fast multi-team bid-entry controls and live lot status. |
| `CountryFlagSvg.tsx` | Inline country flag rendering for player details. |
| `DeployPage.tsx` | Deployment route shell/navigation around `DeployPanel`. |
| `DeployPanel.tsx` | Target-specific deployment steps and copyable commands. |
| `GlobalSoundControl.tsx` | Shared mute, volume, and sound cue controls. |
| `HostLoginPanel.tsx` | Host authentication, team token and sub-operator PIN administration. |
| `JoinRoomModal.tsx` | Team token/room entry flow. |
| `LandingPage.tsx` | Public start screen and role selection; embeds host and deploy panels. |
| `LoginPage.tsx` | Login route shell and authentication-required messaging. |
| `OperatorHeader.tsx` | Operator navigation, tabs, search, export, undo/reset, access and help actions. |
| `OperatorSquads.tsx` | Team roster inspection and squad controls. |
| `OperatorStage.tsx` | Main host auction work surface: queue, lot selection, timer, bid/hammer controls. |
| `OperatorTeamStats.tsx` | Sortable team statistics and CSV export. |
| `PlayerPortrait.tsx` | Reusable player image/fallback/accent treatment. |
| `ShareModal.tsx` | LAN/app URLs, QR codes, and copy/share actions. |
| `StagePlayerCard.tsx` | Large broadcast-style card for the current player or franchise title. |
| `SubOpPinModal.tsx` | Unlock the display or bids sub-operator role. |
| `TeamLogoBadge.tsx` | Reusable team badge and `PlayerTeamLogoPill`. |

### Other React composition/state files

- `src/App.tsx` — `App` wraps providers; `AuctionAppShell` owns route switching, shared auction state, server connection, keyboard shortcuts, and app-level overlays.
- `src/contexts/AuthContext.tsx` — Firebase auth plus host, bidder, and sub-operator session state/actions.
- `src/contexts/AudioSettingsContext.tsx` — shared sound enabled/volume state.
- `src/hooks/useAuctionAudioCues.ts` — watches auction view changes and triggers corresponding sound cues.
- `src/main.tsx` — browser mount point and global stylesheet import.

## 4. Source files by responsibility

| Path | Purpose |
|---|---|
| `server/index.ts` | Express app and local runtime: loads CSV/state, serves SPA/API, auth/token checks, auction commands, SSE, export, and persistence/backups. `createApp()` is also the Vercel integration seam. |
| `api/index.ts` | Vercel serverless adapter that forwards requests to `createApp()`. |
| `src/auction/engine.ts` | Auction domain: player CSV parsing, presets, lot queues, bid rules, team composition/purse calculations, event replay, and view-model generation. |
| `src/auction/tokens.ts` | Team token and sub-operator PIN/session creation and lookup. |
| `src/auction/types.ts` | Shared domain/API types: players, teams, events, lots, commands, and view models. |
| `src/lib/arenaDashboard.ts` | Pure calculations for arena dashboard summaries. |
| `src/lib/bidderPanel.ts` | Pure data shaping for the bidder view and history. |
| `src/lib/firebase.ts` | Firebase initialization, Auth/Firestore setup, and room/profile helpers. |
| `src/lib/playerMedia.ts` | Player/team image lookup and presentation helpers. |
| `src/lib/soundFx.ts` | Sound cue definitions, audio settings utilities, and playback helpers. |
| `src/lib/stageCard.ts` | Stage-card formatting, price/timer/purse calculations, and display helpers. |
| `src/index.css` | Tailwind import, color/font tokens, global base styles, broadcast effects, and reduced-motion rules. |

### Server API map

All endpoints below are implemented in `server/index.ts`; Vercel forwards `/api/*` requests through `api/index.ts`.

| Endpoint(s) | Purpose |
|---|---|
| `GET /api/stream` | SSE stream of the current auction view model. |
| `GET /api/state`, `GET /api/players`, `GET /api/health` | Initial state, player catalog, and runtime diagnostics. |
| `/api/host/*` | Host status/login/logout; manage team tokens and sub-operator PINs. |
| `/api/subop/*`, `POST /api/tokens/redeem` | Check/redeem sub-operator and team access. |
| `/api/logos/*` | Read logo status and upload the Delhi Capitals logo. |
| `GET /api/network` | Local port and LAN URLs used by the share dialog. |
| `GET /api/export.csv` | Download auction results. |
| `POST /api/cmd`, `POST /api/reset` | Apply auction actions and reset the auction, subject to role checks. |
| `GET /*` | SPA fallback for browser routes. |

### Root-level app, tooling, and deployment files

| Path | Purpose |
|---|---|
| `package.json` | Project scripts and dependency manifest. |
| `bun.lock` | Bun dependency lockfile (npm scripts are also provided). |
| `index.html` | Browser document shell, title/SEO metadata, Google Fonts, and `#root`. |
| `vite.config.ts` | React/Tailwind plugins, `@` alias, and development HMR behavior. |
| `tsconfig.json` | TypeScript browser/bundler settings and path alias. |
| `eslint.config.js` | ESLint flat config with Firebase security-rules plugin. |
| `.env.example` | Names of supported environment variables with blank example values. |
| `.gitignore` | Excludes dependencies, build output, coverage, logs, and environment files. |
| `DEPLOYMENT.md` | Run and deployment instructions for local, Firebase, and Vercel targets. |
| `CLEANUP.md` | Restructure and verification history. |
| `metadata.json` | AI Studio project capability metadata. |
| `firebase-applet-config.json` | Firebase client configuration consumed by `src/lib/firebase.ts`. |
| `firebase-blueprint.json` | Firebase/AI Studio blueprint metadata. |
| `firebase.json`, `.firebaserc`, `firestore.rules` | Firebase Hosting, project selection, and Firestore access rules. |
| `vercel.json` | Vercel build output and SPA/API rewrite rules. |

## 5. Tests and what they protect

The suite contains **7 test files**. Run all of them with `npm test`.

| Test file | Focus |
|---|---|
| `tests/auction/engine.test.ts` | Auction engine rules, presets, queue/lot transitions, balances, roster constraints, and full-auction simulation. |
| `tests/auction/tokens.test.ts` | Token/PIN generation and lookup. |
| `tests/lib/arenaDashboard.test.ts` | Arena dashboard summaries and updates. |
| `tests/lib/bidderPanel.test.ts` | Bidder view states and history. |
| `tests/lib/playerMedia.test.ts` | Mapped image files, team banners, player IDs, fallback/media helpers. |
| `tests/lib/soundFx.test.ts` | Cue detection and audio setting behavior. |
| `tests/lib/stageCard.test.ts` | Player/title stage formatting and live purse/bid calculations. |

## 6. Data, assets, and deployment boundaries

```text
seed/players.csv                  Canonical player input read by the server
data/events.json                  Persisted auction event log
data/tokens.json                  Persisted access/session token data
data/backups/                     Archived event snapshots
public/assets/aistudio/           Player photos, team banners, and imported design/source artifacts
public/logos/                     Runtime-uploadable/custom team crests
src/assets/images/                Bundled stage-card imagery
firebase-applet-config.json       Firebase client configuration imported by src/lib/firebase.ts
firestore.rules                   Firestore security rules
firebase.json / .firebaserc       Firebase Hosting/project configuration
vercel.json / api/index.ts        Vercel routing and API adapter
DEPLOYMENT.md                     Local, Firebase, and Vercel operations guide
```

Treat Firebase, Vercel, `.env*`, `data/`, `seed/`, and `public/` paths as integration boundaries during a UI redesign. The server and deployment configuration refer to these locations.

## 7. Current visual language and UI redesign direction

### What the current code already establishes

- **Mood:** dark, high-contrast live broadcast / auction operations console.
- **Colors:** deep aubergine surfaces (`#141026` base), warm amber/gold actions (`#fdb813`), pale gold highlights (`#ffdb9f`), and emerald live/success states (`#4edea3`).
- **Type:** Inter for general UI, Space Grotesk for display headings, JetBrains Mono for prices, status, and operational data.
- **Interaction cues:** glows for active bids, scanline/grid texture, animated ticker, compact control surfaces, keyboard shortcuts, visible connection state.
- **Responsive roles:** Arena is a viewing surface; Operator is a dense desktop control surface; Bidder is an action-first team view. Avoid forcing one layout onto all three.

These tokens live in `src/index.css`; most component styling is currently expressed through Tailwind utility classes in the TSX files.

### Suggested design system for a remake

Keep the recognizable broadcast palette, but reserve effects for emphasis:

1. Use neutral layered surfaces for most cards; use amber only for the active lot, bid/confirm actions, and selected navigation.
2. Use emerald consistently for connected/live/valid states and red only for errors or destructive actions.
3. Make spacing, radii, typography, focus rings, and semantic colors named tokens rather than repeating raw values in component classes.
4. Build a small shared set first: `AppShell`, `TopBar`, `ConnectionStatus`, `MetricCard`, `TeamBadge`, `PlayerCard`, `BidButton`, `DataTable`, `Toast`, and accessible `Dialog`.
5. Keep controls touch-friendly on bidder/mobile surfaces; preserve keyboard operation and reduced-motion behavior for live production use.

### Screen layout sketches

**Operator desk — high information density, desktop-first**

```text
┌──────────────────────────────────────────────────────────────────┐
│ Brand / connection │ Stage · Squads · Stats │ Undo · Export · PIN │
├───────────────────────────────────────┬──────────────────────────┤
│ Queue + filters                       │ Live lot / player card   │
│                                       │ Price · timer · leader   │
│ Searchable lots                       │ Bid · sell · unsold      │
├───────────────────────────────────────┴──────────────────────────┤
│ Recent events / team purse & composition summary                 │
└──────────────────────────────────────────────────────────────────┘
```

**Arena display — broadcast-first, readable at a distance**

```text
┌──────────────────────────────────────────────────────────────────┐
│ Event / round / LIVE connection                         sound    │
├──────────────────────────────┬───────────────────────────────────┤
│ Large player/title portrait  │ Current bid + dramatic timer      │
│ Name · role · base price     │ Leading team · next bid             │
├──────────────────────────────┴───────────────────────────────────┤
│ Team purse / standings                         recent bid ticker  │
└──────────────────────────────────────────────────────────────────┘
```

**Bidder — focused, mobile-friendly, low ambiguity**

```text
┌───────────────────────────────────┐
│ Team lock · connection · sound    │
├───────────────────────────────────┤
│ Player portrait, name, role       │
│ Current price · next increment    │
│ Timer and leading team            │
├───────────────────────────────────┤
│        Large BID action           │
│ Purse / squad / recent bids       │
└───────────────────────────────────┘
```

For the remake, preserve these separate jobs-to-be-done and shared domain data, while allowing each surface to use a purpose-built responsive layout.

## 8. Useful commands

```bash
npm run dev       # Start the local Express + Vite development app
npm start         # Start the app in production mode
npm test          # Run all 7 test files
npm run lint      # TypeScript check
npm run build     # Create the production frontend bundle
```
