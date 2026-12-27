# Simple Sandbox

A zero-dependency, browser-native **2D falling-sand & physics sandbox** built with HTML Canvas and ES modules.

Paint powders, liquids, gases, organics, critters, and electrical/mechanical contraptions onto a `330×200` grid and watch them fall, float, conduct heat, react, and power circuits in real time—with no backend or build step.

---

## Quick Start

Serve the repository with any static HTTP server (required for native ES modules):

```bash
npx serve .
# or
python -m http.server 8080
```

Open `http://localhost:3000` (or `:8080`) in any modern browser.

### Run Tests

Requires Node.js (tested on `v24.20.0`) with zero external packages:

```bash
npm test
```

Runs `node --test tests/*.test.js` (**99 unit tests** covering movement, density, fluid pressure, shockwaves, self-gravity accretion, cold-nebula star ignition, Cosmos `H₀` expansion, `Dark Matter`, `QGP`/`Quark`/`Proton`/`Electron`/`Strange Matter`/`BEC`/`Monopole`, `Photon`/`Neutrino` overlay, quasar jets, `Type Ia`/`Red Giant`/`GRB`, `Solar Sail`, `Dyson Swarm`, EM fields/superconductors, optics/fission, exotic matter, multi-cell machines/CPU, biosphere/flora/critter food webs, custom life forms, timeline rewind, renderer views, copy/paste, stamps, share links, and presets).

---

## Highlights

- **90+ Materials & Custom Life Form / Material Studio:** Built-in solids, powders, liquids, gases, biome flora (`Vine`, `Cactus`, `Glow Flora`, `Coral`, `Slime Mold`), energy, cosmic & quantum (`Black Hole`, `White Hole`, `Neutron Star`, `White Dwarf`, `Dark Matter`, `QGP`, `Proton (+)`, `Electron (-)`, `Quark`, `Strange Matter`, `BEC Superfluid`, `Monopole`), circuits, tools, and critters—plus an in-app **Custom Material & Critter** modal and a mode-scoped palette (`Show All` toggle).
- **Multi-Mode Physics Engine (`Earth`, `Space`, `Cosmos`, `EM / Plasma`, `Pressure Lab`):** Tune gravity, vacuum (`-200°C` in `Space`, `-270°C` + `Dark Energy H₀` expansion in `Cosmos`), `MacroGrid` (`21×13`) self-gravity accretion, inverse-square EM fields, and 4-neighbor compressible air pressure/shockwaves (`Glass → Sand`, pressure-dependent boiling).
- **Astrophysics, Cosmology, Optics & Nuclear Fission:** Cold-nebula compression ignition, `Hydrogen → Helium → Iron` stellar fusion, radiative habitable zones, `QGP` Big Bang hadronization, `Dark Matter` halos, mass-dependent collapse (`White Dwarf`, `Neutron Star` pulsar jets, `Black Hole` quasar jets, and `Kilonova` gravitational wave ripples), capped `ParticleOverlay` (`Photon` lensing/reflection & wall-piercing `Neutrino`s), `Portal` laser/photon wormholes, and `Neutron` fission.
- **Electromagnetism & Exotic Matter:** Superconducting `Copper`/`Metal` levitation below `-150°C`, coil-to-coil EM induction, `Water` electrolysis, `Cloud` lightning, `Wood`/`Metal` solid islands, erosion & seismic waves, `Oobleck` shear hardening, `Crystal` growth, and `Antimatter` annihilation.
- **Living Biosphere & Hybrid Entities (`MachineManager` & `CritterAgent`):** Photosynthesis (`CO2 + Water → Oxygen`), branching `Leaf` canopies, decomposer soil decay, `Frog`/`Bee`/`Spider`/`Tardigrade` food web, multi-cell rigid `Piston`/`Door`/`Conveyor`/`CPU Block`, plus evolvable & user-created `CritterAgent`s with 16-bit genomes.
- **47 Built-in Presets + Procedural Terrain (`T=0`):** Includes *Synchrotron Particle Collider*, *Quasar Jets & Wormhole Optics*, *Molten Planet & Tidal Moon*, *Quark Confinement & Strangelet*, *Magnetic Monopole Cyclotron*, *Red Giant & Type Ia Binary*, *Dyson Swarm & Solar Sail*, *BEC Superfluid & Tunneling*, *Big Bang → Cosmic Web*, *Spiral Galaxy + Dark Matter*, *Cold Nebula Ignition*, *Closed-Loop Terrarium*, *Procedural Terrain*, and more.
- **Visuals, Timeline Scrubber, Split-Screen & Sharing:** Blackbody hot-solid glow, `Night` mode, 6 view modes (`Material`, `Temperature`, `Density`, `Electric`, `Pressure`, `Fields`) + independent `🏷` Cursor X-Ray Tags toggle, **Timeline Scrubber** frame rewind, **Split-Screen Multiverse** side-by-side comparison, `.webm` timelapse recording, Web Worker offload, WebAudio SFX, and `#w=` share links.

---

## Controls & Shortcuts

| Input / Control | Action |
| :--- | :--- |
| **Click / Drag** | Paint selected material/tool (or toggle `Switch` cells) |
| **Tool** dropdown | `Circle`, `Square`, `Spray`, `Line`, `Rectangle`, `Slingshot` (with orbit predictor), `Galaxy`, `Fill`, `Select`, `Paste`, `Label` |
| **View** dropdown | `Material`, `Temperature`, `Density`, `Electric`, `Pressure`, `Fields` |
| **🔍 / 🏷 / 🌙** | Toggle cell `Inspect`, Cursor X-Ray `Tags`, or `Night` mode |
| **Mode / Physics / Split** | Switch `Earth / Space / Cosmos / EM / Pressure`, tune laws (`Self-Gravity 0.25×–4×`, `H₀`), or toggle Split-Screen |
| **Presets / Timeline / `⏩ +500`** | Presets load paused at `T=0` (`1/1`); scrub Timeline, `↺ Replay`, or run chunked `⏩ +500` fast-forward |
| **Speed** slider | `0.25×`, `0.5×`, `0.75×`, `1×`, `2×`, `3×`, `4×`, `5×`, `10×`, `20×` |
| **Gravity / Temp** | `Normal / Zero-G / Inverted` gravity and ambient temp slider + `✎` manual input |
| **`R` / `↻ Dir`** | Rotate direction for `Conveyor`, `Fan`, and `Piston` (or auto-orient by drag) |
| **`Night` / `Sound` / `?`** | Toggle Night Mode lighting, procedural WebAudio SFX, or `?` Reaction Guide |
| **`Record` / `Worker`** | Record `.webm` timelapse video or offload simulation to a Web Worker |
| **`Mouse Wheel`** | Zoom (`1×–8×`) centered on cursor |
| **`Space + Drag` / Middle-Drag** | Pan zoomed canvas (`Reset view` recenters) |
| **`Ctrl/Cmd + Z` / `Y`** | Undo / Redo (up to 30 snapshots) |
| **`Ctrl/Cmd + C` / `V` / `Save stamp`** | Copy `Select` region, paste at cursor, or save reusable `localStorage` stamps |
| **Share link** | Encodes world into `#w=` URL hash and copies to clipboard |

---

## Project Structure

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
│   │   ├── Simulation.js       # 6-step tick pipeline, time dilation, vacuum cooling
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
│   │   └── definitions.js      # Built-in material, device, and critter definitions
│   ├── behaviours/
│   │   ├── movement.js         # Density displacement, viscosity, gravity, gas/flutter
│   │   ├── reactions.js        # Combustion, corrosion, dissolving, organic, phase changes
│   │   ├── tools.js            # BFS power propagation, devices, and special fields
│   │   └── critters.js         # Ant, Fish, Firefly, and Worm behaviours
│   ├── rendering/
│   │   ├── Renderer.js         # Reused ImageData renderer, textures, glow, and overlays
│   │   └── tagLabels.js        # Cursor X-Ray tag collector
│   ├── persistence/
│   │   └── worldStorage.js     # Versioned JSON save/load & RLE share-link encoding
│   └── ui/
│       ├── PlaygroundApp.js    # Controls, pointer/keyboard handlers, HUD & loop
│       └── modals/             # Preset, Stats, Help & Custom Material/Critter modals
├── tests/
│   ├── simulation.test.js      # Simulation, reaction, circuit, critter & preset tests
│   └── renderer.test.js        # Renderer view modes, nightMode & custom material tests
└── docs/
    ├── v5.md                   # Cosmos, Quantum & Space-Condition Sandbox roadmap
    ├── refactor-plan.md        # 2-phase optimisation & modularisation plan
    └── archive/                # Completed v1–v4 roadmaps & enhancement logs
```

---

## World Save Format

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

On load, `format`, dimensions, and array lengths are validated, `customMaterials` (including full physical & phase-change properties) are re-registered, and unknown cell IDs are safely mapped to empty (`0`).
