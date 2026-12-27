# v5.2 — Stellar Pacing, Cryo Hygiene & Observatory UI Polish

> **Purpose:** Address star-formation pacing, cryogenic temperature clamping, particle-overlay cleanup, and UI ergonomics in 4 small phases sized for **Gemini Hydrogen (Medium)** (`2–4` files per phase, `npm test` verified).

---

## Phase 1 — Stellar Pacing & Single-Core Collapse Guard
- **Goal:** Let stars burn stably on the main sequence for several seconds at `1×` and collapse into a **single** central remnant instead of a cluster of `Black Hole`s.
- **Scope:**
  - Slow main-sequence fusion rates in `src/behaviours/reactions.js` (`Hydrogen → Helium` `0.012 → ~0.0025`, `Helium → Iron` `0.02 → ~0.005` — keeping deterministic tests intact).
  - Add a **single-remnant guard** before `Iron` collapse: if a `Black Hole` or `Neutron Star` already exists within `±4px`, feed/cool into `Iron`/`Plasma` instead of spawning multiple adjacent `Black Hole`s.
  - Raise `Black Hole` collapse threshold to `coreCount >= 22` (`Iron`-only) and `heat > 1900°C` so medium stars form `White Dwarf`s or `Neutron Star`s.
- **Files:** `src/behaviours/reactions.js`, `tests/simulation.test.js`.
- **Done when:** A dense star burns steadily before collapsing into a single remnant, and `npm test` passes.

---

## Phase 2 — Cryogenic `-270°C` Clamp & `World.clear()` Hygiene
- **Goal:** Allow `BEC` superfluid (`≤ -265°C`) in `Earth` mode and ensure resetting/loading presets clears leftover overlay particles.
- **Scope:**
  - In `src/core/Simulation.js`, change non-vacuum ambient relaxation clamp from `Math.max(-200, ...)` to `Math.max(-270, ...)`.
  - In `src/core/World.js` (`clear()`), call `this.particles?.clear()` so stray `Photon`s/`Neutrino`s never persist across Reset or Preset loads.
- **Files:** `src/core/Simulation.js`, `src/core/World.js`, `tests/simulation.test.js`.
- **Done when:** Non-vacuum worlds can cool down to `-270°C` and `world.clear()` empties `world.particles.items`.

---

## Phase 3 — Quick Temp Chips & `Fields` View Legend
- **Goal:** Eliminate manual typing for common extreme temperatures and make `Fields` view self-explanatory.
- **Scope:**
  - Inside the `✎` ambient temp popover (`index.html` + `src/ui/PlaygroundApp.js`), add 5 compact one-click preset chips: `-270° (BEC)`, `-200° (Space)`, `20° (Room)`, `1500° (Star)`, `4000° (QGP)`.
  - Add a 1-line color legend banner/pill shown only when `View = Fields` (`Orange: Mass · Violet: Dark Matter · Cyan: Charge/Neutrino · Rings: GW`).
- **Files:** `index.html`, `styles/playground.css`, `src/ui/PlaygroundApp.js`.
- **Done when:** Clicking any temp chip updates `world.ambientTemp` immediately and `Fields` view displays its color key.

---

## Phase 4 — `Cosmos & Quantum` Preset Tab & Black Hole Roche Preview
- **Goal:** Keep the 47-preset browser easy to scan and visualize the `Black Hole` tidal-tearing zone before placement.
- **Scope:**
  - Add a **`Cosmos & Quantum`** category tab in `#presetModal` (`index.html`, `src/core/presets/index.js`, `src/ui/modals/presetModal.js`) for the cosmology/quantum scenes (`cosmos_*`, `collider`, `quark_strangelet`, `monopole_cyclotron`, `bec_tunneling`).
  - In `src/ui/PlaygroundApp.js` (`renderPreview`), draw a faint dashed `±6px` Roche-limit ring around the cursor when `Black Hole` is selected.
- **Files:** `index.html`, `src/core/presets/index.js`, `src/ui/modals/presetModal.js`, `src/ui/PlaygroundApp.js`.
- **Done when:** Presets modal has a dedicated `Cosmos & Quantum` filter tab, `Black Hole` brush previews its `±6px` Roche ring, and `npm test` passes.
