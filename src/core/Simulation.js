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

    // 2. Thermal conduction (pairwise symmetric flux) and ambient relaxation.
    if (this.tick % 2 === 0) {
      for (let y = 0; y < w.height; y++) {
        for (let x = 0; x < w.width; x++) {
          const i = w.idx(x, y);
          const kA = reg.get(w.grid[i])?.thermalConductivity ?? 0.04;
          if (x + 1 < w.width) {
            const r = i + 1;
            const kB = reg.get(w.grid[r])?.thermalConductivity ?? 0.04;
            const flux = (w.heat[r] - w.heat[i]) * Math.min(kA, kB) * 0.25;
            w.heat[i] += flux;
            w.heat[r] -= flux;
          }
          if (y + 1 < w.height) {
            const d = i + w.width;
            const kB = reg.get(w.grid[d])?.thermalConductivity ?? 0.04;
            const flux = (w.heat[d] - w.heat[i]) * Math.min(kA, kB) * 0.25;
            w.heat[i] += flux;
            w.heat[d] -= flux;
          }
        }
      }
    }
    if (this.tick % 3 === 0) {
      for (let i = 0; i < w.size; i++) {
        w.heat[i] += (AMBIENT_TEMP - w.heat[i]) * 0.01;
      }
    }

    const leftToRight = (this.tick % 2) === 0;
    const co2Id = reg.idOf('co2');
    const portalId = reg.idOf('portal');
    const portals = [];
    for (let y = 0; y < w.height; y++) {
      for (let x = 0; x < w.width; x++) {
        if (w.grid[w.idx(x, y)] === portalId) {
          portals.push({ x, y });
        }
      }
    }

    // 3. Update special tools and devices.
    for (let y = 0; y < w.height; y++) {
      for (let k = 0; k < w.width; k++) {
        const x = leftToRight ? k : w.width - 1 - k;
        const i = w.idx(x, y);
        const m = w.grid[i];
        if (m !== EMPTY_ID && reg.get(m)?.class === 'tool') {
          updateToolCell(w, x, y, this.tick, this.rng, portals);
        }
      }
    }

    // 4a. Update falling/solid/liquid/organic/energy/heavy-gas cells bottom-up.
    for (let y = w.height - 1; y >= 0; y--) {
      for (let k = 0; k < w.width; k++) {
        const x = leftToRight ? k : w.width - 1 - k;
        const i = w.idx(x, y);
        const m = w.grid[i];
        if (m !== EMPTY_ID && !w.updated[i]) {
          const cls = reg.get(m)?.class;
          if (cls && (cls !== 'gas' || m === co2Id) && cls !== 'tool') {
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
        if (m !== EMPTY_ID && !w.updated[i] && reg.get(m)?.class === 'gas' && m !== co2Id) {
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
