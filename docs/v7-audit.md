# v7 Audit — Simple Sandbox

**Date:** 2026-12-27  
**Branch / Commit:** `v7` (`9a56720`)  
**Health Check:** All `src/**/*.js` files pass `node --check` (**0 failures**) · `npm test`: **130 / 130** passing · Zero external dependencies.

---

## High Severity Bugs

1. **`Step` (`⏭`) button only steps Sandbox** — `src/ui/PlaygroundApp.js:1344-1349`
   - Calls `sim.step()` directly instead of `activeEngine.step(1)`.
   - Clicking `⏭` while paused in **Cosmos** or **Quantum** does nothing to the active engine (and silently advances the hidden Sandbox world).
2. **Sandbox `Switch` click-detection leaks into Cosmos & Quantum** — `src/ui/PlaygroundApp.js:927-964`
   - `pointerdown` scans `world.grid` for nearby `switch` cells *before* checking `activeEngine.id === 'cosmos' || activeEngine.id === 'quantum'`.
   - Clicking a coordinate in Cosmos/Quantum where a Switch exists in Sandbox silently toggles the hidden switch and swallows the click.
3. **Cosmos boundary box moves/shrinks with the camera** — `src/engines/cosmos/CosmosEngine.js:82-92`
   - `bounds` is recalculated from `this.renderer.camX / camY / zoom` every tick.
   - Zooming in squeezes planets inward into a smaller box, and panning drags invisible walls across the solar system.
   - **Fix:** Use fixed world-space bounds (not coupled to camera pan/zoom).

---

## Medium Severity Bugs & Gaps

4. **`Share link` (`#w=`) ignores Cosmos & Quantum** — `src/ui/PlaygroundApp.js:1886-1895`
   - Calls `encodeWorldShareHash(world)` (Sandbox-only) instead of encoding the active engine envelope.
5. **Canvas `Label`s leak across all three engines** — `src/ui/PlaygroundApp.js:374`
   - `world.labels` is shared globally, so labels placed in Sandbox appear over Cosmos and Quantum scenes (and vice versa).
   - **Fix:** Scope labels per engine (or store `engineId` on each label).
6. **`Reset view` (`⌖`) resets Cosmos zoom to `1.6` instead of `1.3`** — `src/ui/PlaygroundApp.js:2106-2113`
   - Re-clips the outer planets in `Solar System` (default zoom was updated to `1.3` in `CosmosRenderer` and `CosmosEngine.loadPreset`).
7. **Drag-erase doesn't work in Cosmos or Quantum** — `src/ui/PlaygroundApp.js` (`pointermove`)
   - Only `shapeMode === 'throw'` is forwarded on `pointermove`; dragging the `Erase Body` / `Eraser` tool only erases on initial click (`pointerdown`), even though both engines already implement `handlePointer('move', ...)`.
8. **`#reset` doesn't sync `music.setPaused(false)`** — `src/ui/PlaygroundApp.js:1463-1485`
   - Resetting while paused sets `paused = false` without restoring `MusicEngine` volume to active playback level.

---

## Low Severity / Technical Debt

9. **Monolithic files:**
   - `src/ui/PlaygroundApp.js` (**2,107 lines**) — mixes engine switching, pointer routing, rendering overlays, modals, and persistence. Consider splitting out `cosmosPointer.js` / `quantumPointer.js` and `tagsRenderer.js`.
   - `src/behaviours/reactions.js` (**1,834 lines**) — large single hot-loop file.
10. **`MusicEngine` cleanup** — `src/audio/musicEngine.js` never calls `this.ctx.close?.()` in `dispose()` (harmless for the app singleton, minor if ever reinstantiated).
11. **Untracked doc:** `docs/v7.md` is currently untracked in git.

---

## Product Polish & Coherence Plan (Next Focus — Zero New Features)

> *"The core software appears technically functional; the bigger problem is **product polish and coherence**. It would benefit less from adding features and more from simplification, visual hierarchy, responsive behavior, onboarding, and consistent engine interactions."*

### Phase 1 — Consistent Engine Interactions
Close bugs **#1–#8** above so every visible button behaves predictably across `Sandbox`, `Cosmos`, and `Quantum`:
- Route `Step (⏭)` to `activeEngine.step(1)`.
- Move Sandbox `Switch` click-detection after the `cosmos`/`quantum` early return.
- Switch Cosmos boundary containment to fixed world-space bounds (not camera `camX/camY/zoom`).
- Make `Share link` encode the active engine envelope.
- Scope canvas `Label`s per engine instead of sharing `world.labels` globally.
- Update `Reset view (⌖)` to restore Cosmos zoom to `1.3`.
- Forward `pointermove` for `Erase Body` / `Eraser` drag-erasing in Cosmos & Quantum.
- Sync `music.setPaused(false)` inside `#reset`.

### Phase 2 — Simplify Toolbar & Visual Hierarchy
Reduce cognitive load by organizing controls into **3 clean tiers**:
- **Primary bar (always visible):** Play/Pause, Step, Speed, Clear, **Engine** (`Sandbox · Cosmos · Quantum`), and **Presets**.
- **Contextual sub-bar:** Only controls that belong to the active engine (e.g., Brush/Tool/Gravity in Sandbox; Camera/Orbit/Inspect in Cosmos).
- **Overflow ("Lab" menu):** Tuck power-user tools (Split-Screen, Worker, Record, Physics modal, Timeline toggle, Custom Studio) out of the main bar.

### Phase 3 — Responsive Layout
- Add a collapsible sidebar toggle/drawer for narrow viewports and laptops.
- Prevent toolbar wrapping/overflow and keep the canvas centered and dominant across screen sizes.

### Phase 4 — First-Run Onboarding
- Add a lightweight, dismissible starter overlay on an empty canvas with **3 quick-pick cards**: *Living Terrarium* (Sandbox), *Solar System* (Cosmos), and *Particle Collider* (Quantum).
- Replace passive hints with brief contextual prompts that fade after first interaction.

### Phase 5 — Untangle `PlaygroundApp.js`
- Extract pointer routing (`cosmosPointer.js` / `quantumPointer.js`), cursor/tag overlay rendering (`tagsRenderer.js`), and toolbar visibility sync into focused modules so changes in one mode stop regressing another.
