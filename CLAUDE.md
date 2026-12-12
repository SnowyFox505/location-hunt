# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev               # Start dev server at http://localhost:5173
npm run build             # Production build (outputs to dist/)
npm run preview           # Serve production build locally
npm run lint              # ESLint check
npx vercel deploy --prod  # Deploy to production
```

After any code change, commit → push → `npx vercel deploy --prod`. GitHub and Vercel are already linked; pushes auto-deploy but the Vercel CLI command is faster for immediate releases.

## Environment

Create `.env` in the project root (never commit it — it's gitignored):
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_DATABASE_URL=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_CARTO_API_KEY=...
```
Note: Vite requires the `VITE_` prefix. `VITE_*` values are inlined at build time, so every variable must **also** exist in Vercel (`npx vercel env add NAME production`) or the deployed build ships without it. `VITE_CARTO_API_KEY` is the CARTO Basemaps key; without it tiles show an "API key required" watermark (see Map rendering).

There is no test suite — verification is `npm run lint` + `npm run build` + manual play in the browser. Firebase project: `locationhunt-d90c3`, Realtime Database in `europe-west1`.

Required Firebase Console settings:
- Authentication → Email/Password enabled
- Realtime Database rules:
```json
{ "rules": { ".read": "auth != null", ".write": "auth != null",
  "sessions": { ".indexOn": ["meta/code"] } } }
```

## Architecture

**Stack:** Vite 8 + React 19 + Tailwind CSS v4 + Firebase (Auth + Realtime DB) + react-leaflet v4 + leaflet-draw + vite-plugin-pwa

### Session lifecycle

`meta.status` drives all navigation. Every game screen listens to Firebase via `GameContext` and redirects based on status:

```
waiting → hiding → playing → ended
                              ↑
              closed (host left lobby — kicks all players to /home)
```

### Firebase data structure

```
sessions/{sessionId}/
  meta/         host, code, status, createdAt, gameMode,
                settings{gameDuration, hidingDuration, pingInterval}
  players/{uid}/  name, role, color, lat, lng, caught, caughtAt, caughtBy,
                  lastPing, online, lastMovedAt, lastLat, lastLng,
                  lastCampingPingAt, zombie (zombie mode only),
                  usedDecoy, queuedDecoy{lat,lng}, decoyPingTimestamp,
                  points, ghostUsed, ghostActive, fakePingActive (abilities mode only)
  abilities/radar/{uid}  expiresAt (abilities mode, seeker radar — 15s)
  zone/polygon  array of {lat,lng}
  shrinkZones/  array of polygons (pre-computed at game start, shrink mode only)
                [original, step1, step2] — each polygon is array of {lat,lng}
  game/         startedAt, endsAt, nextPingAt, pingInterval, pingCount,
                currentShrinkStep, nextShrinkAt, shrinkInterval (shrink mode only)
  stats/        endedAt, winner
  pings/{timestamp}/{uid}/  lat, lng, name
  catchRequests/{uid}/      seekerUid, seekerName, timestamp

users/{uid}/    displayName, color, photoBase64,
                stats{gamesPlayed, gamesWon, totalDistance, currentStreak, bestStreak}

savedZones/{uid}/{zoneId}/  name, polygon, createdAt, shareCode
sharedZones/{code}/         name, polygon, createdBy, createdAt
```

### Data flow

`GameProvider` (`src/contexts/GameContext.jsx`) wraps all game screens. Holds a single `onValue()` listener on `sessions/{sessionId}` and exposes: `meta`, `players[]`, `zone`, `game`, `stats`, `pings`, `catchRequests`, `loading`. Every game page wraps itself in `<GameProvider sessionId={sessionId}>`.

`useSession` (`src/hooks/useSession.js`) owns all Firebase writes: `createSession(uid, displayName, settings, zone, gameMode)`, `joinSession`, `startGame` (with optional random role assignments), `setPlayerRole`, `endGame`, `resetSession`, `updateSettings`, `transferHost`, `updatePlayerStats`. `createSession` and `joinSession` both fetch `users/{uid}/color` from Firebase and save `{sessionId, code, ts}` to `localStorage('lastSession')`.

`useGPS` (`src/hooks/useGPS.js`) runs `watchPosition` and throttle-writes lat/lng to Firebase every 5 seconds. Also sets `onDisconnect` to mark player offline.

`usePings` (`src/hooks/usePings.js`) runs only for seekers. Uses `runTransaction` on `game/nextPingAt` so only one client writes each ping batch — avoiding race conditions when multiple seekers are connected.

`useAntiCamping` (`src/hooks/useAntiCamping.js`) runs for seekers every 30 seconds. If a hider hasn't moved >10m in 3 minutes and no seeker is within 50m, it fires a bonus ping. Uses `runTransaction` on `lastCampingPingAt` to deduplicate across multiple seekers.

`useWakeLock` (`src/hooks/useWakeLock.js`) requests the Screen Wake Lock API to keep the display on during gameplay. Re-acquires automatically on iOS when the tab returns to foreground.

`useUserProfile` (`src/hooks/useUserProfile.js`) listens to `users/{uid}` in realtime. Exposes `saveDisplayName`, `saveColor`, `savePhoto` (compresses to 96×96 base64 JPEG), `removePhoto`.

`useZones` (`src/hooks/useZones.js`) manages saved zones at `savedZones/{uid}`. Handles save, delete, share (generates a 6-char code at `sharedZones/{code}`), and import by code.

`useShrinkZone` (`src/hooks/useShrinkZone.js`) advances `game/currentShrinkStep` and `game/nextShrinkAt` atomically via `runTransaction` on the full `game` object. Runs only for seekers (same pattern as `usePings`), checks every 5 seconds. Uses `gameRef = useRef(game)` to avoid stale closure inside `setInterval`.

`computeShrinkZones` (`src/utils/shrinkPolygon.js`) pre-computes all shrink polygon steps at game start. `steps = Math.min(2, Math.floor(gameDurationMinutes / 2))`, `perStepFactor = Math.pow(0.5, 1/steps)` — max 2 steps, ~70% per step, ~50% final area. Returns `[original, step1, step2]`.

`AuthContext` (`src/contexts/AuthContext.jsx`) exposes: `user`, `loading`, `register`, `login`, `logout`, `deleteAccount`, `mapError`. Registering with email + password signs the user in immediately — there is no email verification step. `deleteAccount` removes `users/{uid}`, `savedZones/{uid}`, then calls Firebase `deleteUser`.

### Routing

All routes except `/auth` are wrapped in `<ProtectedRoute>`. The game flow after "Spiel starten":
1. `/lobby/:sessionId` → detects `status=hiding` → navigates to `/game/:sessionId/role-reveal`
2. `/game/:sessionId/role-reveal` — 5-second animated role reveal, then navigates to `/hiding`
3. `/game/:sessionId/hiding` — countdown for hiders to hide; host sets `status=playing` when countdown ends
4. `/game/:sessionId/play` — main game
5. `/game/:sessionId/end` — stats

`localStorage('lastSession')` stores `{sessionId, code, ts}` on create/join. `HomePage` checks this on mount and shows a "Weiterspielen" card if the session is still active (<2h old, status not ended/closed).

### Map tiles

Both maps (`GameMap.jsx` light, `ZoneDrawer.jsx` dark) get their tile URL from `cartoTileUrl(style)` in `src/utils/tiles.js`, which appends `?key=$VITE_CARTO_API_KEY` to `basemaps.cartocdn.com/{light_all|dark_all}`. CARTO's raster basemaps require a key; an un-keyed request returns a small watermark tile instead of failing. If maps show "API key required", the env var is missing locally or in Vercel. Keep CARTO/OSM attribution visible.

### Map rendering — critical constraint

Leaflet `MapContainer` **must** have a parent with an explicit computed height. `height: 100%` does not resolve from flex-determined heights on mobile.

**Working pattern** (used in all game screens):
```jsx
<div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
  <MapContainer className="w-full h-full" ...>
  {/* UI overlaid on top: */}
  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1000 }}>
```

Leaflet's internal z-indexes go up to ~800, so overlaid UI needs `zIndex: 1000+`.

`src/firebase.js` applies the Leaflet icon fix (delete `_getIconUrl`, set custom PNG imports) — this must run before any map renders.

Leaflet `Tooltip` components use class `player-tooltip` (defined in `index.css`) for dark styling — without this override the tooltip background is white.

`PlayerMarker.jsx` uses `useMemo` on the icon object so Leaflet doesn't replace the DOM on every re-render (which would restart CSS animations).

### Modal centering pattern

**Never** use `position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%)` for modals — this breaks on iOS Safari inside certain parent contexts. Always use a full-screen flex backdrop:
```jsx
<div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center',
              justifyContent: 'center', padding: 24, zIndex: 3000 }}
     onClick={onClose}>
  <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 360 }}>
    {/* modal content */}
  </div>
</div>
```

### Styling

Tailwind v4 via `@tailwindcss/vite` plugin (no `tailwind.config.js`). Custom colors defined in `src/index.css` under `@theme`:

| Class | Hex |
|---|---|
| `game-bg` | `#0D1117` |
| `game-card` | `#161B22` |
| `game-border` | `#30363D` |
| `game-text` | `#E6EDF3` |
| `game-muted` | `#8B949E` |
| `game-blue` | `#3B82F6` |
| `game-green` | `#22C55E` |
| `game-orange` | `#F97316` |
| `game-red` | `#EF4444` |

Tailwind v4 opacity modifiers on custom colors are unreliable — use inline `style={{ backgroundColor: 'rgba(...)' }}` instead.

Glass card style used on CreatePage and similar screens:
```js
{ background: 'rgba(22,27,34,0.72)', backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)', border: '1px solid rgba(48,54,61,0.8)', borderRadius: 16 }
```

### Game logic highlights

**Catch mechanic** (`GamePage.jsx`): Seeker runs `haversine` distance check every 2 seconds against all uncaught hiders. If distance < `catchRadius` → seeker sends a catch claim to `catchRequests/{hiderUid}`; hider receives a confirmation modal and must accept.

**Zombie mode** (`meta.gameMode === 'zombie'`): When a hider confirms a catch, their `role` is set to `'seeker'` and `zombie: true` is written instead of `caught: true`. The catch win condition checks `players.filter(p => p.role === 'hider' && p.uid !== user.uid).length === 0`. Zombie players automatically join the ping system (role === 'seeker') and see hider pings. Their marker color is purple (`#A855F7`).

**Schrumpfzone mode** (`meta.gameMode === 'shrink'`): `shrinkZones` is pre-computed by `computeShrinkZones` during `startGame` and stored at `sessions/{sessionId}/shrinkZones`. `useShrinkZone` advances the step via atomic `runTransaction`. `GameMap.jsx` animates the polygon transition over 2500ms (ease-out cubic lerp) and shows a dashed preview ring for the next step. `GamePage.jsx` computes `activeZone = shrinkZones[currentShrinkStep]` and uses it for ALL zone checks (out-of-zone penalty, decoy placement). A 10-second grace period (`shrinkGrace` state) fires when a new step is detected — disables out-of-zone penalty during transition. `prevShrinkStepRef` is initialized to `null` (not 0) to avoid false grace period on join.

**Unsichtbar mode** (`meta.gameMode === 'ghost'` — the internal key is `ghost`, UI label is "Unsichtbar"): no pings at all. `usePings` returns early, anti-camping is disabled, and the ping UI/countdown is hidden in `GamePage`/`LobbyPage`. Seekers instead see `ProximityRadar` (`components/Game/`), a pulsing ring whose speed/color reflects haversine distance to the nearest uncaught hider (<30m red … >150m blue). Seekers get `pings={null}` so no hider position is ever drawn.

**Fähigkeiten mode** (`meta.gameMode === 'abilities'`): point economy + `AbilityShop` (`components/Game/`). `startGame` zeroes `points`/ability flags per player; `resetSession` clears `abilities/`. `usePointsTimer` awards +1/min and +1 movement bonus (≥15m, max once per 2 min). Seeker earns +5 when a hider confirms a catch (`handleConfirmCatch`). Shop items: hider `fakePing` (4, next ping shows a random in-zone point) and `ghost` (6, skipped once; **this is the ability `ghostActive`/`ghostUsed`, unrelated to the `ghost` game mode**); seeker `radar` (3, writes `abilities/radar/{uid}`, `GamePage` draws a bearing arrow for 15s) and `instantPing` (8, writes a ping batch directly). Purchases use `runTransaction` on the player node so points can't go negative. `usePings` and `instantPing` both consume `ghostActive`/`fakePingActive` flags — keep the two ping-building code paths in sync (`usePings.js` and `AbilityShop.jsx`).

**Teammate visibility**: during `playing`, hiders see other hiders and seekers see other seekers on the map (in addition to ping/penalty rules).

**Out-of-zone penalty**: `pointInPolygon` (ray-casting) runs on every GPS update. If a hider is outside the zone, their live position is shown to seekers immediately (orange pulsing marker).

**Ping deduplication** (`GameMap.jsx`): Only the latest ping per hider UID is shown — iterates all `pings/{timestamp}` entries and keeps the newest per player.

**leaflet-draw** (`ZoneDrawer.jsx`): Must be imported as side-effect (`import 'leaflet-draw'`) and draw controls created only inside `useEffect`. The `DrawControl` component calls `useMap()` so it must render inside `<MapContainer>`.

**QR codes**: LobbyPage shows a QR code of the session code via `qrcode.react`. JoinPage has a camera scanner using `jsqr` + `getUserMedia` + `requestAnimationFrame` — scanned code pre-fills the input field. QR flow is in-app only (not scannable by system camera) to keep PWA users within the app.

**`navigator.vibrate` is not supported on iOS** — the vibration utility has been removed entirely.

### CreatePage flow

3-step wizard: **Step 1** → mode picker (full-screen animated 2×2 grid, `available: false` cards shown dimmed with "Demnächst" badge), **Step 2** → settings (Spielzeit, Versteckzeit, Ping-Intervall), **Step 3** → zone drawing + session create. `ProgressDots` inner component shows current step; active dot expands to 20px width. All elements use staggered `fadeInUp` entrance animations. Current modes (all available): `classic`, `zombie`, `shrink`, `ghost` (Unsichtbar), `abilities` (Fähigkeiten). A new mode needs entries in `CreatePage` mode list, the `LobbyPage` mode label, `startGame`/`resetSession` in `useSession`, and the `is*Mode` flags in `GamePage`.
