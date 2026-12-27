# Simple Sandbox `v6` — Post-Implementation Audit (`Phases 1–13`)

> **Scope:** Code-level audit of the improved `v6` multi-scale architecture on branch `v6` (through commit `f8dde6a`, `118/118` tests passing).
> **Companion docs:** [`docs/AUDIT.md`](AUDIT.md) (pre-`v6` autopsy) · [`docs/v6.md`](v6.md) (implementation roadmap).

---

## Executive Summary

- **What improved dramatically:** The new continuous engines (`Cosmos` and `Quantum`) are mathematically real, zero-dependency, and pass all conservation tests:
  - `Cosmos`: `Float64Array` SoA, symplectic Velocity Verlet (`< 0.1%` energy drift over 10,000 ticks), pooled Barnes-Hut quadtree (`< 2%` RMS error vs direct), collisionless `Dark Matter`, Roche limit disruption, and true linear Hubble expansion ($v = H_0 \cdot d$).
  - `Quantum`: `Float32Array` SoA, signed `Ex/Ey/Bz` field grid, symplectic Boris pusher (`< 0.001%` speed drift in uniform `B`), energy-thresholded pair production ($E_\gamma \ge 1.022\text{ MeV}$), $e^-e^+ \to 2\gamma$, and WKB barrier tunneling.
  - `Sandbox`: lossless `vx`/`vy` JSON save/load, `dmMass`/`ripples` in `MacroGrid` snapshots, fixed `Hydrogen → BEC` transmutation, power-gated wired `Heater`/`Cooler`, non-flickering `laserBeams`, 4-edge chunk face permeability (`permR`/`permD`), multiplicative air drag, and cell-mode `Spider`/`Tardigrade`.
- **What is still broken:**
  1. **Browser UX wiring is only ~30% complete** — switching `#engineSelect` to `Cosmos` or `Quantum` renders and steps them, **but the palette, presets modal, Reset, Save/Load, HUD stats, timeline, zoom/pan, and inspector still talk to `Sandbox`**.
  2. **4 real physics bugs** exist inside the new `Cosmos` and `Quantum` engines (sun collapsing in ~5s, infinite quark string-break explosion, `binary_inspiral` never merging, `wrapBounds` breaking WKB/pair presets).
  3. **Several pre-`v6` `Sandbox` items** remain open (`reactions.js` monolith, worker `d.particles` receive side, `Timeline`/`Undo`/`Copy` missing fields, legacy cosmic presets).

---

## 1. Critical Integration Gaps (`src/ui/PlaygroundApp.js`)

| # | Area | Source | What Happens Right Now |
| :---: | :--- | :--- | :--- |
| 1 | **Palette never swaps** | `PlaygroundApp.js:52-53` | Left sidebar stays stuck on the 100 `Sandbox` materials. `cosmosSelectedId` is hardcoded to `'planet'` and `quantumSelectedId` to `'electron'`—no UI to pick `Star`, `Black Hole`, `Dark Matter`, `Positron`, `Gamma Photon`, or `Quark`. |
| 2 | **Presets modal ignores active engine** | `PlaygroundApp.js` (`applyPresetAtZero`, `presetModalCtrl`) | Clicking **Presets…** or **Replay** still lists and loads `Sandbox`'s `PRESETS` into `world`. There is **no UI button** to load any of the 6 `Cosmos` or 5 `Quantum` presets. |
| 3 | **`Reset` bypasses `activeEngine`** | `PlaygroundApp.js:1164-1188` | `#reset` calls `world.resetPhysics(); world.clear(true);` directly instead of resetting the active engine. |
| 4 | **`Save JSON` / `Load JSON` bypass `activeEngine`** | `PlaygroundApp.js:1753-1780` | `#saveWorld` calls `serializeWorld(world)` and `#loadWorld` calls `loadWorldData(world, data)`—saving while in `Cosmos` or `Quantum` exports an empty `Sandbox` grid. |
| 5 | **Status bar, Stats & Timeline read `Sandbox`** | `PlaygroundApp.js:287-318`, `512-566` | `updateStatus()` scans `world.grid` (`0 cells · 330×200`) even when 500 stars are orbiting; `loop()` records `timeline.record(world, sim.tick)` and `statsTracker.sample(world, sim.tick)`. |
| 6 | **No Body Inspector UI** | `CosmosRenderer.js` (`pickBodyAt`) | Clicking a body draws a dashed cyan reticle, but no panel shows its `kind`, `mass`, `speed`, `temp`, `lum`, or `fuel`. |
| 7 | **Zoom/Pan scales CSS canvas** | `PlaygroundApp.js` (wheel/pan) | Wheel zoom and pan transform the HTML `<canvas>` instead of driving `cosmosEngine.renderer.zoom/camX/camY`, making zoomed orbits blurry. |
| 8 | **Hover Tags ignore `Cosmos`/`Quantum`** | `PlaygroundApp.js:320` (`renderTags`) | Cursor X-Ray tags still sample `world.grid` instead of hovered bodies/particles. |
| 9 | **Web Worker particle sync is one-way** | `sim.worker.js:83` vs `PlaygroundApp.js:1384-1404` | `sim.worker.js` sends `particles` back, **but `simWorker.onmessage` never reads `d.particles`**. Also `workerEnabled` does not bypass when `activeEngine.id !== 'sandbox'`. |
| 10 | **Missing tool actions** | `CosmosEngine.js`, `QuantumEngine.js` | `CosmosEngine` has no erase/delete or right-click pan/follow; `QuantumEngine` has no magnet/barrier/target placement tool. |

---

## 2. Physics Bugs Inside the New `Cosmos` & `Quantum` Engines

### 2.1 `Solar System` Sun Collapses Into a Black Hole in ~5 Seconds
- **Where:** `src/engines/cosmos/cosmosPresets.js:21`, `src/engines/cosmos/stellar.js:31-34`, `src/engines/cosmos/CosmosEngine.js:28-35`.
- **Root cause:** Sun spawns with `mass = 600`, `fuel = 250`. In `stepStellarEvolution()`:
  $$L = \left(\frac{600}{100}\right)^{3.5} \approx 529.1$$
  At `dt = 0.04` and `fuelBurnRate = 0.04`, it burns **`0.85` fuel/tick** → collapses into a `BLACK_HOLE` after **~295 ticks (~5s at 60 FPS)**.
- **Fix:** Scale `fuel` with mass/luminosity (or lower default `fuelBurnRate` to `~0.0002` for main-sequence stability, while letting tests pass an explicit higher rate).

### 2.2 `Quark` String-Breaking Causes Infinite Particle Explosion
- **Where:** `src/engines/quantum/reactions.js:42-64`.
- **Root causes:**
  1. When `dist >= stringBreakDist`, it spawns 2 new quarks **without** damping, separating, or re-pairing the stretched pair—so the condition stays true on the **next tick** and floods `capacity = 1500` immediately.
  2. Quarks are paired purely by array index (`qi += 2`), so if one quark dies or an odd quark is spawned, unrelated quarks across the screen abruptly yank toward each other.
- **Fix:** Assign an explicit `pairId` (or nearest-unpaired check) and re-pair / pull back the broken pair into two shorter bound pairs (`pair(a, new1)` and `pair(new2, b)`), preventing repeat breaking on the next tick.

### 2.3 `Binary Star Inspiral` Never Inspirals or Merges
- **Where:** `src/engines/cosmos/cosmosPresets.js:49-51`.
- **Root cause:** Twin neutron stars start at `r = 10` (`separation = 20`, `rSum = 3.2`) with `v = 0.82 * v_circ`. With no GW orbital energy damping, periapsis separation is:
  $$d_{\min} = \frac{1 - e}{1 + e} \cdot 20 \approx 10.1 \gg 3.2 \quad (e = 1 - 0.82^2 = 0.3276)$$
  They orbit elliptically forever without merging or emitting a GW ripple.
- **Fix:** Add gentle Peters-style quadrupole GW orbital decay for tight compact binaries (`WHITE_DWARF`/`NEUTRON_STAR`/`BLACK_HOLE`) **or** lower initial tangential velocity / widen radii so they genuinely inspiral and merge.

### 2.4 `Quantum` `wrapBounds: true` Breaks `wkb_tunneling` & `pair_threshold`
- **Where:** `src/engines/quantum/QuantumEngine.js:33`, `src/engines/quantum/boris.js:75-80`.
- **Root cause:** `wrapBounds` is globally `true`, so electrons reflected off the `barrierWall` in `wkb_tunneling` wrap around the left edge of the screen and hit the barrier from **behind**. Same for stray photons/products in `pair_threshold`.
- **Fix:** Set `wrapBounds` per preset (`true` for `cyclotron`/`ee_collider`/`quark_string`, `false` + despawn at edges for `wkb_tunneling`/`pair_threshold`).

### 2.5 Minor Engine & Test Issues
- **`boris.js:17-18`:** Allocates 2 `Float32Array(n)` every tick when Coulomb is active—pool them on the function/store.
- **`quantum/reactions.js:85-86`:** `e⁻ + e⁺ → 2γ` adds arbitrary `px * 0.1` instead of proper center-of-mass momentum sharing.
- **`cosmos/integrator.js:156`:** `resolveMergers` runs once per tick after `substeps`; very fast close encounters can tunnel between substeps.
- **`tests/cosmos.test.js:64`:** Test title still says `<200ms` while asserting `<350ms`.

---

## 3. Pre-`v6` `AUDIT.md` Items Still Open in `Sandbox`

| Item | Status | Notes |
| :--- | :---: | :--- |
| `src/behaviours/reactions.js` monolith (~1,890 lines) | Open | Splitting into `botany.js`, `chemistry.js`, etc. from Phase 13 was deferred. |
| `TimelineBuffer` & `Undo/Redo` missing `particles`, `macro`, `rx`, `ry` | Open | Rewinding cosmic `Sandbox` scenes leaves stale photons/ripples. |
| `copyRegion` / `pasteRegion` missing `vx`, `vy`, `machines`, `critters` | Open | Only copies `grid`, `life`, `state`, `heat`. |
| Legacy `Sandbox` cosmic presets (`kilonova`, `dyson_swarm`, `type_ia_binary`, `planet_core`, `terraformer`) | Open | Superseded by `CosmosEngine` presets, but still exposed in `Sandbox` preset modal. |
| Legacy `MacroGrid` `charge[]` & `stepSelfGravity()` `0.14` swirl curl | Open | Superseded by `QuantumEngine` & `CosmosEngine`, still present in `Sandbox` modes. |
| `sim.worker.js` `particles` receive side | Open | Sent by worker, ignored by `PlaygroundApp.js`. |

---

## 4. Resolution Status (`v7` Phases 1–10)

All critical integration gaps and new-engine physics bugs above have been resolved in **`v7`** (`124/124` tests passing):
- [x] **Fix Batch A (`v7` Phases 1–3):** Sun `fuelBurnRate` scaled (`0.0002`), `binary_inspiral` GW damping + substep mergers, explicit quark `pairId` + bounded string breaking, exact CoM annihilation, pooled Coulomb buffers, per-preset `wrapBounds`, and worker `d.particles` sync.
- [x] **Fix Batch B (`v7` Phases 4–7):** Dynamic `Cosmos`/`Quantum` sidebar palette, engine-scoped Presets modal/Replay, engine-aware Reset/Status/Timeline/Tags, crisp `Cosmos` vector camera zoom/pan, Selected-Body Inspector HUD, `Cosmos` body eraser, and `Quantum` magnet/target/barrier placement.
- [x] **Phase 14 / `v7` Phases 8–10:** Unified `v4` save/load envelope (`v1–3` backwards compatible), one-way *Planet → Sandbox* & *Star Core → Quantum* zoom-in bridges, `copyRegion`/`pasteRegion` `vx`/`vy` + `TimelineBuffer` `particles` hygiene, and `README.md` sync.
- *Intentionally deferred:* Splitting `src/behaviours/reactions.js` (~1,890 lines) and pruning legacy `Sandbox` cosmic presets.
