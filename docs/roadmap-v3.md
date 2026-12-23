# Simple Sandbox — Multi-Mode Physics & Hybrid Engine Roadmap (v3)

A 10-phase technical implementation plan for realizing the **Broader Image** ([docs/enhancements.md](enhancements.md)), evolving **Simple Sandbox** into a 3-layer hybrid, multi-mode physics engine.

---

## Phase 1 — Unified Physics Config & Mode Architecture
**Goal:** Decouple simulation laws from hardcoded Earth constants so modes and custom physics rules can be switched cleanly.
- **Files:** `src/core/World.js`, `src/core/Simulation.js`, `src/persistence/worldStorage.js`, `index.html`, `src/ui/PlaygroundApp.js`
- **Changes:**
  - Add `World.physics` config: `{ mode: 'earth' | 'space' | 'em' | 'pressure', gravityMode, gravityStrength, vacuum, selfGravity, pressureEnabled, emEnabled, thermalScale, impactHeating }`.
  - Add a **Mode** selector (`Earth`, `Space`, `EM / Plasma`, `Pressure Lab`) and a collapsible **Physics Lab** drawer to tune individual forces.
  - Persist `World.physics` in `version: 3` save JSON and `#w=` share links.
- **Exit check:** Switching modes updates `World.physics` cleanly and all existing v2 tests pass under `Earth` mode.

---

## Phase 2 — Coarse Macro-Grid (`21×13`) Infrastructure
**Goal:** Build the shared `16×16` chunk macro-grid (`273` cells) that powers gravity, pressure, and EM fields in `< 0.2 ms/tick`.
- **Files:** `src/core/MacroGrid.js`, `src/core/Simulation.js`, `src/rendering/Renderer.js`
- **Changes:**
  - Create `MacroGrid(chunksX, chunksY)` holding `Float32Array` buffers: `mass`, `charge`, `pressure`, `airVx`, `airVy`, `gx`, `gy`, `ex`, `ey`.
  - Aggregate `mass` and `charge` from `World.grid` at the start of `Simulation.step()`.
  - Add `View: Pressure` and `View: Fields` stubs to `Renderer.js`.
- **Exit check:** Unit tests verify `MacroGrid` mass/charge aggregation matches cell counts in `< 1 ms`.

---

## Phase 3 — Pressure, Airflow, Shockwaves & Phase Diagrams
**Goal:** Real air pressure waves, wind around obstacles, vacuum suction, and pressure-driven boiling.
- **Files:** `src/core/MacroGrid.js`, `src/behaviours/movement.js`, `src/behaviours/reactions.js`, `src/behaviours/tools.js`, `src/rendering/Renderer.js`
- **Changes:**
  - Run a 4-neighbor pressure-gradient solver (`airV -= ∇p`, `p -= ∇·airV`) blocked by `Wall`/`Solid` chunks.
  - `Explosive`/`Gunpowder`/`Hydrogen` spike `pressure`; `Fan` injects `(airVx, airVy)`; `Black Hole`/`Void` inject negative pressure (`-p`).
  - Add adiabatic gas heating, brittle shattering (`Glass → Sand`, `Brick → Gravel` above pressure threshold), and pressure-dependent `Water ↔ Steam` boiling (`boilTemp` drops in vacuum, rises under high pressure).
  - Render `View: Pressure` (blue low-pressure / red high-pressure).
- **Exit check:** Unit tests for shockwave wall bounce, `Water` boiling at `20°C` in vacuum, and `Glass` shattering.

---

## Phase 4 — Space Mode (Self-Gravity Accretion & Stellar Lifecycle)
**Goal:** Turn `Zero-G + Vacuum` into an accretion and astrophysics sandbox.
- **Files:** `src/core/MacroGrid.js`, `src/core/Simulation.js`, `src/behaviours/movement.js`, `src/behaviours/reactions.js`, `src/core/presets.js`
- **Changes:**
  - Compute inverse-square gravitational acceleration `(gx, gy)` across the `21×13` `MacroGrid` when `selfGravity` is enabled, plus subtle vorticity/curl for orbital spin.
  - Disable air drag/flutter and ambient `20°C` cooling in `vacuum` mode.
  - Add surface tension cohesion for `Water`/`Mercury` droplets in `Zero-G`.
  - Convert high-speed particle impacts into `heat` (accreting `Sand`/`Iron` clouds melt into `Lava` cores).
  - Ignite dense, super-heated `Hydrogen` cores into sustained fusion (star) and collapse/supernova on fuel exhaustion; add Roche-limit tidal tearing near massive bodies.
  - Add **Proto-Planet Accretion** preset.
- **Exit check:** Dispersed `Sand` + `Hydrogen` cloud in `Space` mode coalesces into a heated cluster within 200 ticks.

---

## Phase 5 — Electromagnetism, Superconductors & Electrochemistry
**Goal:** True charge, magnetic fields, superconducting levitation, electrolysis, and lightning.
- **Files:** `src/core/MacroGrid.js`, `src/behaviours/reactions.js`, `src/behaviours/tools.js`, `src/materials/definitions.js`
- **Changes:**
  - Compute coarse electric/magnetic fields `(ex, ey)` from `Magnet`, `Electricity`, and `Plasma`; apply Lorentz/electrostatic forces to charged particles.
  - Add **Superconductor** state: `Copper`/`Metal` cooled below `-150°C` sustains zero-resistance current loops and levitates above `Magnet`s.
  - Add **EM Induction**: pulsing `Copper` coils induce current across short air gaps into nearby `Copper` coils.
  - Add **Electrolysis**: `Electricity` in `Water` splits cells into rising `Hydrogen` + `Oxygen`.
  - Add **Dynamic Weather**: high-altitude `Steam` condenses into `Cloud`s that build charge and fire **Lightning** down to `Metal`/`Copper` rods.
- **Exit check:** Unit tests for `Water` electrolysis, cold `Copper` levitation, and coil-to-coil induction.

---

## Phase 5.5 — Stellar Nucleosynthesis, Neutron Stars & Pulsars
**Goal:** Complete the astrophysics lifecycle from fusion chains to mass-dependent compact remnants (`White Dwarf`, `Neutron Star`, `Black Hole`).
- **Files:** `src/materials/definitions.js`, `src/core/MacroGrid.js`, `src/behaviours/reactions.js`, `src/rendering/Renderer.js`, `src/core/presets.js`
- **Changes:**
  - **Stellar Fusion Chain:** Add `Helium` gas; dense hot `Hydrogen` fuses into `Helium`, and superheated `Helium` fuses into `Iron` cores.
  - **Mass-Threshold Remnants:** Add `White Dwarf` and `Neutron Star` (`Neutronium`) materials. Low-mass stars cool into `White Dwarf`s; medium-mass `Iron` cores undergo a **Supernova** (seeding `Iron`, `Radioactive`, and `Plasma` outward) leaving a `Neutron Star`; high-mass cores—or two colliding `Neutron Star`s (**Kilonova**)—collapse into a `Black Hole`.
  - **Pulsar & Magnetar Physics:** `Neutron Star` injects extreme `mass` and `charge` into `MacroGrid`, heats infalling dust into a glowing **accretion disk** without event-horizon deletion, and spins to sweep twin `Plasma`/`Laser` pulsar jets.
- **Exit check:** Unit tests for `Hydrogen → Helium → Iron` fusion, `Neutron Star` pulsar beams & accretion heating, and Kilonova collapse.

---

## Phase 6 — Optics, Blackbody Glow & Nuclear Fission
**Goal:** Realistic light beams, temperature color emission, and true neutron chain reactions.
- **Files:** `src/behaviours/tools.js`, `src/behaviours/reactions.js`, `src/materials/definitions.js`, `src/rendering/Renderer.js`
- **Changes:**
  - **Optics:** Add `Mirror` material; `Laser` beams reflect off `Mirror`/`Steel`, refract through `Glass`/`Water`, and concentrate heat at intersections.
  - **Blackbody Radiation:** Render hot solids (`Iron`, `Stone`, `Glass`, `Metal`) with red → orange → white-hot emission and radiative cooling in vacuum.
  - **Neutron Fission:** Add `Neutron` energy particles emitted by `Radioactive`, slowed by `Water` moderators, absorbed by `Wall`/`Carbon` control rods, and triggering fission heat spikes on hitting `Radioactive` fuel.
- **Exit check:** Unit tests for `Laser` mirror reflection, `Neutron` moderation/fission, and blackbody color gradient.

---

## Phase 7 — Structural Physics, Erosion & Exotic Matter
**Goal:** Cohesive solid bodies, natural weathering, seismic waves, and exotic materials.
- **Files:** `src/core/Simulation.js`, `src/behaviours/movement.js`, `src/behaviours/reactions.js`, `src/materials/definitions.js`
- **Changes:**
  - **Solid Islands:** Detect small unanchored `Wood`/`Metal` clusters so rafts float on `Water` and fall if unsupported.
  - **Erosion & Seismic Waves:** Fast `Water`/wind wears `Dirt`/`Sand`/`Stone`; heavy impacts send vibration pulses through solids that shake loose `Sand` and trigger `Sensor`s.
  - **Exotic & Mineral Matter:** Add `Crystal` (slow nucleation along cool walls), `Oobleck` (non-Newtonian fluid solidifying under high `vx/vy`), and `Antimatter` (annihilates normal matter into `Plasma` + `Laser` + shockwave).
- **Exit check:** Unit tests for `Oobleck` impact hardening, `Antimatter` annihilation, and `Crystal` growth.

---

## Phase 8 — Hybrid Entity Layer: Multi-Cell Machines & `CPU` Block
**Goal:** Upgrade 1-pixel device hacks into rigid multi-cell machines and programmable logic.
- **Files:** `src/entities/MachineManager.js`, `src/core/World.js`, `src/rendering/Renderer.js`, `src/ui/PlaygroundApp.js`
- **Changes:**
  - Represent `Piston`, `Door`, and `Conveyor` as multi-tile rigid entities with per-object rotation handles and explicit input/output wire ports.
  - Add a **Programmable `CPU` Block** with a simple rule editor (`if A && temp > 100 then pulse out`) for smart reactors, displays, and calculators.
- **Exit check:** Multi-cell `Piston` extends/retracts a rigid arm and `CPU` block evaluates conditional rules in unit tests.

---

## Phase 9 — Hybrid Entity Layer: Evolvable Critter Agents
**Goal:** Move critters out of 1-pixel grid hacks into continuous, evolving artificial-life agents.
- **Files:** `src/entities/CritterAgent.js`, `src/entities/CritterManager.js`, `src/rendering/Renderer.js`
- **Changes:**
  - Upgrade `Ant`, `Fish`, `Worm`, and `Firefly` to continuous `(x, y, vx, vy)` agents with energy, hunger, aging, and a mutable 16-bit genome (`speed`, `heatTolerance`, `diet`, `glow`, `aggression`).
  - Mutations occur on reproduction or `Radioactive` exposure, enabling natural adaptation to hot/deep/toxic biomes.
- **Exit check:** Agent lifecycle tests for foraging, starvation, reproduction, and genome mutation.

---

## Phase 10 — Relativistic Effects, Timeline Scrubber & Split-Screen
**Goal:** Final polish, relativistic visuals, frame-by-frame replay, and large-grid scaling.
- **Files:** `src/core/Simulation.js`, `src/core/sim.worker.js`, `src/rendering/Renderer.js`, `src/ui/PlaygroundApp.js`
- **Changes:**
  - **Gravitational Lensing & Time Dilation:** Bend `Laser` rays and warp rendered pixels near `Black Hole`s; scale local tick probability down near event horizons.
  - **Timeline Scrubber:** Ring-buffer of compressed snapshots allowing frame-by-frame rewind/playback of explosions and circuits.
  - **Split-Screen Multiverse:** Side-by-side comparison of two different `World.physics` configurations on the same preset, backed by `sim.worker.js` at `640×400`.
- **Exit check:** Timeline rewind restores exact frame state and `640×400` worker mode holds 60 FPS target.
