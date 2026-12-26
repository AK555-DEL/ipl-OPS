# IPL Auction Ops

IPL Auction Ops is a real-time auction operations platform for an 11-team club cricket auction. It brings the host control desk, team bidding rooms, event staff consoles, and a broadcast-style arena display together around one live auction.

The project is built for multi-device club events: run the Node server on a trusted local network, share the event URL or QR codes, and keep the auction ledger on the server. Firebase Authentication and Firestore provide sign-in and profile/room integration; the live auction engine runs in the Node service.

## Highlights

- **Host-only auction dashboard** for managing the event, player queue, live lots, bids, sold/unsold outcomes, and team rosters.
- **11 team rooms** with host-issued room tokens that bind bidding to a team.
- **Separate staff access** for a read-only arena display and a bids operator console.
- **Live updates** delivered to connected browsers over Server-Sent Events (SSE), with HTTP state and command endpoints.
- **Auction rules** for team purses, squad composition, player categories, bid increments, lot timers, and event transitions.
- **MEGA and MINI presets**, with event state persisted as a replayable event log.
- **CSV export**, LAN URL/QR sharing, player and franchise imagery, and in-app deployment runbooks.
- **Dark auction-terminal UI** with compact operational data, emerald live indicators, visible interaction states, and role-specific layouts.

## Roles and routes

| Role or screen | Route | Purpose |
| --- | --- | --- |
| Landing and event entry | `/` | Start here to sign in, join a team room, open a staff console, or view deployment guidance. |
| Main Operator | `/operator` | Full auction control. The route is gated by the Main Operator host session. |
| Arena Display | `/arena` | Read-only live display for a room screen or projector. The Display PIN unlocks this role; the Bids PIN can also access the arena. |
| Team Bidder | `/bid` | Team bidding console. A room token associates the participant with one team. |
| Bids Operator | `/bids-op` or `/subop` | Staff console for recording bids across teams. Requires the Bids Operator PIN or a Main Operator session. |
| Host Login | `/login` | Main Operator sign-in and host token/PIN administration. |
| Deployment | `/deploy` | In-app Local/LAN, Firebase, and Vercel runbooks. |

The Main Operator can sign in with Google or use the local Host Chair flow. From the host desk, they issue team room tokens and distinct Display and Bids Operator PINs. A team token can bid only for its assigned team. The Display role is read-only, and sub-operator PINs do not grant access to host-only actions such as queue management, player release, or auction reset.

## Typical event workflow

1. Start the server on the event machine and open the landing page.
2. Sign in as the Main Operator and prepare the auction. Issue the 11 team room tokens and separate staff PINs.
3. Open `/arena` on a shared display. Give each team its own room token and staff their role-specific PIN.
4. Call lots and manage the queue from the Operator Dashboard while teams and staff use their own devices.
5. Review squad, purse, and auction activity, then export the results as CSV.

## Getting started

### Prerequisites

- Node.js 22.12 or later
- npm

### Development

```bash
npm install
npm run dev
```

Open **http://localhost:3000**. The development command starts the Express application and Vite together, so the UI and `/api/*` routes are available from the same origin.

### Production-style local run

```bash
npm install
npm run build
npm start
```

The server listens on port `3000` by default and binds to `0.0.0.0`, which allows devices on the same LAN to connect when the host firewall permits it. Use the app's **Share** dialog to find LAN URLs and QR codes for the Arena, Bidder, and Operator screens.

> **Network safety:** `0.0.0.0` makes the service reachable from network interfaces on the host. Use it only on a trusted network, configure the optional server PIN, and do not expose the development server directly to the public internet.

## Configuration

The server reads configuration from its Node.js process environment. Set variables in your shell, process manager, or hosting provider. `.env.example` lists project environment variable names; make sure your chosen runner loads a `.env` file if you use one.

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port. Defaults to `3000`. |
| `HOST` | Bind address. Defaults to `0.0.0.0`. |
| `PRESET` | `MEGA` or `MINI`. Defaults to the preset saved with the current event, or `MEGA` for a new event. An existing event log must use the same preset. |
| `PIN` | Optional server PIN for the local Host Chair flow and fallback write-command authorization. |
| `DATA_DIR` | Directory for the event log, token store, and rolling backups. Defaults to `./data` locally; the Vercel adapter uses `/tmp/ipl-auction-data`. |
| `PLAYERS_CSV` | Player catalog input. Defaults to `./seed/players.csv`. |
| `APP_URL` | Optional public/base URL included in network/share information. |

For a fresh MINI event, use a separate data directory if the default `data/` already contains a MEGA event. For example, in PowerShell:

```powershell
$env:PRESET = "MINI"
$env:DATA_DIR = "C:\auction-data\mini"
npm run dev
```

The server refuses to open an existing event log with a different preset. Keep each event's data directory and preset together.

## How it works

```mermaid
flowchart LR
  Browser["Browser clients<br/>React + TypeScript"]
  App["App shell<br/>routes, shared state, auth"]
  Server["Express server<br/>REST API + SSE"]
  Engine["Auction engine<br/>rules + event replay"]
  Disk["Local data<br/>events, tokens, backups"]
  Catalog["seed/players.csv"]
  Firebase["Firebase Auth<br/>and Firestore"]
  Hosting["Firebase Hosting / Vercel"]

  Browser --> App
  App -- "GET state, players<br/>EventSource stream<br/>POST commands" --> Server
  Server --> Engine
  Server --> Disk
  Server --> Catalog
  App --> Firebase
  Hosting -. "serves built SPA" .-> Browser
```

The server loads the player catalog and persisted auction events at startup. The auction engine replays events to construct the current view model. Browser clients fetch initial state, subscribe to `/api/stream` for live updates, and submit role-authorized commands to `/api/cmd`. The server validates commands, persists the event log, and broadcasts the updated view.

The browser Firebase SDK reads `firebase-applet-config.json`. Firebase Hosting, project selection, and Firestore access rules are configured in `firebase.json`, `.firebaserc`, and `firestore.rules`.

### Core API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/state` | Current auction view model. |
| `GET /api/players` | Player and franchise-title catalog. |
| `GET /api/stream` | Server-Sent Events stream for live state updates. |
| `GET /api/health` | Runtime and connection diagnostics. |
| `POST /api/cmd` | Apply an auction command after role and auction-rule checks. |
| `POST /api/reset` | Reset the event; requires Main Operator authorization. |
| `GET /api/export.csv` | Download auction results. |
| `/api/host/*`, `/api/subop/*`, `/api/tokens/*` | Host session, team token, and sub-operator access management. |

## Auction data and rules

- `seed/players.csv` is the default player catalog. Franchise title lots are defined in `src/auction/engine.ts`.
- The engine supports `MEGA` and `MINI` presets, player categories and queues, per-lot timers and increments, bids, sold/unsold outcomes, undo, and roster/purse calculations.
- Team purse, overseas-player, squad-size, bowler, and wicketkeeper constraints are evaluated by the auction engine.
- `data/events.json` is the persisted event log. `data/tokens.json` stores host, team, and sub-operator access state. `data/backups/` contains rolling event snapshots.
- Player imagery and team marks live under `public/assets/` and `public/logos/`.

Treat runtime data as private event data. In particular, `data/tokens.json` can contain active access tokens and PINs, while event logs and backups may reveal auction activity. Review these paths before publishing or pushing a repository; do not share real session credentials or live room tokens.

## Project structure

```text
api/
  index.ts                 Vercel serverless adapter
docs/
  CODEBASE_MAP.md          Detailed architecture and UI/component map
seed/
  players.csv              Default player catalog
server/
  index.ts                 Express API, SSE, persistence, and static serving
src/
  App.tsx                  Routing, shared state, live connection, and overlays
  auction/                 Auction domain rules, tokens, and shared types
  components/              Landing, host, operator, arena, bidder, and deploy UI
  contexts/                Authentication and session state
  lib/                     Firebase, media, and presentation helpers
  main.tsx                 Browser entry point
  index.css                Theme tokens and global styles
tests/
  auction/                 Auction engine and token tests
  lib/                     UI data and media helper tests
public/
  assets/                  Player and franchise imagery
  logos/                   Custom/runtime logo assets
data/
  events.json              Persisted event log
  tokens.json              Host and participant access state
  backups/                 Rolling event snapshots
```

The main React screens are `LandingPage`, `OperatorStage` and related operator panels, `ArenaDisplay`, `BidderConsole`, `BidsOperatorConsole`, and `DeployPanel`. See [docs/CODEBASE_MAP.md](docs/CODEBASE_MAP.md) for the route diagram, component inventory, and deeper source map.

## Development checks

```bash
npm test          # Run the Node test suite through tsx
npm run lint      # TypeScript check (tsc --noEmit)
npm run build     # Create the production frontend bundle in dist/
```

Tests cover auction rules and transitions, token helpers, and the data-shaping/media helpers used by the UI.

## Deployment

For live multi-device bidding, the recommended target is a persistent Node process on the club LAN or a persistent container. It supports long-lived SSE connections and writes the auction event log to disk.

- **Local / club LAN:** `npm run build` followed by `npm start`.
- **Firebase Hosting:** serves the built SPA and can provide Firebase Auth/Firestore integration. Hosting is static; run the Express service separately if the event needs the live auction API.
- **Vercel:** the repository includes `vercel.json` and `api/index.ts`. Serverless storage is ephemeral and long-lived SSE connections may be interrupted, so it is not the preferred target for an event that needs durable state and continuous real-time updates.

See [DEPLOYMENT.md](DEPLOYMENT.md) for Firebase setup, CLI commands, network sharing, and deployment details.
