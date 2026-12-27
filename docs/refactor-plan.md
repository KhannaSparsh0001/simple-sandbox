# Refactor & Optimisation Plan (2 Phases)

> **Goal:** Re-optimise hot loops and split the biggest monolith files cleanly—**zero behavior changes**, **zero external dependencies**, keeping **`84/84` tests passing** at the end of each phase.
>
> **Scope:** 2 focused phases sized for Hydrogen (Medium).

---

## Phase 1 — Hot-Loop Optimisations & `docs/` Archive

**Goal:** Faster per-tick simulation at `10×`–`20×` speed + tidier `docs/` folder, without risking big UI merges.

1. **Cache Material IDs in `tools.js` & `critters.js` (`WeakMap`)**
   - **Files:** `src/behaviours/tools.js`, `src/behaviours/critters.js`
   - Replace repeated per-cell `reg.idOf(...)` calls inside `updateToolCell` and `updateCritterCell` with a `WeakMap(registry → ids)` cache (matching `reactions.js` and `Renderer.js`).

2. **Fast Dispatch for `reactions.js` Hot Loop**
   - **File:** `src/behaviours/reactions.js`
   - Replace the long sequential `if (m === ID.x)` dispatch in `updateMaterialCell` with a per-registry `handlerMap` / array lookup table (`ID → fn`) or cleanly grouped helper functions (`stepAstrophysics`, `stepFlora`, `stepNuclear`, `stepChemistry`) so common materials (like `sand`, `water`, `dirt`, `wall`) skip unrelated branches.

3. **Archive Completed Roadmaps**
   - **Folder:** `docs/archive/`
   - Move finished docs (`suggestions.md`, `roadmap-v2.md`, `roadmap-v3.md`, `v3-roadmap.md`, `v4.md`) into `docs/archive/`, leaving `docs/v5.md` and `docs/refactor-plan.md` at top level. Update any doc links in `README.md`.

4. **Verification**
   - Run `npm test` → confirm **84/84** pass.

---

## Phase 2 — Modular Split of `PlaygroundApp.js` & `presets.js`

**Goal:** Break the two largest monoliths into clean, easy-to-edit ES modules before starting `v5.md`.

1. **Extract Modals from `PlaygroundApp.js`**
   - **New folder:** `src/ui/modals/`
     - `presetModal.js` (`#presetModal` search, category filter, `Random`, card rendering)
     - `statsModal.js` (`#statsModal` KPIs, material bars, biosphere readout, Canvas 2D sparklines)
     - `customModal.js` (`#customModal` material & custom critter creation/editing/deletion)
     - `helpModal.js` (`#guideModal` category tabs + search filtering)
   - Keep `src/ui/PlaygroundApp.js` as a clean orchestrator wiring toolbar, canvas input, simulation loop, and modal instances.

2. **Split `presets.js` by Category**
   - **New folder:** `src/core/presets/`
     - `biosphere.js`, `space.js`, `circuits.js`, `physics.js`, `terrain.js`
     - `index.js` re-exporting `PRESETS`, `loadPreset`, and `generateProceduralTerrain` (keeping `src/core/presets.js` as a 2-line barrel re-export so existing imports and tests keep working untouched).

3. **Verification**
   - Update `README.md` project structure tree.
   - Run `npm test` → confirm **84/84** pass.

---

## Definition of Done

- All repeated `reg.idOf(...)` calls inside hot loops (`tools.js`, `critters.js`) are `WeakMap`-cached.
- `reactions.js` uses fast helper/table dispatch for common materials.
- `docs/archive/` holds completed v1–v4 docs; only active docs sit in `docs/`.
- `PlaygroundApp.js` modals live cleanly under `src/ui/modals/`.
- Presets are grouped under `src/core/presets/` with backwards-compatible exports.
- `npm test` passes **84/84** with zero regressions.
