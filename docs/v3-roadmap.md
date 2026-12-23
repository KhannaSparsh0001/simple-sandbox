# Simple Sandbox — v3 Stabilization & Fix Roadmap

A **12-phase**, surgically scoped implementation plan to resolve every flaw documented in [v3.md](v3.md).

Each phase is intentionally kept to **1–3 files** with exact targets, edge-case guards, and concrete unit tests so it can be executed cleanly and verified in a single step with `npm test` (designed for medium-effort reasoning turns).

> **Execution rule:** Execute one phase at a time. Run `npm test` at the end of every phase and keep all existing tests green before moving to the next phase.

---

## Coverage Matrix

| `docs/v3.md` Flaw | Phase |
| :--- | :---: |
| `ambientTemp` slider `min="-30"` vs Space `-200°C` | 1 |
| `ERASER_ID` / `clear()` / `purgeMaterial()` resetting heat to `20°C` | 1 |
| `setCell()` / `_applyCellBrush()` leaving stale `heat`, `vx`, `vy` | 1 |
| `timeline.clear()` never called on Clear / Reset / Preset / Load | 1 |
| `Undo`, `Redo`, `TimelineBuffer` dropping `vx, vy, machines, critters, labels, notes, physics` | 2 |
| `#w=` share links dropping `life, state, heat, vx, vy, machines, critters` | 3 |
| Zombie `MachineManager` entities after Erase | 4 |
| Multi-cell `Piston` retraction deleting manual `Steel` | 4 |
| Conflicting direction mappings (`DIRS_4` vs `PISTON_DIRS`) & hardcoded `CPU` `dir: 0` | 4 |
| Gas double-update on pressure airflow push (`updated[dest] = 1`) | 5 |
| 66k-cell `portals` scan every tick when no portals exist | 5 |
| Per-cell `const ID` / `Set` allocations in `reactions.js` and `Renderer.js` | 5 |
| Permanent chunk wake under `selfGravity` / `emEnabled` | 5 |
| `Black Hole` mass weaker than `Sand` (`density: 999`) | 6 |
| Zero intra-chunk gravity (`o === c` skipped in `MacroGrid`) | 6 |
| `selfGravity` sliding `solid`s (`Stone`, `White Dwarf`, `Neutron Star`) as sand | 6 |
| `Int8Array` 1-cell/tick velocity preventing real orbits | 7 |
| Hard `2000°C` temperature ceiling across stars, plasma, lava | 7 |
| `Crystal` infinite growth without consuming `Water` | 8 |
| `Radioactive` infinite fuel / no depletion | 8 |
| `Water` electrolysis random coin flip instead of `2H + O` | 8 |
| `Neutron Star` pulsar jets blocked by 1 dust pixel & asymmetric Kilonova | 8 |
| `Cloud` lightning bolt capped at 20 vs 45 search range | 8 |
| `Wood` rafts tearing apart pixel-by-pixel & `new Set()` BFS alloc | 8 |
| Superconductors requiring prior `state > 0` & tearing wire apart | 8 |
| Invisible `Laser` beams & non-curved gravitational lensing | 9 |
| Checkerboard fake lensing in `Renderer.js` | 9 |
| Web Worker dropping `machines`, `critters`, `macro`, `laserBeams` | 10 |
| Split-Screen missing copy, `simB.macro` reset, mode picker, live sync | 11 |
| `window.prompt()` for `CPU Block` | 12 |
| No UI brush mode for `CritterAgent` / multi-cell machines or genome inspector | 12 |
| Crowded toolbar & missing pressure/heat visual cues | 12 |

---

## Phase 1 — Ambient Temp, Eraser & Timeline Hygiene
**Goal:** Stop silent temperature/timeline leaks on erase, clear, preset switch, and Space mode slider interaction.
- **Files:** `index.html`, `src/core/World.js`, `src/ui/PlaygroundApp.js`
- **Changes:**
  1. In `index.html`, change `#ambientTemp` from `min="-30"` to `min="-200"`.
  2. In `src/core/World.js`:
     - Replace `AMBIENT_TEMP` with `this.ambientTemp` in `_applyCellBrush()` (`ERASER_ID` branch), `clear()`, and `purgeMaterial()`.
     - In `setCell()`, reset `this.vx[i] = 0; this.vy[i] = 0;` and `this.heat[i] = this.ambientTemp;` (verify callers that override heat do so *after* calling `setCell()`).
     - In `_applyCellBrush()`, reset `this.vx[i] = 0; this.vy[i] = 0;` and set `this.heat[i] = this.ambientTemp;` for non-hot materials (i.e. anything without an explicit heat override like `fire`, `plasma`, `lava`, `steam`).
  3. In `src/ui/PlaygroundApp.js`:
     - Add a tiny helper `resetTimelineUI()` that calls `timeline.clear()`, sets `timelineScrub.max = '0'`, `timelineScrub.value = '0'`, and `timelineVal.textContent = '0/0'`.
     - Call `resetTimelineUI()` inside `#clear`, `#reset`, `presetSelect` `change`, `#replayPreset`, and `#worldFile` load handlers.
- **Tests (`tests/simulation.test.js`):**
  - In `Space` mode (`ambientTemp = -200`), erasing a cell or calling `clear()` sets `heat` to `-200`, not `20`.
  - Calling `setCell()` on a `650°C` cell resets `heat` to `world.ambientTemp` and `vx/vy` to `0`.
- **Exit check:** `npm test` passes cleanly.

---

## Phase 2 — Complete `World` & `TimelineBuffer` Snapshots
**Goal:** Ensure `Undo`, `Redo`, and `Timeline` rewind restore the *entire* world state without dropping momentum, entities, or metadata.
- **Files:** `src/core/World.js`, `src/core/TimelineBuffer.js`, `src/ui/PlaygroundApp.js`
- **Changes:**
  1. In `World.snapshot()`, include:
     - `vx: this.vx.slice()`, `vy: this.vy.slice()`
     - `machines: this.machines.serialize()`
     - `critters: this.critters.serialize()`
     - `labels: this.labels.map((l) => ({ ...l }))`
     - `notes: this.notes`
     - `ambientTemp: this.ambientTemp`
     - `physics: { ...this.physics }`
  2. In `World.restore(snap)`, restore all of the above (guarding missing fields with safe defaults for backwards compatibility with minimal test snapshots).
  3. In `TimelineBuffer.record()` and `restore()`, store and restore `vx`, `vy`, `machines`, and `critters` instead of zeroing `vx`/`vy` and leaving live entities untouched.
  4. In `PlaygroundApp.js`, on `#undo`, `#redo`, and `#timelineScrub` `input`, also call `sim.macro.resetFields()`, `syncPhysicsUI()`, `syncLabBanner()`, and increment `worldEpoch` (clearing `workerPending = false`).
- **Tests (`tests/simulation.test.js`):**
  - Spawn a `CPU Block` machine and a `CritterAgent`, give a cell `vx = 3`, call `pushUndo()`, mutate/kill/erase them, call `undo()` — assert `machines`, `critters`, and `vx` are restored identically.
  - Same verification for `TimelineBuffer.record()` → mutate → `restore()`.
- **Exit check:** `npm test` passes cleanly.

---

## Phase 3 — Lossless `#w=` Share Links
**Goal:** Stop `#w=` share URLs from wiping lifetimes, states, temperatures, machines, and critters.
- **Files:** `src/persistence/worldStorage.js`
- **Changes:**
  1. Add a small reusable `rleEncode(arr)` / `rleDecode(runs, len, fallback)` helper inside `worldStorage.js`.
  2. In `encodeWorldShareHash(world)`, encode:
     - `r`: RLE `grid`
     - `lf`: RLE `life`
     - `st`: RLE `state`
     - `ht`: RLE rounded `heat` (`Math.round(v)`)
     - `m`: `world.machines.serialize()`
     - `cr`: `world.critters.serialize()`
     - (Keep `v, w, h, g, a, p, n, l, c` unchanged.)
  3. In `decodeWorldShareHash()`, decode `lf`, `st`, `ht`, `m`, and `cr` when present (falling back cleanly to defaults for older `#w=` links that don't have them) and pass them to `loadWorldData()`.
  4. Only include `vx`/`vy` if any cell is non-zero (`vxr`, `vyr`) to keep calm-scene URLs short.
- **Tests (`tests/simulation.test.js`):**
  - Round-trip a world containing a powered `Switch`, heated `Iron` (`500°C`), `Fire` (`life = 22`), a `CPU Block`, and a `CritterAgent` through `encodeWorldShareHash` → `decodeWorldShareHash` and verify all fields survive.
  - Verify legacy share tokens lacking `lf/st/ht/m/cr` still decode safely.
- **Exit check:** `npm test` passes cleanly.

---

## Phase 4 — Clean `MachineManager` Ownership & Unified Directions
**Goal:** Eliminate zombie machines, prevent piston retraction from eating manual `Steel`, and unify direction indices.
- **Files:** `src/entities/MachineManager.js`, `src/core/World.js`, `src/behaviours/tools.js`, `src/ui/PlaygroundApp.js`
- **Changes:**
  1. **Owned piston arms:** Add `armCells: []` on every `piston` machine in `MachineManager`. When extending, push placed cell indices into `armCells`; when retracting, only clear indices from `armCells` that still hold `steelId` (never delete unrelated `Steel`).
  2. **Clean erase (no zombies):** In `World._applyCellBrush()`, when `materialId === ERASER_ID`, check `this.machines.findAt(x, y)`. If the hit machine's base cells are all cleared (or immediately on erase), remove it via `removeMachine()` (or add `removeAt(world, x, y)` helper) so erased `CPU`/`Door`/`Piston` entities stop running and never re-stamp cells.
  3. **Unified directions:** Export `DIRS_4 = [[1,0],[0,1],[-1,0],[0,-1]]` (Right, Down, Left, Up) as the shared canonical mapping between `MachineManager.js` and `tools.js` (keep `piston` grid tool backwards-compatible if a test checks default `dir: 0` = Up by clearly aliasing `PISTON_LEGACY_DIRS` only for the 1-pixel tool or updating the test cleanly).
  4. **CPU placement direction:** In `PlaygroundApp.js` `pointerdown`, pass `{ dir: placeDir }` instead of hardcoded `{ dir: 0 }` when placing a `CPU Block`.
- **Tests (`tests/simulation.test.js`):**
  - Place a manual `Steel` block next to an extended multi-cell `Piston` arm — retracting the arm must NOT delete the manual `Steel`.
  - Erase a `CPU Block` / `Door` with `ERASER_ID` brush and step 5 ticks — assert `world.machines.machines.length === 0` and no cells are re-stamped.
- **Exit check:** `npm test` passes cleanly.

---

## Phase 5 — Hot-Path Performance & Double-Update Fixes
**Goal:** Fix airflow double-updates and eliminate wasteful per-tick / per-cell allocations.
- **Files:** `src/core/Simulation.js`, `src/behaviours/reactions.js`, `src/rendering/Renderer.js`
- **Changes:**
  1. **Fix pressure airflow double-update (`Simulation.js`):** In the pressure push block, after `w.swap(i, w.idx(ax, ay))`, set `w.updated[dest] = 1` (already done by `w.swap`, double-check and ensure `w.wake(ax, ay)` is called too).
  2. **Eliminate unconditional 66k-cell `portals` scan (`Simulation.js`):** Only scan for `portals` when `w.activeChunks` is non-empty OR cache `portalCount` / `portals` in `World` updated on `setCell`/`_applyCellBrush`/`clear`/`floodFill`/`pasteRegion`/`restore`. Skip the loop completely when `portalCount === 0`.
  3. **Hoist ID lookup tables (`reactions.js` & `Renderer.js`):**
     - Create a `WeakMap` cache keyed by `registry` returning `{ ids, blackbodyIds, grainIds }` so `reg.idOf(...)` and `new Set(...)` run **once per registry**, not thousands of times per tick/frame.
  4. **Restore chunk sleep in `Space`/`EM` modes (`Simulation.js`):** Only force-wake chunks when `Math.abs(gx[c]) > 0.02 || Math.abs(gy[c]) > 0.02` (for `selfGravity`) or `Math.abs(ex[c]) > 0.04 || Math.abs(ey[c]) > 0.04` (for `emEnabled`) instead of keeping every chunk with `mass > 0` or `charge > 0` permanently awake.
- **Tests (`tests/simulation.test.js`):**
  - Verify a calm isolated single-particle `Space` chunk sleeps after a few ticks instead of staying permanently active.
  - Verify `reactions.js` and `Renderer.js` still handle dynamically registered custom materials cleanly with the cached lookup.
- **Exit check:** `npm test` passes cleanly (and notice faster preset test runtime!).

---

## Phase 6 — `Black Hole` Mass, Intra-Chunk Gravity & Solid Immunity
**Goal:** Fix the three core astrophysics defects in `MacroGrid` and `Simulation`.
- **Files:** `src/core/MacroGrid.js`, `src/core/Simulation.js`
- **Changes:**
  1. **`Black Hole` & `White Dwarf` mass in `MacroGrid.aggregateFromWorld()`:**
     - Add an explicit mass override: `blackhole` contributes `20000` (stronger than `neutronstar`'s `8000` and vastly stronger than `sand`'s `160`).
     - Record a list of compact massive attractors (`this.attractors = []`: `{ x, y, mass }` for `blackhole`, `neutronstar`, `whitedwarf`, capped e.g. at 32 entries) during `aggregateFromWorld()`.
  2. **Fix intra-chunk zero gravity (`o === c`):**
     - In `Simulation.step()`, when `selfGravity` is on and a mobile particle is inside the same `16×16` chunk as an attractor in `this.macro.attractors` (or within 20 px of one), add a direct softened inverse-square pull toward `(attractor.x, attractor.y)` so dust inside the same chunk orbits/accretes cleanly with no square chunk-boundary seam!
  3. **Stop `selfGravity` from shredding `solid`s:**
     - Change `cls !== 'tool' && cls !== 'energy'` in `Simulation.js` to `cls !== 'tool' && cls !== 'energy' && cls !== 'solid'` so `Stone`, `Wall`, `Brick`, `White Dwarf`, and `Neutron Star` remain anchored instead of sliding apart pixel-by-pixel. (Powders, liquids, gases, and critters still accrete!)
- **Tests (`tests/simulation.test.js`):**
  - Single `Black Hole` pixel has greater `macro.mass` than 10 pixels of `Sand`.
  - A `Sand` grain placed 4 pixels away from a `Neutron Star` (inside the **same** `16×16` chunk) accelerates toward the `Neutron Star`.
  - A `Neutron Star` or `Stone` block in `Space` mode does not drift apart under `selfGravity`.
- **Exit check:** `npm test` passes cleanly.

---

## Phase 7 — Sub-Cell Fractional Velocity & Expanded Temperature Range
**Goal:** Replace 8-direction integer `Math.sign(vx/vy)` stepping with true continuous angles/speeds so orbits actually work, and raise the `2000°C` temperature ceiling.
- **Files:** `src/core/World.js`, `src/core/Simulation.js`, `src/core/constants.js` (or exported `MAX_TEMP = 10000`)
- **Changes:**
  1. Add `rx = new Float32Array(this.size)` and `ry = new Float32Array(this.size)` sub-cell fractional position accumulators in `World` (reset in `clear()`, swapped in `swap()`, zeroed on `setCell()` / erase).
  2. Upgrade `Simulation.js` ballistic stepping:
     - Accumulate `w.rx[i] += w.vx[i] * 0.35` and `w.ry[i] += w.vy[i] * 0.35` (or store fractional `vx/vy` as `Float32Array` clamped to `[-6, 6]`), move up to `Math.min(3, ...)` Bresenham/DDA sub-steps toward `(x + stepsX, y + stepsY)` stopping cleanly at the first occupied cell so fast particles never tunnel through walls!
     - Keep `Math.sign` fallback behavior compatible with existing `explosive` shockwave and `impactHeating` tests.
  3. Define `MAX_TEMP = 10000` (and `MIN_TEMP = -270`) in `src/materials/registry.js` and replace hardcoded `2000` clamps across `Simulation.js`, `tools.js`, and `reactions.js` (`Plasma`, `Neutron Star`, `Antimatter`, `Laser`). Keep `Renderer.js` blackbody curve smoothly scaling from `350°C` (dark red) → `1200°C` (bright orange) → `3500°C+` (blue-white hot).
- **Tests (`tests/simulation.test.js`):**
  - A particle given `(vx = 3, vy = 1)` moves in a shallow angle (`Δx > Δy`), not forced onto a `45°` diagonal.
  - A particle given `vx = 4` stops cleanly against a 1-cell `Wall` without tunneling through it.
  - `Antimatter` annihilation can exceed `2000°C`.
- **Exit check:** `npm test` passes cleanly.

---

## Phase 8 — Matter Conservation, Pulsar Jets, Lightning, Rafts & Superconductors
**Goal:** Fix all reaction, astrophysics, and structural conservation bugs in `reactions.js`.
- **Files:** `src/behaviours/reactions.js`, `src/behaviours/movement.js`
- **Changes:**
  1. **`Crystal` water consumption:** Only grow a new `Crystal` cell by **converting an adjacent `Water` cell** (never convert `EMPTY_ID` into free `Crystal`).
  2. **`Radioactive` fuel depletion:** Use `world.life[i]` (initialized to e.g. `250` on first tick if `0`) to track fuel remaining; decrement on neutron emission/fission and turn spent fuel into `Stone` or `Ash` when `life` hits `0`.
  3. **`Water` electrolysis stoichiometry:** When electrolyzing, look for a second adjacent `Water` cell (or empty cell above) so electrolysis produces a paired `Hydrogen` + `Oxygen` bubble when space permits.
  4. **`Neutron Star` pulsar jets & symmetric Kilonova:**
     - Allow pulsar jets to heat/vaporize thin dust (`world.heat[jj] += 600`; if `powder`/`gas`/`liquid`, convert to `Plasma`) instead of breaking immediately on non-empty cells; only stop on `Wall`, `Black Hole`, or another `Neutron Star`.
     - On `Kilonova` collision, convert both stars to `Black Hole` core + spawn a symmetric ring of `Radioactive`/`Plasma` in surrounding radius `2..4` + stronger shockwave.
  5. **`Cloud` lightning range:** Change `Math.min(20, rodY - y)` to `rodY - y` (up to `45`) so lightning bolts actually reach the detected metal rod.
  6. **`Wood` raft cohesive buoyancy:** Reuse a pre-allocated BFS queue/stamp buffer (no `new Set()` per pixel!) and lift the whole `Wood` cluster up 1 cell together when resting on `Water` instead of peeling single pixels off the bottom.
  7. **Self-starting superconductors:** Allow `Copper`/`Metal` with `heat < -150°C` to levitate above `Magnet`s (up to `dy <= 5`) even when `state[i] === 0`, and lift connected cold bar cells together gently so wires stay intact.
- **Tests (`tests/simulation.test.js`):**
  - `Crystal` adjacent to 1 `Water` cell grows to exactly 2 `Crystal` cells and 0 `Water` (no infinite spawning into air).
  - `Cloud` 30 cells above a `Metal` rod strikes all the way down to the rod.
  - `Wood` 3-cell horizontal raft on `Water` stays intact while floating up.
  - Cold `Copper` (`-170°C`, `state = 0`) levitates above a `Magnet`.
- **Exit check:** `npm test` passes cleanly.

---

## Phase 9 — Visible `Laser` Beams & True Gravitational Lensing
**Goal:** Make optics beams and relativistic lensing visibly real instead of invisible rays and square checkerboard tints.
- **Files:** `src/core/World.js`, `src/behaviours/tools.js`, `src/rendering/Renderer.js`
- **Changes:**
  1. Add `this.laserBeams = []` on `World` (cleared at start of Step 3 in `Simulation.step()` and on `clear()`).
  2. In `tools.js` (`laser`):
     - Use floating-point ray position `(cx, cy)` and direction `(dx, dy)` (normalized).
     - When `selfGravity` is enabled, accelerate `(dx, dy)` smoothly toward `MacroGrid` `(gx, gy)` and nearby `attractors` each step (true smooth curved ray deflection!).
     - Push every ray segment `{ x0, y0, x1, y1 }` (one segment per straight leg or small step near massive bodies) into `world.laserBeams`.
  3. In `Renderer.js`:
     - Draw `w.laserBeams` on the canvas (bright magenta-white 1px line with soft translucent glow stroke) after `putImageData()`.
     - Replace the square chunk checkerboard tint with radial pixel-displacement lensing around each `blackhole` / `neutronstar` in `macro.attractors` (read source pixel shifted slightly radially outward within radius `14`, creating a real Einstein-ring warp around compact objects).
- **Tests (`tests/renderer.test.js` & `tests/simulation.test.js`):**
  - Verify `world.laserBeams.length >= 2` when a `Laser` reflects off a diagonal `Mirror`.
  - Verify a `Laser` ray passing a `Black Hole` actually changes its floating-point direction vector (curves past the attractor).
- **Exit check:** `npm test` passes cleanly.

---

## Phase 10 — Full Web Worker Synchronization
**Goal:** Make `Worker: on` behave identically to main-thread mode instead of freezing `Pressure`, `Fields`, `CPU`, `CritterAgent`s, and `Laser` beams.
- **Files:** `src/core/sim.worker.js`, `src/ui/PlaygroundApp.js`
- **Changes:**
  1. Pass `machines`, `critters`, `rx`, `ry` into `sim.worker.js` on `step`, and return updated `machines`, `critters`, `rx`, `ry`, `laserBeams`, and `macro` (`pressure`, `airVx`, `airVy`, `mass`, `charge`, `gx`, `gy`, `ex`, `ey`, `attractors`) in the `frame` message (transferring `Float32Array` buffers cleanly).
  2. In `PlaygroundApp.js`'s `simWorker.onmessage`, apply the returned `machines`, `critters`, `laserBeams`, and copy `macro` arrays into `sim.macro` when `d.epoch === worldEpoch && !painting`.
  3. Guard `workerPending` reset and `worldEpoch++` on `Undo`, `Redo`, `Load preset`, and `Load world`.
- **Tests (`tests/simulation.test.js`):**
  - Verify `MacroGrid` typed-array snapshot/copy preserves `pressure`, `mass`, `charge`, and `attractors`.
- **Exit check:** `npm test` passes cleanly and `View: Pressure` / `View: Fields` / `Laser` beams render identically with `Worker: on`.

---

## Phase 11 — Complete Split-Screen Multiverse (`#worldB`)
**Goal:** Turn Split-Screen from a rough clone into a clean side-by-side experiment comparator.
- **Files:** `index.html`, `src/ui/PlaygroundApp.js`, `styles/playground.css`
- **Changes:**
  1. When turning `Split: on`, deep-copy `grid`, `life`, `state`, `heat`, `vx`, `vy`, `rx`, `ry`, `machines`, `critters`, and `ambientTemp` into `worldB`, and call `simB.macro.resetFields()`.
  2. Add a compact `#modeSelectB` dropdown (hidden unless Split is active) so the user can pick any mode (`Earth`, `Space`, `EM / Plasma`, `Pressure Lab`) for the right pane.
  3. Add small non-interactive corner mode badges (`Pane A: Earth`, `Pane B: Space`).
  4. When painting/clearing/loading a preset while `Split: on`, offer a one-click `Sync A → B` button (or sync on preset load) so both panes restart cleanly from the same initial state.
- **Exit check:** `npm test` passes cleanly; Split-Screen visually compares any two modes on any preset including `opticsfission` and `evolution`.

---

## Phase 12 — Hybrid Entity UI, `CPU Block` Modal & Critter Inspector
**Goal:** Remove the last UX rough edges (`window.prompt()`, disconnected palette brush, hidden genomes, crowded toolbar).
- **Files:** `index.html`, `src/ui/PlaygroundApp.js`, `styles/playground.css`
- **Changes:**
  1. **Replace `window.prompt()` with `#cpuModal`:** Styled dialog to edit a `CPU Block`'s condition rule, rotation direction (`Right/Down/Left/Up`), and delete button, with inline validation using `evaluateCpuRule()`.
  2. **Unified Brush Spawn Toggle (`Cell` vs `Entity`):** Add a small toggle shown when `Ant`, `Fish`, `Firefly`, `Worm`, `Piston`, `Door`, or `Conveyor` is selected so users can paint legacy 1-pixel cells *or* spawn continuous `CritterAgent`s / multi-cell `MachineManager` entities directly from the brush.
  3. **Live `CritterAgent` Genome Inspector:** When `Inspect: on`, if the cursor is within `4` pixels of a live `CritterAgent`, append its traits to `#inspectInfo` (`species · E:120 · age:40 · spd:1.25 · heat≤110° · glow:3 · genome:0x1A2F`).
  4. **Toolbar & View Cues:** Add responsive wrapping rules in `styles/playground.css` for smaller screens, and draw subtle pressure-direction arrows or a mini legend chip when `View: Pressure` or `View: Temperature` is active.
- **Exit check:** `npm test` passes cleanly; no `window.prompt()` calls remain anywhere in `src/`.
