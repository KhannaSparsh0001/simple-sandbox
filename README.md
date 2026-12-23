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

Runs `node --test tests/*.test.js` (**45 unit tests** covering movement, density, fluid pressure, blast shockwaves, thermal conduction, reactions, circuits, critters, renderer views, copy/paste, stamps, share links, and presets).

---

## Highlights

- **60+ Materials & Custom Material Studio:** Built-in solids, powders, liquids, gases, organics, energy, tools, and critters—plus an in-app **Custom Material** modal to create, edit, or delete custom materials with inline color picker, class (`Powder`, `Liquid`, `Gas`, `Solid`), density, viscosity, thermal transfer, flammability, conductivity, and phase-change rules.
- **Physics & Thermodynamics:** Density-based displacement (`sand` sinks in `water`, `oil` floats), fluid viscosity & U-tube pressure equalization, radial blast shockwaves (`vx/vy` knockback), heavy `CO₂` sinking, air-resistance flutter (`leaf`, `snow`, `ash`), 4-neighbor heat conduction, and phase transitions (`snow ↔ water ↔ steam`, `sand → glass`, `lava ↔ stone`, `plastic → oil`).
- **Electricity & Mechanical Contraptions:** Instant bounded-BFS wire propagation (`copper`, `metal`, `iron`, `steel`, `mercury`), clickable `Switch`, `Lamp`, `NOT Gate`, `AND Gate`, `Delay`, `Pressure Plate`, `Sensor`, `Timer`, `Door`, universal `Pump`, and directional `Conveyor`, `Fan`, and multi-cell `Piston`.
- **Cellular Critters:** `Ant` (walks, climbs 1-cell ledges, avoids hazards, carries `seed`/`leaf`, reproduces), `Fish` (swims in `water`, seeks & eats `algae`, reproduces), `Firefly` (hovers and pulses), and `Worm` (burrows in `dirt`/`clay`), all obeying gravity and hazards.
- **15 Built-in Presets + Procedural Terrain:** *Volcano & Ocean*, *Density Tower*, *Factory & Logic Door*, *Acid & Spark Lab*, *Living Terrarium*, *Portal & Magnet Chaos*, *Electrical Circuits*, *Logic Clock & Lamps*, *Ant Colony & Caves*, *Zero-G Space Station*, *Fireworks & Chain Reaction*, *Closed-Loop Water Cycle*, *Magnetic Ore Sorter*, *Radioactive Reactor*, and *Procedural Terrain*.
- **Visuals, Audio, Video & Sharing:** Per-pixel grain & patterns, animated `fire`/`lava`/`water`, `Night` mode with soft energy glow, 5 view modes (`Material`, `Temperature`, `Density`, `Electric`, `Tags` X-Ray), searchable `?` Reaction & Circuit Guide, `localStorage` contraption stamps, Web Worker simulation offload, `.webm` timelapse recording, procedural WebAudio SFX, and RLE `#w=` shareable URL links.

---

## Controls & Shortcuts

| Input / Control | Action |
| :--- | :--- |
| **Click / Drag** | Paint selected material/tool (or toggle `Switch` cells) |
| **Tool** dropdown | `Circle`, `Square`, `Spray`, `Line`, `Rectangle`, `Fill`, `Select`, `Paste` |
| **View** dropdown | `Material`, `Temperature`, `Density`, `Electric`, `Tags` (cursor X-Ray) |
| **Speed** slider | `0.25×`, `0.5×`, `0.75×`, `1×`, `2×`, `3×`, `4×`, `5×` |
| **Gravity / Temp** | `Normal / Zero-G / Inverted` gravity and `-30°C..600°C` ambient temp |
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
│   │   ├── World.js            # Typed-array grid, vx/vy, 16×16 chunk sleep/wake, clipboard, undo
│   │   ├── Simulation.js       # 6-step deterministic tick pipeline & heat diffusion
│   │   ├── sim.worker.js       # Web Worker simulation offload
│   │   └── presets.js          # 15 curated presets & procedural terrain generator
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
│       └── PlaygroundApp.js    # Controls, pointer/keyboard handlers, modals, HUD
├── tests/
│   ├── simulation.test.js      # Simulation, reaction, circuit, critter & preset tests
│   └── renderer.test.js        # Renderer view modes, nightMode & custom material tests
└── docs/
    ├── suggestions.md          # Completed v1 enhancement checklist
    └── roadmap-v2.md           # Multi-phase v2 enhancement plan
```

---

## World Save Format

Worlds export as versioned JSON (`version: 2`, backwards-compatible with `version: 1`):

```json
{
  "format": "simple-sandbox",
  "version": 2,
  "width": 330,
  "height": 200,
  "grid": [],
  "life": [],
  "state": [],
  "heat": [],
  "customMaterials": []
}
```

On load, `format`, dimensions, and array lengths are validated, `customMaterials` (including full physical & phase-change properties) are re-registered, and unknown cell IDs are safely mapped to empty (`0`).
