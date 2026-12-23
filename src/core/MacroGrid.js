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

  injectPressure(x, y, delta) {
    const c = this.cellToChunk(x, y);
    if (c >= 0 && c < this.size) {
      this.pressure[c] = Math.max(-25, Math.min(25, this.pressure[c] + delta));
    }
  }

  injectAirVelocity(x, y, dvx, dvy) {
    const c = this.cellToChunk(x, y);
    if (c >= 0 && c < this.size) {
      this.airVx[c] = Math.max(-8, Math.min(8, this.airVx[c] + dvx));
      this.airVy[c] = Math.max(-8, Math.min(8, this.airVy[c] + dvy));
    }
  }

  stepPressure() {
    const nx = this.chunksX;
    const ny = this.chunksY;

    // 1. Accelerate air velocity from pressure gradients, damped by solid obstacles.
    for (let cy = 0; cy < ny; cy++) {
      for (let cx = 0; cx < nx; cx++) {
        const c = cy * nx + cx;
        const open = Math.max(0.05, 1 - this.solidRatio[c] * 0.95);
        const pL = cx > 0 ? this.pressure[c - 1] : this.pressure[c];
        const pR = cx + 1 < nx ? this.pressure[c + 1] : this.pressure[c];
        const pU = cy > 0 ? this.pressure[c - nx] : this.pressure[c];
        const pD = cy + 1 < ny ? this.pressure[c + nx] : this.pressure[c];

        this.airVx[c] = (this.airVx[c] - (pR - pL) * 0.22) * 0.92 * open;
        this.airVy[c] = (this.airVy[c] - (pD - pU) * 0.22) * 0.92 * open;
      }
    }

    // 2. Update pressure from velocity divergence.
    for (let cy = 0; cy < ny; cy++) {
      for (let cx = 0; cx < nx; cx++) {
        const c = cy * nx + cx;
        const vxL = cx > 0 ? this.airVx[c - 1] : 0;
        const vxR = cx + 1 < nx ? this.airVx[c + 1] : 0;
        const vyU = cy > 0 ? this.airVy[c - nx] : 0;
        const vyD = cy + 1 < ny ? this.airVy[c + nx] : 0;

        const div = (vxR - vxL) + (vyD - vyU);
        this.pressure[c] = Math.max(-25, Math.min(25, (this.pressure[c] - div * 0.28) * 0.985));
      }
    }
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
