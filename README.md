# Simple Sandbox

A lightweight, zero-dependency 2D falling-sand and material sandbox built with HTML Canvas and native ES modules.

Draw powders, liquids, gases, organic matter, reactive elements, and special tools onto a `330×200` pixel grid and watch them fall, spread, burn, freeze, boil, and react in real time—no backend or build step required.

## Running Locally

Because [index.html](index.html) uses native ES modules (`<script type="module">`), serve the repository with any static HTTP server:

```bash
npx serve .
# or
python -m http.server 8080
```

Then open `http://localhost:8080` in a modern browser.

## Running Tests

Requires Node.js (tested on `v24.20.0`) with zero external dependencies:

```bash
npm test
```

This runs [tests/simulation.test.js](tests/simulation.test.js) via `node --test`.

## Project Structure

```text
├── index.html                          # Modular playground entry point
├── package.json                        # ES module config and test script
├── styles/
│   └── playground.css                  # Responsive dark UI styles
├── src/
│   ├── main.js                         # App bootstrap
│   ├── core/
│   │   ├── World.js                    # Typed-array grid, brush, undo/redo history
│   │   └── Simulation.js               # 6-step deterministic tick pipeline
│   ├── materials/
│   │   ├── registry.js                 # MaterialRegistry + RGB lookup table
│   │   └── definitions.js              # Built-in 56-material catalogue
│   ├── behaviours/
│   │   ├── movement.js                 # Powder, liquid, and gas movement
│   │   ├── reactions.js                # Chemical, thermal, and phase-change rules
│   │   └── tools.js                    # Special tools (heater, cooler, fan, magnet, etc.)
│   ├── rendering/
│   │   └── Renderer.js                 # Reused ImageData canvas renderer + heat overlay
│   ├── persistence/
│   │   └── worldStorage.js             # Versioned JSON save/load & validation
│   └── ui/
│       └── PlaygroundApp.js            # Palette, pointer/keyboard input, controls
└── tests/
    └── simulation.test.js              # Core unit tests
```

## Controls

- **Material search & hints:** Use **Filter materials...** to search by name or key, and hover/select any material to see its class, density, flammability, and conductivity.
- **Paint / Erase:** Click or drag on the canvas. Cycle **Tool** between **circle**, **square**, **line**, **rect**, and **fill** (flood-fill), and adjust **Brush size** (`1–18`).
- **Pan & Zoom:** Mouse wheel to zoom (`1×–8×`), `Space + drag` or middle-click drag to pan, and **Reset view** to recenter.
- **Simulation:** **Pause / Resume**, **Step** (single tick while paused), and **Simulation speed** (`1×–5×`).
- **World actions:** **Clear**, **Reset world**, **Demo scene**, and **Rain**.
- **Undo / Redo:** Buttons or `Ctrl+Z` / `Cmd+Z` (undo) and `Ctrl+Y` or `Ctrl+Shift+Z` / `Cmd+Shift+Z` (redo).
- **Overlays & Inspection:** Cycle **View** between **material**, **temperature**, **density**, and **electric**; toggle **Inspect** mode to hover cells for material, coordinates, and temperature.
- **Custom materials:** Create session/save-persisted custom solid materials with a custom name and hex colour.
- **Export & Fullscreen:** **Save PNG**, **Save world** (JSON), **Load world** (JSON), and **Fullscreen**.

## World Save Format

Saved worlds use a versioned JSON structure (`version: 2`, backwards-compatible with `version: 1`):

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

On load, `format`, dimensions, and array lengths are validated, `customMaterials` are re-registered, and unknown material IDs are safely mapped to empty (`0`).

## Notes

- **Simplified sandbox physics:** Behaviours are game-oriented approximations, not scientific fluid dynamics or chemistry.
- **Chunk sleeping:** The `330×200` grid uses `16×16` active chunk tracking so settled or empty regions skip unnecessary per-tick updates.
