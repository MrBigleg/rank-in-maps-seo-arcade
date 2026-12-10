# Rank-in-Maps.com — 1980s Multi-Game Retro Arcade Roadmap

> **Session Alignment Document** — Read this file at the start of every build session before modifying code or adding new games.

---

## 1. Architecture Overview

**Rank-in-Maps Arcade** is a 1980s retro pixel-art multi-game arcade cabinet (`480x360` 4:3 CRT canvas, Dark Navy / Electric Teal / Arcade Gold palette) built with React, TypeScript, Vite, Express, Google Maps Platform, and Convex.

### Core Shell & Shared Services
| Layer | File(s) | Responsibility |
| --- | --- | --- |
| **Cabinet Shell & Routing** | `src/App.tsx`, `src/styles/arcade.css` | Upright 1983 arcade cabinet frame, illuminated `RANK-IN-MAPS.COM` marquee, persistent top High-Score strip, CRT scanlines toggle, global SFX/BGM toggles, and view switching (`hub` vs active game). |
| **Main Arcade Cabinet Hub** | `src/components/ArcadeHub.tsx`, `src/games/catalog.ts` | 12-game Academy cartridge selector showing module unlock status, Maps integration tags, Academy completion meter, and instant launch into built games. |
| **Shared 8-Bit Chiptune Audio** | `src/shared/sound.ts` | Pure Web Audio API 8-bit synthesizer (square/triangle/noise) providing shared cabinet UI chimes, per-game sound effects (Tapper mugs/pins, Paperboy throws/mailboxes/crashes, etc.), and toggleable 8-bit chiptune BGM loops. |
| **Shared Pixel Graphics** | `src/shared/palette.ts`, `src/shared/sprites.ts` | Unified 1983 navy/teal/gold color tokens (`PALETTE`), integer-snapped ASCII pixel sprite renderer (`drawPixelSprite`), and shared icons (Agent Gabriel, 5-Star emblem, Gold Map Pin, life badges). |
| **Convex Cross-Game Leaderboard** | `src/lib/convexLeaderboard.ts` | Cross-game leaderboard client + Academy module progress store. Uses live Convex HTTP endpoints when `VITE_CONVEX_URL` is set, and falls back seamlessly to a localStorage-backed mock store when running locally without Convex provisioned. |
| **Server-Side Maps Proxy** | `server/maps-proxy.ts`, `server/index.ts` | Secure Express API routes (`/api/maps/*`) that call Google Maps Platform using server-only `process.env.GOOGLE_MAPS_API_KEY`, cache responses in memory, validate inputs, and provide deterministic arcade fallback data when offline or unconfigured. |

### Convex Cross-Game Leaderboard Schema

When connected to Convex (`convex/schema.ts`), the leaderboard table uses the following document shape:

```ts
// Document schema for `arcadeScores` table in Convex
export interface ConvexLeaderboardRecord {
  id: string;            // Convex _id or local UUID
  userId: string;        // Authenticated Academy member ID or local guest ID
  agentTag: string;      // 3-character uppercase arcade tag (e.g. "GAB")
  gameId: GameId;        // "tapper" | "paperboy" | "qbert" | ... | "robotron"
  score: number;         // Non-negative integer score
  academyModule: number; // Academy Module 1..12 associated with the game
  wave: number;          // Wave / Day / Stage reached
  createdAt: number;     // Epoch ms timestamp
}
```

Suggested Convex indexes:
- `by_game_score`: `["gameId", "score"]` — fast per-game Top 10 queries.
- `by_score`: `["score"]` — global Top 10 across the entire cabinet.
- `by_user_game`: `["userId", "gameId"]` — personal bests and Academy unlock verification.

---

## 2. Google Maps Platform Integration Rules

All Google Maps Platform traffic **MUST** stay server-side to protect API keys and manage billing quotas:

1. **Zero Client-Side API Keys**:
   - Store the key exclusively in `GOOGLE_MAPS_API_KEY` (via AI Studio **Secrets** panel / server `.env`).
   - Never use `VITE_GOOGLE_MAPS_API_KEY` or pass raw keys to the browser bundle.
2. **Server-Side Express Endpoints (`server/maps-proxy.ts`)**:
   - `GET /api/maps/status` — Returns `{ configured: boolean }` so the cabinet UI can display a `MAPS LIVE` vs `SIM ROUTE` indicator without leaking secrets.
   - `GET /api/maps/street-route?city=<query>` — Calls Google Places API (Text Search / Nearby) & Geocoding to fetch real local street names, verified business names, categories, and addresses for **Paperboy (Game #2)**, **Defender (Game #4)**, and **Pac-Man (Game #7)**.
   - `GET /api/maps/geo-grid?city=<query>&size=7` — (Planned for Game #3 Q\*bert) Generates a 7x7 Local Falcon-style coordinate grid & neighborhood landmark labels around a queried city/business.
   - `GET /api/maps/static-tile?lat=<lat>&lng=<lng>&zoom=<z>` — Proxies dark-navy/teal styled Google Maps Static API image tiles cleanly as PNG bytes with strict coordinate & zoom validation.
3. **Caching, Validation & Rate Limiting**:
   - Normalize and sanitize all query strings (`max 80 chars`, stripped control characters) and clamp lat/lng/zoom numeric bounds.
   - Cache identical server responses in an in-memory TTL cache (`15 minutes`, capped at `200` entries) so repeated replays of the same city incur zero extra Google Maps API calls.
   - Enforce per-IP sliding window rate limits (`30 req/min`) on `/api/maps/*`.
4. **Graceful Arcade Fallback**:
   - If `GOOGLE_MAPS_API_KEY` is unset or an upstream request fails, `/api/maps/*` returns realistic, city-themed fallback street & business data (`source: "arcade-fallback"`) so every game remains 100% playable offline and during CI/testing.

---

## 3. The 12-Game Academy Unlock Progression

Players unlock each notoriously hard 1980s arcade classic as they complete **Rank-in-Maps Academy** modules.

- [x] **Game 1: Tapper (1983)** — *Module 1: GBP Foundations* (`src/games/tapper/`)
  - **Core Loop**: Slide glowing 5-Star Review mugs down 4 Google Maps ranking tier lanes (`3-Pack`, `Map Pack`, `Local`, `Page 2+`) before impatient shoppers, diners, and clients reach Agent Gabriel; collect Gold Map Pin tips along the counter.
  - **Maps Integration**: Ranking tier framing & local customer archetypes.
- [x] **Game 2: Paperboy (1984)** — *Module 2: Citations & NAP* (`src/games/paperboy/`)
  - **Core Loop**: Ride Agent Gabriel's BMX down real local streets pulled from Google Maps Places/Routes data, tossing clean NAP citations into verified local business mailboxes while dodging rogue algorithm vans, 404 potholes, and "Permanently Closed" roadblocks.
  - **Maps Integration**: Server-side `/api/maps/street-route` fetching real street names & local business storefronts for any entered city.
- [ ] **Game 3: Q\*bert (1982)** — *Module 3: Geo-Grid Dominance* (`src/games/qbert/`)
  - **Core Loop**: Hop across an isometric 7x7 Local Falcon-style Geo-Grid overlaid on a real neighbourhood map, flipping red tiles (`#20+` rank) to green (`#1 Map Pack`) while dodging Coily (spam competitors).
  - **Maps Integration**: Real neighborhood Geo-Grid tile + landmark pins via `/api/maps/geo-grid` & `/api/maps/static-tile`.
- [x] **Game 4: Defender (1981)** — *Module 4: Spam Fighting* (`src/games/classics/carts/defenderCart.ts`, adapted from `engine/games/shooter.js`)
  - **Core Loop**: Pilot Agent Gabriel's interceptor over a dark-navy local skyline blasting Keyword-Stuffing UFOs, Diver Scrapers, and Armored Spam Bosses with 5-Star Spread cells and an EMP Spam Filter pulse.
  - **Maps Integration**: Local skyline silhouette & Spam Fighting framing.
- [x] **Game 5: Donkey Kong (1981)** — *Module 5: Multi-Location Mastery* (`src/games/classics/carts/donkeyKongCart.ts`, adapted from `engine/games/platformer.js`)
  - **Core Loop**: Climb moving steel-teal franchise girders with double-jumps, wall-jumps, and air-dashes, stomping patrolling Duplicate Listing bugs and outrunning rising Suspension Lava to reach the `#1 Panel` flag.
  - **Maps Integration**: Multi-location franchise tower progression & Gold Map Pins.
- [x] **Game 6: Frogger (1981)** — *Module 6: Customer Journey & Directions* (`src/games/classics/carts/froggerCart.ts`, adapted from `engine/games/runner.js`)
  - **Core Loop**: Sprint down a midnight Maps boulevard double-jumping, fast-slamming, and Map-Surging over Competitor boulders, stacked 404 Broken-Link crates, and Ad Drones while chaining Gold Map Pin combos.
  - **Maps Integration**: Route boulevard framing & storefront journey milestones.
- [x] **Game 7: Pac-Man (1980)** — *Module 7: Local Radius Sweep* (`src/games/classics/carts/pacmanCart.ts`, adapted from `engine/games/maze.js`)
  - **Core Loop**: Navigate a 2-stage 19×11 street-grid maze gobbling local keywords, dashing around corners, grabbing bonus Gold Map Pins, and using 5-Star Power Pellets to outrank frightened Competitor Ghosts.
  - **Maps Integration**: Local street-block grid topology & radius sweep stages.
- [x] **Game 8: Dig Dug (1982)** — *Module 8: Deep Technical & Schema Audit* (`src/games/classics/carts/digdugCart.ts`, adapted from `engine/games/breakout.js`)
  - **Core Loop**: Smash through 3 layered patterns of Bad Schema & armored Duplicate GMB blocks with glowing 5-Star Audit Balls, timed `AUDIT SMASH` piercing strikes, and `MULTI` / `WIDE` tool drops.
  - **Maps Integration**: Technical audit layer framing & Duplicate GMB demolition.
- [x] **Game 9: Centipede (1980)** — *Module 9: Review Bomb Defence* (`src/games/classics/carts/centipedeCart.ts`, adapted from `engine/games/dodger.js`)
  - **Core Loop**: Phase-dash through falling Fake 1-Star Review bombs, Spam Seekers, and laser-telegraphed Algorithm Crushers, racking up close-dodge bonuses while collecting Verified 5-Star Badges and GBP Shields.
  - **Maps Integration**: Category review shield signals & 5-Star review defence.
- [ ] **Game 10: BurgerTime (1982)** — *Module 10: Profile Completeness Stack* (`src/games/burgertime/`)
  - **Core Loop**: Walk across giant ingredients (Categories, Hours, Photos, Q&A, Services) to drop and stack a complete `#1 Google Business Profile` while dodging "Unverified Edit" hotdogs and eggs.
  - **Maps Integration**: Real local business category checklist from Places types.
- [ ] **Game 11: Joust (1982)** — *Module 11: Map Pack Bidding & Authority* (`src/games/joust/`)
  - **Core Loop**: Flap Agent Gabriel's ostrich above rival agencies in a vertical map-pin arena; higher elevation wins the collision and drops rival pins.
  - **Maps Integration**: Rival local business pin labels in the arena.
- [ ] **Game 12: Robotron: 2084 (1982)** — *Module 12: Automated AI Protection* (`src/games/robotron/`)
  - **Core Loop**: Twin-stick chaos defending your entire multi-location brand network from endless waves of "Algorithm Updates", "Scrapers", and "Auto-Edits".
  - **Maps Integration**: Multi-location brand coordinates rendered as defended nodes.

---

## 4. Modular Directory Layout & GitHub Sync Workflow

To keep every game checkpoint clean, isolated, and merge-conflict-free:

```text
docs/
  ARCADE_ROADMAP.md            # Source of truth for architecture & progress
server/
  index.ts                     # Express app + Vite middleware
  maps-proxy.ts                # Secure server-side Google Maps Platform proxy + TTL cache
src/
  App.tsx                      # Top-level cabinet shell, shared HUD, Hub <-> Game switcher
  components/
    ArcadeHub.tsx              # 12-game Academy selector + shared Convex leaderboard view
  lib/
    convexLeaderboard.ts       # Convex schema types, HTTP adapter + localStorage fallback
    mapsClient.ts              # Frontend client calling /api/maps/* safely
  shared/
    palette.ts                 # 1983 Dark Navy, Teal & Gold palette + canvas constants
    sprites.ts                 # Shared pixel sprite renderer + common icons
    sound.ts                   # Shared 8-bit chiptune Web Audio synthesizer
  games/
    catalog.ts                 # Metadata for all 12 Academy games
    tapper/                    # Game #1 (Module 1: GBP Foundations)
      types.ts | sprites.ts | engine.ts | renderer.ts | TapperGame.tsx
    paperboy/                  # Game #2 (Module 2: Citations & NAP)
      types.ts | sprites.ts | engine.ts | renderer.ts | PaperboyGame.tsx
    <future-game>/             # Games #3–#12 follow the exact same 5-file pattern
```

### Per-Milestone GitHub Checkpoint Rules
1. Build one game per checkpoint inside its own `src/games/<gameId>/` directory.
2. Register the completed game in `src/games/catalog.ts` (`built: true`) and wire its launcher in `src/App.tsx`.
3. Update the checklist in `docs/ARCADE_ROADMAP.md` (`[x]`) before committing.
4. Run `npm run typecheck` and `npm run build` before pushing each milestone.
