import { EMPTY_ID } from '../materials/registry.js';

/**
 * Coarse 16x16 chunk macro-grid (e.g. 21x13 = 273 cells for 330x200)
 * storing aggregated mass, charge, air pressure/velocity, and force fields.
 */
export class MacroGrid {
  constructor(chunksX, chunksY, chunkSize = 16) {
    this.chunksX = chunksX;
    this.chunksY = chunksY;
    this.chunkSize = chunkSize;
    this.size = chunksX * chunksY;

    this.mass = new Float32Array(this.size);
    this.charge = new Float32Array(this.size);
    this.solidRatio = new Float32Array(this.size);
    this.pressure = new Float32Array(this.size);
    this.airVx = new Float32Array(this.size);
    this.airVy = new Float32Array(this.size);
    this.gx = new Float32Array(this.size);
    this.gy = new Float32Array(this.size);
    this.ex = new Float32Array(this.size);
    this.ey = new Float32Array(this.size);
  }

  idx(cx, cy) {
    return cy * this.chunksX + cx;
  }

  cellToChunk(x, y) {
    return (y >> 4) * this.chunksX + (x >> 4);
  }

  resetFields() {
    this.pressure.fill(0);
    this.airVx.fill(0);
    this.airVy.fill(0);
    this.gx.fill(0);
    this.gy.fill(0);
    this.ex.fill(0);
    this.ey.fill(0);
  }

  aggregateFromWorld(world) {
    this.mass.fill(0);
    this.charge.fill(0);
    this.solidRatio.fill(0);

    const reg = world.registry;
    const elecId = reg.idOf('electricity');
    const plasmaId = reg.idOf('plasma');
    const genId = reg.idOf('generator');
    const batId = reg.idOf('battery');
    const invChunkArea = 1 / (this.chunkSize * this.chunkSize);

    for (let y = 0; y < world.height; y++) {
      const cy = y >> 4;
      const rowOffset = cy * this.chunksX;
      for (let x = 0; x < world.width; x++) {
        const i = world.idx(x, y);
        const m = world.grid[i];
        if (m === EMPTY_ID) continue;
        const c = rowOffset + (x >> 4);
        const def = reg.get(m);
        if (!def) continue;

        this.mass[c] += def.density;
        if (def.class === 'solid' || def.class === 'tool') {
          this.solidRatio[c] += invChunkArea;
        }
        if (m === elecId || m === plasmaId || m === genId || m === batId) {
          this.charge[c] += 1;
        } else if (def.conductivity > 0 && world.state[i] >= 4) {
          this.charge[c] += 0.5;
        }
      }
    }
  }
}
