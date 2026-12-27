# Simple Sandbox — Brutally Honest Engineering Audit

> **Scope:** Full code-level investigation of why **Cosmic / Space / Quantum** simulations feel broken, plus defects across **Fluids & Pressure**, **Circuits & Machines**, **Biosphere & Critters**, **Presets**, **Persistence / Web Worker / Timeline**, and **Rendering / Performance**.
> Every issue below cites exact source lines verified in the current repository.

---

## Executive Summary

Simple Sandbox started as a clean, zero-dependency `330×200` falling-sand grid. Over `v1`–`v5.2`, it accumulated **100 materials**, **47 presets**, **5 physics modes**, and **3 parallel entity systems** (`grid` cells, `MachineManager`, `CritterManager`, plus `ParticleOverlay`)—all shoehorned onto a single integer pixel lattice with a 1,897-line `reactions.js` and an 846-line `tools.js`.

The result is **high feature count, shallow & broken physics**:
- **At the cosmic level**, orbits can't stabilize, solid stars/remnants can't move, `Dark Matter` blocks matter like a wall, `Proton`/`Electron` have **zero charge** in the EM solver, `Hubble` expansion isn't Hubble's Law, `Black Hole` runs two conflicting gravity engines at once, and multiple flagship presets fail on tick 1.
- **At the sandbox level**, `Heater`/`Cooler` ignore power (breaking thermostats), lasers flicker off 2 out of every 3 ticks, `Spider` and `Tardigrade` have no cell-mode behavior, 1px `Wall`s leak pressure waves, and **Web Worker / Timeline / JSON Save** silently drop active physics state (`particles`, `dmMass`, `ripples`, `vx/vy`).

---

## 1. Cosmic, Space & Quantum Failures (Why It Sucks Most)

### 1.1 Solid stars & remnants are frozen in place
- **Where:** `src/core/Simulation.js:244`
- **Bug:** Self-gravity explicitly skips solids:
  ```js
  if (w.physics?.selfGravity && cls && cls !== 'tool' && (cls !== 'energy' || m === dmId) && cls !== 'solid')
  ```
- **Why it sucks:** `White Dwarf`, `Neutron Star`, `Strange Matter`, `Iron`, `Stone`, `Glass`, `Wood`, and `Mirror` are all `class: 'solid'` (`src/materials/definitions.js`). They **cannot orbit, fall, accelerate, or be pulled by gravity**. Binary star systems, asteroid orbits, and solar sails literally can't move unless they're turned into dust first.

### 1.2 Broken, non-conservative `MacroGrid` self-gravity
- **Where:** `src/core/MacroGrid.js:138-140`, `158-193`, `src/core/Simulation.js:244-273`
- **Bugs:**
  1. **Zero intra-chunk gravity:** `if (o === c) continue;` (`MacroGrid.js:173`) means matter inside the same `16×16` chunk feels **no pull** from its neighbors. A 12px nebula collapses weirdly along chunk boundaries instead of radially.
  2. **Artificial swirl baked into gravity:** `stepSelfGravity()` adds a hardcoded tangential curl:
     ```js
     ax += (dx * invD - dy * invD * 0.14) * f;
     ay += (dy * invD + dx * invD * 0.14) * f;
     ```
     Gravity is **non-conservative**—it constantly pumps fake angular momentum into the world, making real elliptical/Keplerian orbits impossible.
  3. **20px attractor cutoff:** Direct inverse-square forces from `attractors` cut off sharply at `d2 <= 400` (**20px**, `Simulation.js:254`). Beyond 20px, pull snaps to coarse `16×16` square chunk averages.
  4. **32-pixel attractor cap:** `this.attractors.length < 32` (`MacroGrid.js:138`) counts *every individual cell* of `blackhole`/`whitehole`/`neutronstar`/`whitedwarf`. A single `3×3` painted `Black Hole` eats **9 of the 32 slots**; 4 small black holes silently erase gravity from everything else.

### 1.3 Two conflicting gravity engines run on the same pixels
- **Where:** `src/behaviours/tools.js:405-485` vs `src/core/Simulation.js:244-263`
- **Bug:**
  - `blackhole` tool cells **probabilistically teleport-swap** neighbors 1px closer (`rng() < 0.35`, radius `14px`), completely bypassing `vx/vy`, inertia, and orbital velocity.
  - `whitehole` tool cells **teleport-swap** neighbors outward (radius `12px`) *while also* injecting `-15000` mass into `MacroGrid`.
  - Meanwhile, `predictOrbit()` (`src/behaviours/tools.js:765-799`) simulates **only** `MacroGrid` + `attractors`—no teleport pulls, no `rx/ry`, and `0.12` Earth gravity instead of `Simulation.js`'s `0.25`. **The Slingshot orbit preview lies to the user.**

### 1.4 `Dark Matter` is a literal solid wall
- **Where:** `src/behaviours/reactions.js:218`, `src/core/Simulation.js:299`
- **Bug:** `Dark Matter` skips reactions, yet moves using the normal grid occupancy check (`world.grid[idx] === EMPTY_ID`). It cannot pass through ordinary matter *or* other `Dark Matter` particles.
- **Impact:** Real Dark Matter is collisionless. Here, a Dark Matter halo **physically blocks stars, gas, and asteroids** like invisible confetti walls—and because `dmMass` counts `1600`/pixel, just **6 pixels** of Dark Matter trips the fake gravitational time-dilation slowdown (`mass > 8000`).

### 1.5 `Proton`, `Electron` & `Monopole` have ZERO charge in the EM solver
- **Where:** `src/core/MacroGrid.js:144-149`, `199-231`
- **Bug:** Look at `aggregateFromWorld()`:
  ```js
  if (m === elecId || m === plasmaId || m === genId || m === batId || m === magId || m === nsId) {
    this.charge[c] += m === nsId ? 25 : m === magId ? 1.5 : 1;
  }
  ```
  - **`proton`, `electron`, and `monopole` are NOT even included in `MacroGrid.charge`!** They neither attract nor repel each other.
  - `charge` is always `>= 0` (no negative charge exists anywhere in `MacroGrid`).
  - `stepEM()` hardcodes a fake Lorentz curl (`-dy * 0.25`) onto the electric vector field as if every charge were also a permanent vertical magnet.

### 1.6 Fake `Hubble` expansion (not Hubble's Law)
- **Where:** `src/core/Simulation.js:264-272`
- **Bug:**
  ```js
  const hPush = w.physics.hubbleRate * 0.015;
  w.vx[i] = ... + (dx / dist) * hPush;
  ```
  - Constant radial push regardless of distance (`v ≠ H₀ · d`).
  - Pushes from the canvas center instead of expanding metric space symmetrically between all objects.
  - Immediately saturates at the `±4 px/tick` speed cap.
  - Completely disabled inside any chunk with `mass >= 12000` (so a single `Black Hole` freezes expansion inside its `16×16` square).

### 1.7 `BEC` transmutes `Hydrogen` into `Helium`
- **Where:** `src/behaviours/reactions.js:659-663`, `823-826`
- **Bug:** `Hydrogen` condenses into `BEC Superfluid` at `≤ -265°C`, and when `BEC` warms above `-240°C`, it **always** turns back into `Helium`. Cooling and warming Hydrogen creates Helium out of nowhere.

### 1.8 `ParticleOverlay` (`Photon` & `Neutrino`) is mostly decorative
- **Where:** `src/core/ParticleOverlay.js:8-156`, `src/behaviours/reactions.js:970`
- **Bugs:**
  - Hard cap of **`600` particles** with FIFO eviction (`shift()`): one star wipes out photons from the rest of the galaxy.
  - **`Neutrino`s do literally nothing** (`ParticleOverlay.js:46-55`)—fly straight, hit nothing, cool nothing, vanish at border.
  - **Mirror reflection is broken for angled photons** (`ParticleOverlay.js:106-109`): defaults to `p.vx = -p.vx; p.vy = -p.vy`, acting like a retroreflector.
  - **Photon energy doesn't exist:** a `180°C` candle/fire photon (`reactions.js:970`) can trigger **pair production** (`γ → p⁺ + e⁻`) near `Iron` (`ParticleOverlay.js:132-147`)—equivalent to ~1 GeV gamma rays coming out of a campfire!

### 1.9 Broken cosmic & gravitational effects
- **Gravitational time dilation** (`Simulation.js:221-224`) checks `macro.mass[c] > 8000` (not radius from an event horizon) and randomly drops `65%` of updates (`rng() > 0.35`), causing ugly jitter instead of smooth slowdown.
- **Gravitational lensing** (`Renderer.js:509-534`) is a fake 2D screen-space radial pinch around any `mass >= 6000` cell (`R = 12`) that allocates a **264 KB `Uint8ClampedArray` copy every frame**.
- **`paintGalaxy()`** (`tools.js:807-845`) computes orbital speed from a made-up `gm = rMax * 1.15` unrelated to actual `Black Hole` mass, so spiral arms immediately deform or fly apart.
- **No conservation laws anywhere:** mass, energy, momentum, angular momentum, charge, and baryon/lepton counts are violated on almost every reaction (`plasma` vanishes on timeout, `blackhole` destroys matter without growing mass or Hawking radiation, `neutronstar` emits infinite plasma/neutrinos, `whitedwarf` creates heat endlessly, `cooler`/`heater` pump `±4.5°C/tick` with no energy budget).

### 1.10 Flagship space presets are broken on load
| Preset | Source | What actually happens |
| :--- | :--- | :--- |
| **`cosmos_hubble_race`** | `presets/space.js:433-441` | Spawns two isolated galaxies side by side—the "Dark Matter Halo" galaxy is **invisible** in `Material` view except for 1 `Black Hole` pixel. |
| **`kilonova`** | `presets/space.js:119-131` | Binary neutron stars spawn **already touching** at `(163,100)` & `(164,100)` with `life=0`—detonates on **tick 1**, zero inspiral. |
| **`dyson_swarm`** | `presets/space.js:488-514` | Star radiates only `2..8px` (`reactions.js:840-852`); Dyson generators sit **`15px` away** and never receive star heat after cooling. |
| **`type_ia_binary`** | `presets/space.js:463-485` | Red Giant & White Dwarf sit **`87px` apart** with immobile solid White Dwarf; puffs can't bridge the gap cleanly. |
| **`planet_core`** | `presets/space.js:569-592` | "Tidal-Heated Moon" spawns **`8–12px` from Black Hole with `vx=vy=0`**—gets sucked in and eaten immediately. |
| **`terraformer`** | `presets/space.js:343-348` | Space mode sets `ambientTemp = -200°C`; `Water` reservoir spawns at `-200°C` and **freezes to Snow** before you click Switch. |
| **`biodome`** | `presets/space.js:244-295` | Wires a CPU rule (`temp < 20`) to a `Heater`, but **`Heater` completely ignores power** (`tools.js:194-208`). |
| **`accretion` / `pulsar` / `tidal`** | `presets/space.js:68, 111, 170` | Uses `Math.round(-Math.sin(angle) * 2)`, crushing smooth circular orbits into **8 blocky compass directions**. |

---

## 2. Non-Cosmic Failures Across Every Other Layer

### 2.1 Fluids, Pressure & Solids
- **Pressure waves walk straight through sealed walls** (`src/core/MacroGrid.js:75-105`, `141-143`): A 1px `Wall` contributes only `1/256` (`0.004`) to `solidRatio` in a `16×16` chunk, so 1px–2px `Wall`/`Glass` containers barely damp air pressure or shockwaves.
- **Linear drag kills slow projectiles** (`src/core/Simulation.js:312-315`): Outside vacuum, velocity drops by a flat **`1.0` per tick** (`vx - sign(vx)`), so gentle throws (`|v| ≤ 1`) stop instantly on tick 1.
- **Solid islands jitter & cap at 16 cells** (`src/behaviours/reactions.js:543-618`): Only works when `gravity === 1`, stops at `len <= 16`, allocates `Array.from(...).sort()` during the hot loop, and breaks under `Zero-G` or `Inverted` gravity.
- **Liquid U-tube equalization teleports water** (`src/behaviours/movement.js:146-160`): Swaps columns up to 12px horizontally with zero flow momentum.
- **Inconsistent temperature clamps:** `Heater`/`Cooler` clamp at `-200°C` (`tools.js:203`), `Simulation.js` clamps non-vacuum at `-270°C`, `reactions.js` uses hardcoded caps (`1200`, `1400`, `1500`, `2500`, `2800`, `3000`, `3200`, `4200`, `5000`, `6000`).
- **Sloppy duplicate key:** `snow` is duplicated in `getReactionIds()` (`reactions.js:11` & `16`).

### 2.2 Circuits, Logic & Machines
- **`Heater` & `Cooler` ignore power** (`src/behaviours/tools.js:194-208`): Impossible to build thermostats or CPU-regulated heaters.
- **Lasers flicker off 2 out of 3 frames** (`src/core/Simulation.js:176`, `src/behaviours/tools.js:265`): `Simulation.js` clears `w.laserBeams` every tick, while `laser` only fires when `tick % 3 === 0`.
- **Single portal wakes the entire grid** (`src/core/Simulation.js:183`): `if (!w.activeChunks[c] && portals.length === 0) continue;` forces step 3 to scan all `66,000` cells every tick whenever a single portal exists.
- **`NOT` & `AND` gates are unrotatable** (`src/behaviours/tools.js:540-571`): Hardcoded inputs (`left/up/down` or `up/down`) and output (`right`).
- **Power flicker:** `Generator`/`Battery` re-propagate every 6 ticks (`tick % 6 === 0`), while `Lamp`/`Door` decay every tick.
- **Split-brain tools vs `MachineManager`:** Painting `Piston`/`Door`/`Conveyor` creates dumb cell tools; only presets spawn multi-cell `MachineManager` entities.

### 2.3 Biosphere & Critters
- **Two incompatible critter systems:** Painted cells run `src/behaviours/critters.js`; continuous agents run `src/entities/CritterAgent.js`.
- **Painted `Spider` and `Tardigrade` have NO dedicated behavior** in `src/behaviours/critters.js`—they fall through to the generic custom fallback (no webs, no cryptobiosis in vacuum!).
- **`CritterAgent` doesn't steer toward food** (`CritterAgent.js:211-244`): Pure random walk with instant 3×3 eating.
- **`O(N²)` predator scan** in `CritterAgent.js:146-156` across `allAgents`.
- **Water evaporates out of closed terrariums:** `Plant` consumes `Water` cells outright (`reactions.js:1417`) rather than recycling moisture cleanly through transpiration.

### 2.4 Data Loss: Web Worker, Timeline, Undo, Copy/Paste & Save/Share
| Subsystem | Source | What gets silently dropped / broken |
| :--- | :--- | :--- |
| **Web Worker** | `src/core/sim.worker.js` | Drops `particles`, `dmMass`, `ripples`; copies full `66,000`-cell arrays both ways **every tick**; calls `world.wakeAll()` (destroys chunk sleeping). |
| **`MacroGrid` snapshots** | `src/core/MacroGrid.js:233-267` | Omits `dmMass` and `ripples`! Breaks Worker + Split-Screen sync. |
| **`TimelineBuffer`** | `src/core/TimelineBuffer.js:18-58` | Drops `particles`, `macro`, `ambientTemp`, `physics`, `labels`, `notes`, `rx`, `ry`. Rewinding cosmic scenes shows stale photons/ripples. Holds ~120 MB of raw typed arrays. |
| **Undo / Redo** | `src/core/World.js:417-458` | Drops `rx`, `ry`, `particles`, `macro`. |
| **JSON Save / Load** | `src/persistence/worldStorage.js:6-24` | Drops **`vx`, `vy`**, `particles`, `macro`! **Every orbiting galaxy freezes dead on reload.** |
| **Copy / Paste** | `src/core/World.js:368-415` | Drops `vx`, `vy`, `machines`, `critters`. |

### 2.5 Rendering & Performance
- **66,000-pixel monolithic `if/else` loop every frame** (`src/rendering/Renderer.js:97-415`) with ~50 branches and per-pixel `reg.get(m)` lookups—even on idle frames.
- **264 KB array clone per frame** for gravitational lensing (`Renderer.js:510`).
- **Full-grid `indexOf(portalId)` scan every tick** (`Simulation.js:167-172`).
- **Flat pixel visuals:** Everything is hard 1px dots on `#0b0e12`; no HDR bloom, no starfield background, no orbit/particle motion trails, no accretion disk glow gradients. That makes a "spiral galaxy" look like noisy confetti.

---

## 3. Why a Falling-Sand Grid *Fundamentally* Fails at Cosmic Scale

Even if every bug above is fixed, a `330×200` 1-cell-per-pixel cellular automaton has hard structural limits:

1. **Pauli exclusion for everything:** Only one material can occupy `(x, y)`. Nebulae can't smoothly compress, stars can't have core-to-envelope density gradients, and Dark Matter can't overlap stars.
2. **Discrete integer lattice breaks orbits:** Snapping positions to integers and clamping velocity to `±4 px/tick` bleeds/adds energy constantly—circular orbits decay into squares or eject.
3. **Scale collapse:** Quarks (`10⁻¹⁸ m`), ants (`10⁻² m`), planets (`10⁷ m`), stars (`10⁹ m`), galaxies (`10²¹ m`), and Hubble expansion (`10²⁶ m`) share the same `330×200` grid and `dt = 1 tick`.
4. **Breadth over depth:** Shipping 100 materials and 47 presets on top of ad-hoc `if (m === ID.foo)` branches magnified every shortcut into visible breakage.

---

## 4. Prioritized Fix Plan

### P0 — Fast High-Impact Bug Fixes (Smallest Diffs)
1. **Include `proton` (+1), `electron` (-1), and `monopole` in `MacroGrid.charge`** and support signed charge attraction/repulsion in `stepEM()`.
2. **Remove the hardcoded curl (`0.14`) from `stepSelfGravity()`** so gravity is actually radial and conservative; skip `teleport-swap` on `blackhole`/`whitehole` when `selfGravity` is enabled (or switch `blackhole` to pure `vx/vy` acceleration).
3. **Unify `predictOrbit()`** with the exact force & gravity constants used by `Simulation.js`.
4. **Fix `BEC` transmutation:** store origin gas or condense only `Helium → BEC` (keep `Hydrogen` cryogenic gas/ice distinct).
5. **Fix `laser` flickering:** store last-frame beams or run laser tracing every tick.
6. **Persist `vx`, `vy`, `dmMass`, `ripples`, and `particles`** across `worldStorage.js`, `MacroGrid.exportSnapshot()`, `sim.worker.js`, and `TimelineBuffer`.
7. **Fix `Heater`/`Cooler`** to respect `-270°C` and support optional power-gating (fixing `biodome`).
8. **Fix broken presets:** `terraformer` (pre-warm water to `20°C`), `kilonova` (separate + give tangential velocity), `planet_core` (give orbital `vy`), `dyson_swarm` (move collectors inside radiation zone or raise star radiation radius), `cosmos_hubble_race` (render halo outline or pair baryonic gas with DM).

### P1 — Real Improvements Inside the Current Architecture
1. **Allow `Dark Matter` to live in its own continuous density layer / overlay** (collisionless, passes through everything, never blocks stars!).
2. **Implement true `Hubble` law (`v += H₀ · (pos - center)` scaled by distance)** and drop the `mass >= 12000` freeze.
3. **Fix `MacroGrid` pressure barriers:** compute per-edge face permeability instead of `1/256` chunk averages so 1px sealed walls actually hold pressure.
4. **Consolidate `Spider` & `Tardigrade`** into `critters.js` (or spawn `CritterAgent` when painted from the palette).
5. **Replace linear drag (`±1`) with multiplicative damping** (`vx *= 0.96`).
6. **Re-split `reactions.js` (`1,897` lines)** into domain modules (`stellar.js`, `quantum.js`, `chemistry.js`, `botany.js`).
7. **Visual upgrade:** add a reusable offscreen starfield + subtle canvas bloom/motion-trail buffer so galaxies, accretion disks, and particles actually *look* cosmic.

### P2 — Structural Upgrade (If You Want a *Genuinely Great* Cosmic Sandbox)
Stop forcing astrophysics onto pixels. Build a **dedicated continuous N-body layer** (`Bodies[]` with float `x, y, vx, vy, mass, radius, charge, temp, composition` + symplectic **Velocity Verlet** / Leapfrog integrator + Barnes-Hut quadtree) that:
- Renders crisp smooth disks, glowing atmospheres, gravitational lensing shaders (WebGL), and Keplerian orbit trails.
- Treats **Stars, Planets, Black Holes, White Dwarfs, Neutron Stars, and Galaxies** as real continuous bodies that **orbit, merge, tidally disrupt, and conserve energy/momentum/angular momentum**.
- Lets `Earth` mode remain a killer, rock-solid cellular falling-sand sandbox—while `Space` / `Cosmos` actually behaves like a real physics simulator (similar to *Universe Sandbox* meets *Powder Toy*).
