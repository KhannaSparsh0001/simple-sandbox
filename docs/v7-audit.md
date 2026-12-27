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
