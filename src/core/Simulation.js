import { AMBIENT_TEMP, EMPTY_ID } from '../materials/registry.js';
import { resolvePhaseTransition, updateMaterialCell } from '../behaviours/reactions.js';
import { updateToolCell } from '../behaviours/tools.js';

/**
 * Deterministic 6-step simulation tick pipeline:
 * 1. Apply queued user edits
 * 2. Update temperature relaxation
 * 3. Update special tools and devices
 * 4. Update material movement and reactions (bottom-up for non-gas, top-down for gas)
 * 5. Resolve phase transitions
 * (Step 6: Render is handled externally by Renderer)
 */
export class Simulation {
  constructor(world, rng = Math.random) {
    this.world = world;
    this.rng = rng;
    this.tick = 0;
    this.editQueue = [];
  }

  queueEdit(fn) {
    this.editQueue.push(fn);
  }

  step() {
    const w = this.world;
    const reg = w.registry;
    this.tick++;
    w.updated.fill(0);

    // 1. Apply queued user edits.
    while (this.editQueue.length > 0) {
      const edit = this.editQueue.shift();
      edit(w);
    }

    // 2. Ambient temperature relaxation.
    if (this.tick % 3 === 0) {
      for (let i = 0; i < w.size; i++) {
        w.heat[i] += (AMBIENT_TEMP - w.heat[i]) * 0.01;
      }
    }

    const leftToRight = (this.tick % 2) === 0;

    // 3. Update special tools and devices.
    for (let y = 0; y < w.height; y++) {
      for (let k = 0; k < w.width; k++) {
        const x = leftToRight ? k : w.width - 1 - k;
        const i = w.idx(x, y);
        const m = w.grid[i];
        if (m !== EMPTY_ID && reg.get(m)?.class === 'tool') {
          updateToolCell(w, x, y, this.tick, this.rng);
        }
      }
    }

    // 4a. Update falling/solid/liquid/organic/energy cells bottom-up.
    for (let y = w.height - 1; y >= 0; y--) {
      for (let k = 0; k < w.width; k++) {
        const x = leftToRight ? k : w.width - 1 - k;
        const i = w.idx(x, y);
        const m = w.grid[i];
        if (m !== EMPTY_ID && !w.updated[i]) {
          const cls = reg.get(m)?.class;
          if (cls && cls !== 'gas' && cls !== 'tool') {
            updateMaterialCell(w, x, y, this.rng);
          }
        }
      }
    }

    // 4b. Update rising gases top-down.
    for (let y = 0; y < w.height; y++) {
      for (let k = 0; k < w.width; k++) {
        const x = leftToRight ? k : w.width - 1 - k;
        const i = w.idx(x, y);
        const m = w.grid[i];
        if (m !== EMPTY_ID && !w.updated[i] && reg.get(m)?.class === 'gas') {
          updateMaterialCell(w, x, y, this.rng);
        }
      }
    }

    // 5. Resolve phase transitions.
    for (let i = 0; i < w.size; i++) {
      if (w.grid[i] !== EMPTY_ID) {
        resolvePhaseTransition(w, i, this.rng);
      }
    }
  }
}
