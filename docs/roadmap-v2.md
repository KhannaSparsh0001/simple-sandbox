# Simple Sandbox — Multi-Phase Enhancement Plan (v2)

A 4-phase implementation roadmap covering the 10 next-generation upgrades for **Simple Sandbox**.

---

## Phase A — Quick UX & Visual Wins
**Goal:** Immediate usability, discoverability, and visual polish with minimal risk to the simulation core.

### A.1 Spray / Scatter Brush Mode
- **Files:** `index.html`, `src/core/World.js`, `src/ui/PlaygroundApp.js`
- Add `<option value="spray">Spray</option>` to `#shape`.
- Add `World.paintSpray(x, y, materialId, radius, density = 0.15)` using `_applyCellBrush()` so `Seed`, `Snow`, `Ash`, `Firefly`, and `Fire` can be sprinkled naturally.

### A.2 Night Mode / Ambient Darkness Toggle
- **Files:** `index.html`, `src/rendering/Renderer.js`, `src/ui/PlaygroundApp.js`
- Add a `Night: off/on` toggle in the toolbar (`renderer.nightMode`).
- When enabled in `material` view, scale base terrain/fluid RGB by `0.45` before running the additive glow pass around `Fire`, `Lava`, `Plasma`, `Electricity`, `Lamp`, and `Firefly`.

### A.3 In-App Reaction & Circuit Guide (`?` Modal)
- **Files:** `index.html`, `styles/playground.css`, `src/ui/PlaygroundApp.js`
- Add a `?` button opening a searchable `<dialog id="guideModal">` listing:
  - Key reactions (`Sand > 480°C → Glass`, `Oxygen + Fire → Boost`, `Radioactive + Plant → Mutation`, `Plastic > 165°C → Oil`, `Lava + Water → Stone`).
  - Circuit & device rules (`Switch` click, `NOT Gate`, `Sensor > 60°C`, `R` / `↻ Dir` rotation).
  - Keyboard/mouse shortcuts.

**Exit check:** Unit tests for `paintSpray()` and `Renderer` night-mode dimming pass in `npm test`.

---

## Phase B — Logic, Persistent Stamps & Smarter Critters
**Goal:** Deeper contraptions, reusable builds, and reactive critter AI.

### B.1 `AND` Gate & `Delay` Block
- **Files:** `src/materials/definitions.js`, `src/behaviours/tools.js`, `src/rendering/Renderer.js`
- Add `and_gate` (`AND Gate`): outputs `propagatePower()` to `x + 1` only when **both** top `(x, y - 1)` and bottom `(x, y + 1)` inputs are powered.
- Add `delay` (`Delay`): buffers an incoming pulse in `World.life[i]` (e.g. `10` ticks) and emits `propagatePower()` when the countdown hits `0`.

### B.2 Persistent Contraption Stamps (`localStorage`)
- **Files:** `src/persistence/worldStorage.js`, `index.html`, `src/ui/PlaygroundApp.js`
- Store named `copyRegion()` snapshots in `localStorage` (`simple-sandbox-stamps-v1`), with a **Save stamp** button (when a `Select` box is active) and a **Stamps** dropdown to load any saved stamp into the `Paste` tool.

### B.3 Critter Lookahead AI
- **Files:** `src/behaviours/critters.js`
- **`Fish`:** Scan up to 3 cells ahead for `Algae` and steer toward it.
- **`Ant` & `Worm`:** Check 2 cells ahead for `Fire`, `Lava`, or `Acid` and turn around (`state ^= 1`) before walking into hazards.

**Exit check:** Unit tests for `and_gate`, `delay`, stamp serialization, and critter hazard avoidance.

---

## Phase C — Physics Overhaul (Blast Knockback & Fluid Pressure)
**Goal:** Make explosions and fluid dynamics feel physically dynamic.

### C.1 Radial Blast Shockwaves & Debris Knockback
- **Files:** `src/core/World.js`, `src/core/Simulation.js`, `src/behaviours/reactions.js`
- Add lightweight `vx = new Int8Array(size)` and `vy = new Int8Array(size)` arrays to `World` (reset on `clear`, swapped in `swap()`).
- When `Explosive`, `Gunpowder`, or `Hydrogen` detonates, impart outward radial `(vx, vy)` to non-tool cells in an outer ring (`r = 3..10`), and step ballistic cells in `Simulation.step()` before gravity.

### C.2 Fluid Pressure & U-Tube Equalization
- **Files:** `src/behaviours/movement.js`
- When a liquid cell cannot move down or sideways and has liquid above it (`y - 1`), check nearby columns within `±6` cells; if an adjacent liquid column has a lower surface (`EMPTY_ID` at `y - 1`), transfer/push liquid sideways/upward so U-shaped pipes equalize.

**Exit check:** Unit tests verifying `Explosive` flings adjacent `Sand` outward and U-tube `Water` equalizes across connected basins.

---

## Phase D — Scale & Media (Web Worker + Timelapse Video)
**Goal:** Support larger worlds at 60 FPS and shareable video clips.

### D.1 Web Worker Simulation Offloading (`640×400` Option)
- **Files:** `src/core/sim.worker.js`, `src/ui/PlaygroundApp.js`
- Move `Simulation.step()` into `sim.worker.js` communicating via `Transferable` `ArrayBuffer` / `SharedArrayBuffer` snapshots so UI pan/zoom/input stays locked at 60 FPS even on `640×400` grids.

### D.2 Timelapse Video Export (`.webm`)
- **Files:** `index.html`, `src/ui/PlaygroundApp.js`
- Add a `Record` / `Stop` toggle using the browser's native `canvas.captureStream(30)` + `MediaRecorder` (`video/webm`) to download short timelapse clips with zero external libraries.

**Exit check:** Browser smoke test for `Record` → `.webm` download and `640×400` worker tick benchmark.
