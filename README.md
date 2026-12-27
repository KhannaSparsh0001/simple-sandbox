<div align="center">

# 🌌 Simple Sandbox

**A zero-dependency, browser-native 2D physics, biosphere & cosmos playground.**

Paint powders, fluids, gases, living ecosystems, programmable circuits, subatomic particles, and collapsing stars onto a `330×200` cellular grid—with real-time thermodynamics, self-gravity, electromagnetism, and no build step.

[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-2ea44f?style=flat-square)](#quick-start)
[![Materials](https://img.shields.io/badge/materials-100-3b82f6?style=flat-square)](#whats-inside)
[![Presets](https://img.shields.io/badge/presets-47-8b5cf6?style=flat-square)](#preset-library)
[![Tests](https://img.shields.io/badge/tests-102%20passing-10b981?style=flat-square)](#run-tests)
[![ES Modules](https://img.shields.io/badge/runtime-HTML%20Canvas%20%2B%20ES%20Modules-f59e0b?style=flat-square)](#architecture)

[**Quick Start**](#-quick-start) · [**What's Inside**](#-whats-inside) · [**Presets**](#-preset-library) · [**Controls**](#-controls--shortcuts) · [**Architecture**](#-architecture) · [**Docs**](#-documentation)

</div>

---

## ⚡ At a Glance

| Grid | Built-in Materials | Preset Scenes | Physics Modes | View Modes | Unit Tests | Dependencies |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `330 × 200` | **100** *(9 categories)* | **47** *(5 tabs)* | **5** | **6** | **102 / 102** | **0** |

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

Runs `node --test tests/*.test.js` (**102 passing tests**) covering movement, density, fluid pressure, shockwaves, self-gravity accretion, cold-nebula ignition, Cosmos `H₀` expansion, `Dark Matter`, `QGP`/`Quark`/`Proton`/`Electron`/`Strange Matter`/`BEC`/`Monopole`, `Photon`/`Neutrino` overlay, quasar jets, `Type Ia`/`Red Giant`/`GRB`, `Solar Sail`, `Dyson Swarm`, EM fields & superconductors, optics/fission, exotic matter, multi-cell machines/CPU, biosphere/flora/critter food webs, custom life forms, timeline rewind, renderer views, copy/paste, stamps, share links, and all 47 presets.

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

### 🌍 5 Multi-Mode Physics Engines
- **`Earth`** — Gravity, buoyancy, thermal conduction, phase changes, chemical reactions, and circuits.
- **`Space`** — `-200°C` vacuum, `MacroGrid` (`21×13`) self-gravity accretion, `Roche ±6px` tidal tearing, orbital velocity, and black hole lensing.
- **`Cosmos`** — `-270°C` CMB background, `Dark Energy H₀` Hubble expansion, `Dark Matter` halos, and `QGP` Big Bang hadronization.
- **`EM / Plasma`** — Inverse-square electromagnetic forces, superconducting `Copper`/`Metal` levitation (`< -150°C`), coil-to-coil induction, and `Proton`/`Electron`/`Monopole` cyclotron motion.
- **`Pressure Lab`** — 4-neighbor compressible air pressure, shockwaves (`Glass → Sand`), and pressure-dependent boiling.

### 🔭 Astrophysics, Quantum & Optics
- **Stellar Lifecycle:** Cold `Hydrogen` nebula compression ignition → slow, stable main-sequence burn (`H → He → Fe`) → single-core remnant collapse (`White Dwarf`, `Neutron Star` pulsar jets, or `Black Hole` quasar jets) with kilonova gravitational-wave ripples.
- **High-Energy & Cryo Physics:** `Quark` confinement, `Strange Matter` conversion, `Photon` pair production near `Iron`, `BEC Superfluid` wall-climbing (`≤ -265°C`), `Electron` tunneling, `Type Ia` binary detonations, `Dyson Swarm` heating, and `Mirror` solar sails.
- **Subatomic Overlay:** Capped `600`-particle `ParticleOverlay` for fast `Photon`s (lensing & reflection) and wall-piercing `Neutrino`s, with `Portal` wormhole bridging.

### 🌿 Living Biosphere & Hybrid Entities
- **Ecology:** Photosynthesis (`CO₂ + Water → Oxygen`), branching `Leaf` canopies, decomposer soil decay, thermal `Coral` bleaching (`> 45°C`), `Slime Mold` foraging, and a `Frog`/`Bee`/`Spider`/`Tardigrade` food web.
- **Hybrid Entities:** Multi-cell rigid `Piston`, `Door`, `Conveyor`, and programmable `CPU Block` managed by `MachineManager`, plus continuous `CritterAgent`s with energy, aging, reproduction, and 16-bit genomes mutated by radiation.

### 🎨 Observatory UI & Rendering
- **6 View Modes:** `Material`, `Temperature`, `Density`, `Electric`, `Pressure`, and `Fields` *(with color legend banner)*.
- **Quick Temp Chips:** One-click ambient presets inside the `✎` popover: `-270° (BEC)`, `-200° (Space)`, `20° (Room)`, `1500° (Star)`, `4000° (QGP)`.
- **Brush & Inspection Tools:** Dashed `±6px` Roche-limit preview for `Black Hole`, orbit predictor for `Slingshot`, `🏷` Cursor X-Ray tags, `🔍` cell inspector, and `🌙` Night Mode with blackbody hot-solid glow.
- **Playback & Sharing:** Paused `T=0` preset loads, `120`-frame **Timeline Scrubber**, chunked `⏩ +500` fast-forward, **Split-Screen Multiverse**, live **Stats** sparklines, `.webm` timelapse recording, Web Worker offload, WebAudio SFX, and `#w=` URL share links.

---

## 🗂 Preset Library

Browse **47 curated presets** organized into 5 category tabs (plus **Search** and **🎲 Random**):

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
| **Stats / Sound / `?`** | Live population & thermal sparklines, procedural WebAudio SFX, or interactive Reaction Guide |
| **Record / Worker** | Record `.webm` timelapse video or offload simulation ticks to a Web Worker |
| **`Mouse Wheel`** | Zoom (`1×–8×`) centered on cursor |
| **`Space + Drag` / Middle-Drag** | Pan zoomed canvas (`Reset view` recenters) |
| **`Ctrl/Cmd + Z` / `Y`** | Undo / Redo (up to 30 snapshots) |
| **`Ctrl/Cmd + C` / `V` / Stamp** | Copy `Select` region, paste at cursor, or save reusable `localStorage` stamps |
| **Share link** | Encodes world into a lossless `#w=` URL hash and copies to clipboard |

---

## 🏗 Architecture

```mermaid
flowchart LR
    UI["PlaygroundApp & Modals"] --> W["World (330×200 Typed Arrays + 16×16 Chunks)"]
    W --> MG["MacroGrid (21×13 Pressure, Gravity & EM)"]
    W --> SIM["Simulation Pipeline"]
    SIM --> BEH["Movement · Reactions · Tools · Critters"]
    SIM --> ENT["MachineManager & CritterManager"]
    SIM --> PO["ParticleOverlay (Photons & Neutrinos)"]
    W --> TL["TimelineBuffer (120 Frames)"]
    W --> ST["StatsTracker (60-Sample History)"]
    W --> R["Renderer (ImageData · 6 Views · Night Glow)"]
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

Worlds export as versioned JSON (`version: 3`, backwards-compatible with `version: 1` and `2`):

```json
{
  "format": "simple-sandbox",
  "version": 3,
  "width": 330,
  "height": 200,
  "grid": [],
  "life": [],
  "state": [],
  "heat": [],
  "physics": {},
  "machines": [],
  "critters": [],
  "customMaterials": []
}
```

On load, `format`, dimensions, and array lengths are validated, `customMaterials` (including physical & phase-change properties) are re-registered, and unknown cell IDs are safely mapped to empty (`0`).

---

## 📚 Documentation

- [`docs/v5.md`](docs/v5.md) — Cosmos, Quantum & Space-Condition Sandbox design
- [`docs/v5-post.md`](docs/v5-post.md) — High-energy particle, `Type Ia`, `Dyson Swarm` & `Monopole` expansions
- [`docs/v5-polish.md`](docs/v5-polish.md) — Stellar pacing, `-270°C` cryo hygiene & Observatory UI polish
- [`docs/refactor-plan.md`](docs/refactor-plan.md) — Modularisation & optimisation plan
- [`docs/archive/`](docs/archive/) — Completed `v1`–`v4` roadmaps and enhancement logs
