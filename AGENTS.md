<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# Project guide

An interactive 3D recreation of **Neuschwanstein Castle**, built with **Next.js 16**
(App Router, Turbopack), **TypeScript** (strict), and **Three.js** through
**react-three-fiber** (R3F 9) + **drei** 10. The user can orbit the castle, click
hotspots for facts, scrub a day/night slider, and watch the windows glow at night.

See `README.md` for the user-facing overview. This file is the working guide for
anyone (human or agent) editing the code. `CLAUDE.md` simply imports this file.

## Commands

```bash
npm run dev          # dev server (Turbopack). If 3000 is taken, Next picks the next port.
npm run build        # production build (also runs the TS type check)
npm run lint         # ESLint (flat config)
npm run typecheck    # tsc --noEmit
npm run format       # Prettier write
npm run test         # Vitest (run once)
npm run test:watch   # Vitest watch
```

Before finishing any change, run **`npm run typecheck && npm run lint && npm run test`**
(and `npm run build` for anything non-trivial). Prettier must pass: `npx prettier --check .`.

## The one rule that matters most: `src/lib/` is pure

Everything in `src/lib/` is **framework-free** — no `three`, no `react` imports — so it
can be unit-tested in plain JS and reused by both the render layer and the UI.

- `palette.ts` — colours derived from the real castle.
- `math.ts` — `clamp` / `lerp` / `smoothstep` / `makeRng` (seeded) / hex-colour helpers.
- `sun.ts` — the **day/night model**: `timeOfDay` ∈ [0,1) → sun position, light
  intensity/colour, sky/fog colours, window-glow + star opacity, clock/phase labels.
- `terrain.ts` — the **procedural heightfield** `terrainHeight(x, z)` and
  `isTreePlantable`. This is the single source of truth for ground height.
- `scatter.ts` — deterministic instance placement (forest trees, parapet merlons,
  window bands).
- `castleConfig.ts` — building/tower **layout**: the single source of truth for where
  every mass and tower sits.
- `hotspots.ts` — clickable hotspot data (id, title, 3D position, fact).
- `suppressKnownWarnings.ts` — filters one benign upstream deprecation (see below).

If you add scene logic that is math/data (positions, curves, colours, placement),
put it in `lib/` with a co-located `*.test.ts`, and have the component read from it.

## Coordinate system (1 unit ≈ 1 metre)

- **+X = east** (the low **Gatehouse** end of the ridge) · **−X = west** (the high
  **Palas** end / the prow over the gorge)
- **+Z = south** (Bower / sunny side) · **−Z = north** (Knights' House, Square Tower,
  the **Pöllat gorge** + bridge)
- **Y = up.** Two courtyard terraces: `TERRACE.lower = 0`, `TERRACE.upper = 7`.

Buildings step **up and west** from the dark Gatehouse to the towering Palas — that
asymmetric crescendo is the whole silhouette.

## Render layer (`src/components/`)

- `CastleExperience.tsx` (`'use client'`) owns UI state (`timeOfDay`, `fogginess`,
  `autoRotate`, `playing`, `showLabels`, `selectedHotspotId`) and loads `CastleScene`
  via `next/dynamic({ ssr:false })`.
- `CastleScene.tsx` is the `<Canvas>`: fog, `OrbitControls`, shadows, a `SceneContext`
  provider rendered **inside** the Canvas, and the `Effects` post-processing stack.
  Tone mapping lives in that stack, not on the renderer (see the gotcha below).
- `castle/` — the castle (`Building`, `Gatehouse`, `Palas`, `SquareTower`,
  `RoundTower`, `ArchedWindow`, `Ornaments`, `Castle` composer, `HotspotMarker`).
  Shared materials come from `useCastleMaterials`; geometry builders live in
  `castle/geometry/`.
- `environment/` — `Terrain` (+ rock `Crag`), `Forest`, `Mountains`, `Water`,
  `Gorge` (bridge + waterfall + mist), `Atmosphere` (sky + sun/moon discs + stars +
  a fog-driven cloud layer), `Lighting`, `SkyEnvironment` (a PMREM env map for the
  metals/glass), and `Effects` (the post-processing stack). Helpers:
  `proceduralTextures.ts` (canvas-generated normal/roughness maps) and
  `softTexture.ts` (the soft sprite used for glows and clouds).
- `ui/` — DOM overlay (`ControlsPanel` — the draggable control panel, `InfoCard`,
  `LoadingScreen`).

## Conventions & gotchas (read before touching the 3D code)

- **Imperative R3F is expected.** Animating a frame means mutating GPU objects
  (material props, geometry attributes) in `useFrame`/effects. Because the
  React-Compiler `react-hooks/immutability` rule flags that as a bug, it is disabled
  for the `src/components/castle` and `src/components/environment` directories in
  `eslint.config.mjs`. UI code keeps the full rule set. Read refs only inside
  callbacks/effects, never during render.
- **Dispose what you create.** R3F only auto-disposes objects it instantiates from
  JSX. Any geometry/material you build in `useMemo` (or imperatively) and pass via a
  `geometry=`/`material=` **prop** must be disposed in an unmount effect — the
  codebase does this everywhere (`Forest`, `Terrain`, `Mountains`, `Water`, `Gorge`,
  `Gatehouse`, `Atmosphere`, `useCastleMaterials`). Follow the pattern.
- **`timeOfDay` is a prop, not context.** It is deliberately **not** in
  `SceneContextValue`, so the static castle tree doesn't re-render every tick. The
  only time-driven castle visual (night window glow) is applied by mutating the
  shared glass/gold material in an effect inside `useCastleMaterials`.
- **Terrain is shared.** `terrainHeight` from `lib/terrain.ts` is sampled by the
  forest scatter AND the gorge bridge piers. If you change the terrain, both follow.
  To find real ground heights when placing something, call `terrainHeight(x, z)`
  (a throwaway probe test under `src/lib/` is a fine way to inspect a cross-section).
- **Shadows.** The Canvas uses `shadows="percentage"` (= `PCFShadowMap`), because
  Three 0.185 deprecated the boolean default `PCFSoftShadowMap`. `Lighting.tsx` turns
  `gl.shadowMap.autoUpdate` off and flags the map dirty only when `timeOfDay` changes
  (the sun is the only thing that moves shadows), so don't re-enable per-frame updates.
- **Post-processing owns tone mapping.** The scene renders through an
  `EffectComposer` (`environment/Effects.tsx`): N8AO ambient occlusion, bloom, **tone
  mapping**, vignette, SMAA. Because three only tone-maps when drawing straight to the
  canvas (not to the composer's HDR buffer), the `ToneMapping` effect does it — in
  **`NEUTRAL`** (Khronos PBR Neutral) mode, _not_ ACES. ACES desaturated the bright
  daytime sky to white; Neutral keeps it blue. The HDR buffer needs
  `frameBufferType={HalfFloatType}`, and bloom/vignette strength track `timeOfDay`.
- **Suppressed warning.** R3F 9.6 constructs `THREE.Clock` internally, which Three
  0.185 deprecates in favour of `THREE.Timer`. We can't fix that upstream, so
  `lib/suppressKnownWarnings.ts` filters **only** that exact message (installed at
  `CastleScene` module load). Add to its allow-list sparingly, and never use it to
  hide warnings from our own code.
- **Client boundary.** Anything importing `three` must end up under the
  `ssr:false` dynamic boundary (i.e. reachable only from `CastleScene`), never from a
  Server Component at module scope. Guard any `document`/`window` access.

## How to extend the scene

- **New building/wing** → add an entry to `BUILDINGS` in `castleConfig.ts`, then render
  it in `castle/Castle.tsx` (usually via the generic `<Building>`).
- **New tower** → add to `SQUARE_TOWERS` or `ROUND_TOWERS`; the `Castle` composer maps
  over them.
- **New hotspot** → add to `HOTSPOTS` in `lib/hotspots.ts` with a 3D `position`; markers
  and the info card pick it up automatically.
- **New window/ornament** → reuse the cached geometry in `castle/geometry/` and the
  shared materials from `useCastleMaterials`; don't allocate per-mesh geometry.

## Testing

Vitest + Testing Library (jsdom). Tests live next to the code they cover, e.g.
`src/lib/sun.test.ts`. The current 44 tests cover the colour/day-night maths, the
terrain heightfield, deterministic scatter, and the castle-layout invariants
(east→west ordering, only the gatehouse is brick, the stair tower is tallest, etc.).
Add tests for any new `lib/` logic.

## Visual verification

The `claude-in-chrome` browser extension is **not connected** in this environment, so
to actually see a change, drive headless Chrome against the dev server (software WebGL
via SwiftShader). See the project memory note `visual-verification.md` for the exact
command. The default camera frames the castle from the south-east; the gorge/bridge
sit on the **north** side, so point the camera there (or temporarily edit
`CastleScene`'s camera/`OrbitControls` target, then revert) to inspect them.

## Code style

Prettier-enforced: single quotes, semicolons, trailing commas, 100-col width, 2-space
indent. Match the surrounding comment density and naming. Keep comments about _why_,
not _what_.
