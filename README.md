<div align="center">

# 🌌 Simple Sandbox

**A zero-dependency, browser-native 2D physics, biosphere & cosmos playground.**

Paint powders, fluids, gases, living ecosystems, programmable circuits, subatomic particles, and collapsing stars onto a `330×200` cellular grid—with real-time thermodynamics, self-gravity, electromagnetism, and no build step.

[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-2ea44f?style=flat-square)](#quick-start)
[![Engines](https://img.shields.io/badge/engines-3%20(Sandbox%20·%20Cosmos%20·%20Quantum)-6366f1?style=flat-square)](#whats-inside)
[![Materials](https://img.shields.io/badge/materials-100-3b82f6?style=flat-square)](#whats-inside)
[![Presets](https://img.shields.io/badge/presets-58-8b5cf6?style=flat-square)](#preset-library)
[![Tests](https://img.shields.io/badge/tests-130%20passing-10b981?style=flat-square)](#run-tests)
[![ES Modules](https://img.shields.io/badge/runtime-HTML%20Canvas%20%2B%20ES%20Modules-f59e0b?style=flat-square)](#architecture)

[**Quick Start**](#-quick-start) · [**What's Inside**](#-whats-inside) · [**Presets**](#-preset-library) · [**Controls**](#-controls--shortcuts) · [**Architecture**](#-architecture) · [**Docs**](#-documentation)

</div>

---

## ⚡ At a Glance

| Engines | Sandbox Grid | Built-in Materials | Preset Scenes | Unit Tests | Dependencies |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **3** *(Sandbox · Cosmos · Quantum)* | `330 × 200` | **100** *(9 categories)* | **58** *(47 Sandbox + 6 Cosmos + 5 Quantum)* | **130 / 130** | **0** |

---

## 🚀 Quick Start

Serve the repository with any static HTTP server (required for native ES modules):

```bash
npx serve .
# or
python -m http.server 8080
```

Then open `http://localhost:3000` (or `http://localhost:8080`) in any modern browser. No `npm install`, no bundler, no backend.

### Run Tests

Requires Node.js (tested on `v24.20.0`) with zero external packages:

```bash
npm test
```

Runs `node --test tests/*.test.js` (**130 passing tests**) covering the 3 multi-scale engines (`SandboxEngine`, `CosmosEngine` Velocity Verlet + Barnes-Hut + dust-to-Star accretion + GW inspiral + Hubble + Roche, and `QuantumEngine` Boris pusher + thresholded pair production + WKB tunneling + quark flux tubes), `EngineHost`, `v4` unified save/load, cross-scale bridges, `MusicEngine`, movement, fluids/sealed pressure, circuits, biosphere, timeline rewind, renderer views, share links, and all presets.

---

## ✨ What's Inside

### 🧪 100 Built-in Materials + Custom Studio
| Category | Count | Examples |
| :--- | :---: | :--- |
| **Solids** | 20 | `Sand`, `Stone`, `Glass`, `Iron`, `Copper`, `Wood`, `Ice`, `Snow`, `Crystal`, `Mirror` |
| **Cosmic & Quantum** | 14 | `Black Hole`, `White Hole`, `Neutron Star`, `White Dwarf`, `Dark Matter`, `QGP`, `Proton (+)`, `Electron (-)`, `Quark`, `Strange Matter`, `BEC Superfluid`, `Monopole` |
| **Organic & Flora** | 12 | `Dirt`, `Seed`, `Plant`, `Leaf`, `Vine`, `Cactus`, `Glow Flora`, `Coral`, `Algae`, `Mushroom`, `Slime Mold`, `Web` |
| **Circuits & Logic** | 12 | `Generator`, `Battery`, `Switch`, `Lamp`, `NOT`, `AND`, `Delay`, `Thermal Sensor`, `Pressure Plate`, `Door`, `Piston`, `CPU Block` |
| **Special & Tools** | 10 | `Portal`, `Magnet`, `Fan`, `Heater`, `Cooler`, `Laser`, `Conveyor`, `Sponge`, `Neutron`, `Antimatter` |
| **Gases** | 9 | `Steam`, `Smoke`, `CO₂`, `Oxygen`, `Hydrogen`, `Helium`, `Plasma`, `Toxic`, `Fire` |
| **Reactive** | 8 | `Gunpowder`, `Explosive`, `Acid`, `Oil`, `Alcohol`, `Radioactive`, `Oobleck`, `Lava` |
| **Critters** | 8 | `Ant`, `Worm`, `Fish`, `Firefly`, `Frog`, `Bee`, `Spider`, `Tardigrade` |
| **Liquids** | 7 | `Water`, `Salt`, `Honey`, `Mercury`, `Molten Glass`, … |

Plus an in-app **Custom Material & Critter Studio** modal to define custom solids, liquids, gases, phase changes, habitats, diets, and evolvable `CritterAgent` species—saved cleanly to JSON and share links.

### 🌍 3 Isolated Multi-Scale Engines (`EngineHost`)
- **`Sandbox`** (`330×200` cellular grid) — 5 sub-modes (`Earth`, `Space`, `Cosmos`, `EM / Plasma`, `Pressure Lab`) with 4-edge face-permeable air pressure, circuits/CPU, living biosphere, and 100 materials.
- **`Cosmos`** (continuous `Float64` N-body) — Symplectic Velocity Verlet (`< 0.1%` energy drift over 10k ticks), pooled Barnes-Hut quadtree, dust-to-Planet/Star accretion, collisionless `Dark Matter` halos, Roche tidal disruption, GW inspiral mergers, linear Hubble expansion ($v = H_0 d$), elastic canvas bounds, vector zoom/pan, and clickable Body Inspector.
- **`Quantum`** (continuous `Float32` collider) — Symplectic Boris pusher on signed `Ex/Ey/Bz` grids, $E_\gamma \ge 1.022\text{ MeV}$ pair production, $e^-e^+ \to 2\gamma$ annihilation, `pairId` quark flux tubes, WKB barrier tunneling, elastic wall bounds, and placeable `Dipole Magnet` / `Heavy Target` / `WKB Barrier` elements.
- **Cross-Scale Zoom-In Bridges** — Inspecting a `Planet` in `Cosmos` offers **`Inspect Surface → Sandbox`**; inspecting a `Star`/remnant offers **`Inspect Core → Quantum`**, with **`← Back to Cosmos`** and **`✕`** to exit cleanly.

### 🔭 Astrophysics, Quantum & Optics
- **Stellar Lifecycle:** Cold `Hydrogen` nebula compression ignition → slow, stable main-sequence burn (`H → He → Fe`) → single-core remnant collapse (`White Dwarf`, `Neutron Star` pulsar jets, or `Black Hole` quasar jets) with kilonova gravitational-wave ripples.
- **High-Energy & Cryo Physics:** `Quark` confinement, `Strange Matter` conversion, `Photon` pair production near `Iron`, `BEC Superfluid` wall-climbing (`≤ -265°C`), `Electron` tunneling, `Type Ia` binary detonations, `Dyson Swarm` heating, and `Mirror` solar sails.
- **Subatomic Overlay:** Capped `600`-particle `ParticleOverlay` for fast `Photon`s (lensing & reflection) and wall-piercing `Neutrino`s, with `Portal` wormhole bridging.

### 🌿 Living Biosphere & Hybrid Entities
- **Ecology:** Photosynthesis (`CO₂ + Water → Oxygen`), branching `Leaf` canopies, decomposer soil decay, thermal `Coral` bleaching (`> 45°C`), `Slime Mold` foraging, and a `Frog`/`Bee`/`Spider`/`Tardigrade` food web.
- **Hybrid Entities:** Multi-cell rigid `Piston`, `Door`, `Conveyor`, and programmable `CPU Block` managed by `MachineManager`, plus continuous `CritterAgent`s with energy, aging, reproduction, and 16-bit genomes mutated by radiation.

### 🎨 Observatory UI & Rendering
- **6 View Modes (All Engines):** `Material`, `Temperature`, `Density`, `Electric`, `Pressure`, and `Fields` *(with color legend banner)* across Sandbox, Cosmos, and Quantum.
- **Quick Temp Chips:** One-click ambient presets inside the `✎` popover: `-270° (BEC)`, `-200° (Space)`, `20° (Room)`, `1500° (Star)`, `4000° (QGP)`.
- **Brush & Inspection Tools:** Dashed `±6px` Roche-limit preview for `Black Hole`, orbit predictor for `Slingshot`, `🏷` Cursor X-Ray tags, `🔍` inspector, `Label` callouts, and `🌙` Night Mode across all engines.
- **Audio & Music:** Procedural WebAudio SFX (`🔊`), engine-adaptive ambient music (`🎵` — Earth, Cosmos, Quantum with pause fade), and local MP3/OGG/WAV track playback (`File & Tools → Load Music`).
- **Playback & Sharing:** Paused `T=0` preset loads, `120`-frame **Timeline Scrubber**, chunked `⏩ +500` fast-forward, **Split-Screen Multiverse**, live **Stats** sparklines (all engines), `.webm` timelapse recording, Web Worker offload, and `#w=` URL share links.

---

## 🗂 Preset Library

Browse **58 curated presets** scoped to the active engine (**47 Sandbox** across 5 tabs + **6 Cosmos** + **5 Quantum**, with **Search** and **🎲 Random**):

| Category Tab | Count | Standout Scenes |
| :--- | :---: | :--- |
| **Space & Gravity** | 15 | *Proto-Planet Accretion*, *Pulsar & Magnetar*, *Kilonova & Gravitational Lensing*, *Roche Limit & Tidal Disruption*, *Red Giant & Type Ia Binary*, *Dyson Swarm & Solar Sail*, *Quasar Jets & Wormhole Optics*, *Orbital Bio-Dome*, *Automated Mars Terraformer* |
| **Biosphere** | 10 | *Closed-Loop Terrarium*, *Living Terrarium*, *Procedural Terrain*, *Coral Reef Thermal Stress*, *Desert Oasis & Cactus*, *Hanging Vine & Glow Cave*, *Pollinator Meadow & Hive*, *Radiation Evolution Lab* |
| **Cosmos & Quantum** | 8 | *Cold Nebula Ignition*, *Spiral Galaxy + Dark Matter*, *Big Bang → Cosmic Web*, *Multiverse H₀ Expansion Race*, *Synchrotron Particle Collider*, *BEC Superfluid & Tunneling*, *Quark Confinement & Strangelet*, *Magnetic Monopole Cyclotron* |
| **Circuits & Logic** | 8 | *Full Logic & Power Lab*, *Optics, Fission & CPU Lab*, *Factory & Logic Door*, *Radioactive Reactor*, *Fireworks & Chain Reaction*, *Magnetic Ore Sorter* |
| **Physics & Chem** | 6 | *Volcano & Ocean*, *Density Tower*, *Superconductor & EM Lab*, *Exotic Matter & Shockwaves*, *Closed-Loop Water Cycle*, *Acid & Spark Lab* |

---

## 🎮 Controls & Shortcuts

| Input / Control | Action |
| :--- | :--- |
| **Click / Drag** | Paint selected material/tool (or toggle `Switch` cells) |
| **Tool** dropdown | `Circle`, `Square`, `Spray`, `Line`, `Rectangle`, `Slingshot` (orbit preview), `Galaxy`, `Fill`, `Select`, `Paste`, `Label` |
| **View** dropdown | `Material`, `Temperature`, `Density`, `Electric`, `Pressure`, `Fields` |
| **🔍 / 🏷 / 🌙** | Toggle cell `Inspect`, Cursor X-Ray `Tags`, or `Night` mode |
| **Mode / Physics / Split** | Switch `Earth / Space / Cosmos / EM / Pressure`, tune laws (`Self-Gravity 0.25×–4×`, `H₀`), or toggle Split-Screen |
| **Presets / Timeline / `⏩ +500`** | Presets load paused at `T=0`; scrub `120`-frame Timeline, `↺ Replay`, or fast-forward `+500` ticks |
| **Speed** slider | `0.25×` → `20×` (`0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 10, 20`) |
| **Gravity / Temp** | `Normal / Zero-G / Inverted` gravity and ambient temp slider + `✎` manual input & quick chips |
| **`R` / `↻ Dir`** | Rotate direction for `Conveyor`, `Fan`, and `Piston` (or auto-orient by drag) |
| **Stats / SFX / Music / `?`** | Live engine stats (`📊`), WebAudio SFX (`🔊`), ambient music (`🎵`) / local track, or Guide (`?`) |
| **Record / Worker** | Record `.webm` timelapse video or offload simulation ticks to a Web Worker |
| **`Mouse Wheel`** | Zoom (`1×–8×`) centered on cursor |
| **`Space + Drag` / Middle-Drag** | Pan zoomed canvas (`Reset view` recenters) |
| **`Ctrl/Cmd + Z` / `Y`** | Undo / Redo (up to 30 snapshots) |
| **`Ctrl/Cmd + C` / `V` / Stamp** | Copy `Select` region, paste at cursor, or save reusable `localStorage` stamps |
| **Share link** | Encodes world into a lossless `#w=` URL hash and copies to clipboard |

---

## 🏗 Architecture

Three isolated simulation engines share a single `EngineHost` UI shell, with one-way cross-scale zoom-in bridges (*Planet → Sandbox Surface*, *Star Core → Quantum Core*):

```mermaid
flowchart LR
    UI["PlaygroundApp & Modals"] --> EH["EngineHost Switcher"]
    EH --> SE["SandboxEngine (330×200 Grid CA + MacroGrid)"]
    EH --> CE["CosmosEngine (Float64 Verlet + Barnes-Hut N-Body)"]
    EH --> QE["QuantumEngine (Float32 Boris Pusher + Signed E/B)"]
    CE -. "Inspect Surface" .-> SE
    CE -. "Inspect Core" .-> QE
```

### Project Structure

```text
├── index.html                  # App shell, toolbar, palette, and modal dialogs
├── package.json                # ES module config and test script
├── styles/
│   └── playground.css          # 100vh responsive dark UI & aspect-fit canvas layout
├── src/
│   ├── main.js                 # Bootstrap
│   ├── audio/
│   │   └── soundEngine.js      # Rate-limited procedural WebAudio synthesizer
│   ├── core/
│   │   ├── World.js            # Typed-array grid, physics config, 16×16 chunks, undo
│   │   ├── MacroGrid.js        # 21×13 coarse pressure, self-gravity, and EM field solver
│   │   ├── Simulation.js       # Tick pipeline, time dilation, cryogenic/vacuum cooling
│   │   ├── ParticleOverlay.js  # Capped 600-particle Photon & Neutrino overlay
│   │   ├── TimelineBuffer.js   # 120-frame ring buffer for timeline scrubbing
│   │   ├── StatsTracker.js     # Telemetry snapshots & 60-sample sparkline history
│   │   ├── sim.worker.js       # Web Worker simulation offload
│   │   ├── presets.js          # Backwards-compatible preset barrel export
│   │   └── presets/            # 47 curated presets split by category & terrain gen
│   ├── entities/
│   │   ├── MachineManager.js   # Multi-cell Piston, Door, Conveyor & programmable CPU
│   │   ├── CritterAgent.js     # Continuous agent with energy, aging & 16-bit genome
│   │   └── CritterManager.js   # Agent lifecycle, reproduction & mutation manager
│   ├── materials/
│   │   ├── registry.js         # MaterialRegistry + RGB lookup table
│   │   └── definitions.js      # 100 built-in material, device, and critter definitions
│   ├── behaviours/
│   │   ├── movement.js         # Density displacement, viscosity, gravity, gas/flutter
│   │   ├── reactions.js        # Combustion, stellar fusion, quantum & phase changes
│   │   ├── tools.js            # BFS power propagation, devices, and special fields
│   │   └── critters.js         # Ant, Fish, Firefly, Frog, Bee, Spider & Tardigrade
│   ├── rendering/
│   │   ├── Renderer.js         # Reused ImageData renderer, textures, glow, and overlays
│   │   └── tagLabels.js        # Cursor X-Ray tag collector
│   ├── persistence/
│   │   └── worldStorage.js     # Versioned JSON save/load & RLE share-link encoding
│   ├── engines/
│   │   ├── EngineHost.js       # Shared multi-scale engine contract & switcher
│   │   ├── sandbox/            # SandboxEngine cellular grid adapter
│   │   ├── cosmos/             # Continuous Verlet + Barnes-Hut N-body & renderer
│   │   └── quantum/            # Continuous Boris pusher + EMField2D & collider UI
│   └── ui/
│       ├── PlaygroundApp.js    # Controls, pointer/keyboard handlers, HUD & loop
│       └── modals/             # Preset, Stats, Help & Custom Material/Critter modals
├── tests/
│   ├── simulation.test.js      # Physics, reaction, cosmos, critter & preset tests
│   └── renderer.test.js        # Renderer view modes, nightMode & overlay tests
└── docs/
    ├── v5.md                   # Cosmos, Quantum & Space-Condition Sandbox roadmap
    ├── v5-post.md              # Post-v5 subatomic & astrophysics extensions
    ├── v5-polish.md            # Stellar pacing, cryo hygiene & UI polish plan
    ├── refactor-plan.md        # 2-phase optimisation & modularisation plan
    └── archive/                # Completed v1–v4 roadmaps & enhancement logs
```

---

## 💾 World Save Format

Worlds export as a unified `version: 4` envelope (backwards-compatible with `version: 1–3` Sandbox saves):

```json
{
  "format": "simple-sandbox",
  "version": 4,
  "engine": "sandbox | cosmos | quantum",
  "state": {}
}
```

On load, `format`, dimensions, and array lengths are validated, `customMaterials` (including physical & phase-change properties) are re-registered, and unknown cell IDs are safely mapped to empty (`0`).

---

## 📚 Documentation

- [`docs/v7.md`](docs/v7.md) — `v6` audit fixes, full UI wiring & cross-scale bridges
- [`docs/v6.md`](docs/v6.md) — Multi-scale engine split (`Sandbox` · `Cosmos` · `Quantum`)
- [`docs/V6-AUDIT.md`](docs/V6-AUDIT.md) — Post-`v6` audit & resolution log
- [`docs/AUDIT.md`](docs/AUDIT.md) — Pre-`v6` engineering audit
- [`docs/v5.md`](docs/v5.md) — Cosmos, Quantum & Space-Condition Sandbox design
- [`docs/v5-post.md`](docs/v5-post.md) — High-energy particle, `Type Ia`, `Dyson Swarm` & `Monopole` expansions
- [`docs/v5-polish.md`](docs/v5-polish.md) — Stellar pacing, `-270°C` cryo hygiene & Observatory UI polish
- [`docs/refactor-plan.md`](docs/refactor-plan.md) — Modularisation & optimisation plan
- [`docs/archive/`](docs/archive/) — Completed `v1`–`v4` roadmaps and enhancement logs
