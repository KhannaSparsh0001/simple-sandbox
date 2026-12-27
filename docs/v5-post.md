# v5.1 (Post-v5) — Quantum Collider, Stellar Deaths & Exotic Matter Plan

> **Purpose:** Implement the remaining Post-v5 Stretch Backlog items from [v5.md](file:///c:/users/khanna/projects/simple-sandbox/docs/v5.md) in small, self-contained phases sized for **Gemini Hydrogen (Medium)** (2–4 files per phase, zero external dependencies, `npm test` verified after every phase).

---

## Architectural Notes (Aligned with Refactored Structure)
- **Actual file paths:** `src/materials/definitions.js`, `src/core/Simulation.js`, `src/core/MacroGrid.js`, `src/core/ParticleOverlay.js`, `src/behaviours/reactions.js`, `src/behaviours/tools.js`, `src/rendering/Renderer.js`, `src/core/presets/space.js`, `src/core/presets/index.js`.
- **Zero-cost gating:** All subatomic/exotic reactions stay gated behind active-mode checks (`physics.emEnabled`, `physics.selfGravity`) or material-presence checks so `Earth` mode pays zero hot-loop overhead.
- **Mode-scoped palette:** All new quantum/cosmic materials use `category: 'cosmic'` so `Earth` mode remains uncluttered unless `Show All` is toggled.

---

## Phased Execution Plan

### Phase 1 — `Proton` (`+`), `Electron` (`-`) & Recombination
- **Goal:** Add true oppositely charged subatomic particles that respond to `EM` fields and recombine into `Hydrogen`.
- **Scope:**
  - Add `proton` (`+`) and `electron` (`-`) in `src/materials/definitions.js` (`category: 'cosmic'`, `class: 'energy'`).
  - In `src/core/Simulation.js` (when `emEnabled`), apply opposite Lorentz/EM accelerations (`+ex/ey` for `Proton`, `-ex/ey` for `Electron`).
  - In `src/behaviours/reactions.js`, when `Proton` meets `Electron` below `600°C`, recombine into `Hydrogen` + emit a `Photon` overlay flash.
  - Render `Proton` (warm coral-red) and `Electron` (electric blue) clearly in `Renderer.js`.
- **Files:** `src/materials/definitions.js`, `src/core/Simulation.js`, `src/behaviours/reactions.js`, `src/rendering/Renderer.js`, `tests/simulation.test.js`.
- **Done when:** `Proton` & `Electron` accelerate oppositely in `EM` fields and recombine into `Hydrogen` + `Photon`.

### Phase 2 — `Particle Collider` & Pair Production (`E = mc²`)
- **Goal:** High-energy collisions and gamma-ray pair production.
- **Scope:**
  - When a fast `Proton` (`hypot(vx, vy) > 2.5`) slams into `Iron`, `Metal`, or another `Proton`, spray `QGP`, `Neutron`s, and `Photon`s.
  - In `src/core/ParticleOverlay.js`, when two energetic `Photon`s converge near a heavy nucleus (`Iron`/`Black Hole`) with low probability, spawn a `Matter + Antimatter` (or `Electron + Proton`) pair.
  - Add a curated **Synchrotron Particle Collider** preset (`collider`) in `src/core/presets/space.js` & `index.js`.
- **Files:** `src/behaviours/reactions.js`, `src/core/ParticleOverlay.js`, `src/core/presets/space.js`, `src/core/presets/index.js`, `tests/simulation.test.js`.
- **Done when:** High-speed `Proton` collisions produce `QGP`/`Neutron`/`Photon` showers and the `collider` preset runs cleanly.

### Phase 3 — `Up/Down Quark` Confinement & `Strange Matter`
- **Goal:** Add quark-level confinement and exotic `Strangelet` cores.
- **Scope:**
  - Add `quark` (`Up/Down Quark`) and `strangematter` (`Strange Matter`) in `src/materials/definitions.js` (`category: 'cosmic'`).
  - **Strong-force confinement (`reactions.js`):** Free `Quark`s pull toward nearby `Quark`s within `3px`; when 3 cluster together below `1600°C`, they confine into `Proton` or `Neutron`.
  - **Strangelet conversion:** `Strange Matter` converts touched normal matter (`Sand`, `Iron`, `Stone`, `Hydrogen`) into more `Strange Matter` (capped/gated safely so it doesn't freeze `Wall`s).
- **Files:** `src/materials/definitions.js`, `src/behaviours/reactions.js`, `src/rendering/Renderer.js`, `tests/simulation.test.js`.
- **Done when:** 3 `Quark`s confine into `Proton`/`Neutron`, and `Strange Matter` converts adjacent matter cleanly.

### Phase 4 — `BEC` Superfluid & `Quantum Tunneling`
- **Goal:** Add ultra-cold quantum fluid behavior and barrier tunneling.
- **Scope:**
  - When `Helium` or `Hydrogen` cools below `-265°C` (`Cosmos` / cryo), condense into **`BEC`** (`bec` material) or superfluid state that creeps up `Wall`/`Glass` boundaries with zero viscosity.
  - **Quantum Tunneling:** Energetic `Electron`s and `Neutron`s have a small probability (`~3%`) to tunnel across `1–2px` thin `Wall` or `Glass` barriers into empty space on the far side.
- **Files:** `src/materials/definitions.js`, `src/behaviours/reactions.js`, `src/rendering/Renderer.js`, `tests/simulation.test.js`.
- **Done when:** Ultra-cold gas forms `BEC` wall-climbing superfluid and `Electron`/`Neutron` tunnel through `1px` `Wall` barriers.

### Phase 5 — `Type Ia` Supernova, `Red Giant` & `Hypernova` GRB
- **Goal:** Complete the stellar death & binary star lifecycle.
- **Scope:**
  - **Type Ia Supernova:** When a `White Dwarf` accretes `Hydrogen`/`Helium` and exceeds `1800°C`, detonate completely into `Iron`/`Plasma` shockwaves + gravitational wave ripple.
  - **Red Giant Expansion:** When a `Helium` star core exceeds `1200°C`, puff outer `Hydrogen` layers radially outward into a glowing planetary nebula shell.
  - **Hypernova GRB:** Massive `Iron` core collapse (`coreCount >= 26`) fires twin horizontal/vertical `Laser`/`Photon` gamma-ray beams across the grid.
- **Files:** `src/behaviours/reactions.js`, `tests/simulation.test.js`.
- **Done when:** Overheated `White Dwarf` triggers `Type Ia` detonation, `Helium` cores puff `Red Giant` shells, and massive collapse fires GRB beams.

### Phase 6 — `Solar Sails`, `Dyson Swarm` & Planetary Differentiation
- **Goal:** Add megastructures and realistic rocky planet interiors.
- **Scope:**
  - **Solar Sails:** In `ParticleOverlay.js`, `Photon`s hitting thin `Mirror`/`Metal` sheets in `Space`/`Cosmos` impart gentle momentum (`vx/vy`) instead of just warming.
  - **Dyson Swarm:** `Generator` cells warmed by stellar radiation (`>120°C` in `Space`) generate electrical power (`state = 6`) for nearby `Copper`/`Lamp`/`CPU` stations.
  - **Planetary Differentiation & Tidal Heating:** Hot molten `Sand`+`Iron` blobs (`>900°C`) swap `Iron` inward toward the center of mass; moons orbiting near a `Black Hole` (`7–12px`) warm internally and vent `Steam`/`Lava`.
- **Files:** `src/core/ParticleOverlay.js`, `src/behaviours/reactions.js`, `src/behaviours/tools.js`, `tests/simulation.test.js`.
- **Done when:** `Photon`s push `Mirror` sails, `Generator`s harvest starlight in `Space`, and `Iron` sinks to molten planet cores.

### Phase 7 — Post-v5 Presets, `Magnetic Monopole` & Docs Sync
- **Goal:** Tie everything together with playable scenes and up-to-date docs.
- **Scope:**
  - Optional `monopole` (`Magnetic Monopole`) spiraling along `MacroGrid` `EM` field lines.
  - Add 2–3 curated presets (`Red Giant & Type Ia Binary`, `Dyson Swarm & Solar Sail`, `BEC Superfluid & Tunneling`) in `src/core/presets/space.js` & `index.js`.
  - Update `README.md` and `index.html` Help modal with Post-v5 additions and verify `npm test`.
- **Files:** `src/materials/definitions.js`, `src/behaviours/reactions.js`, `src/core/presets/space.js`, `src/core/presets/index.js`, `README.md`, `index.html`, `tests/simulation.test.js`.
- **Done when:** All new presets load cleanly and `npm test` passes 100%.
