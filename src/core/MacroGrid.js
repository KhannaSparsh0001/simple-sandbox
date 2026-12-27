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
    this.dmMass = new Float32Array(this.size);
    this.permR = new Float32Array(this.size);
    this.permD = new Float32Array(this.size);
    this.permR.fill(1);
    this.permD.fill(1);
    this.attractors = [];
    this.ripples = [];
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
    this.mass.fill(0);
    this.charge.fill(0);
    this.solidRatio.fill(0);
    this.dmMass.fill(0);
    this.attractors.length = 0;
    this.ripples.length = 0;
  }

  addRipple(x, y, maxR = 48, amp = 1) {
    if (this.ripples.length >= 12) this.ripples.shift();
    this.ripples.push({ x, y, r: 2, maxR, amp });
  }

  stepRipples() {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].r += 1.5;
      if (this.ripples[i].r > this.ripples[i].maxR) {
        this.ripples.splice(i, 1);
      }
    }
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

    // 1. Accelerate air velocity from face-permeable pressure gradients, damped by solid obstacles.
    for (let cy = 0; cy < ny; cy++) {
      for (let cx = 0; cx < nx; cx++) {
        const c = cy * nx + cx;
        const open = Math.max(0.05, 1 - this.solidRatio[c] * 0.95);
        const permL = cx > 0 ? this.permR[c - 1] : 0;
        const permR = cx + 1 < nx ? this.permR[c] : 0;
        const permU = cy > 0 ? this.permD[c - nx] : 0;
        const permD = cy + 1 < ny ? this.permD[c] : 0;
        const pC = this.pressure[c];
        const pL = cx > 0 ? this.pressure[c - 1] : pC;
        const pR = cx + 1 < nx ? this.pressure[c + 1] : pC;
        const pU = cy > 0 ? this.pressure[c - nx] : pC;
        const pD = cy + 1 < ny ? this.pressure[c + nx] : pC;
        const gradX = (pR - pC) * permR + (pC - pL) * permL;
        const gradY = (pD - pC) * permD + (pC - pU) * permU;

        this.airVx[c] = (this.airVx[c] - gradX * 0.22) * 0.92 * open;
        this.airVy[c] = (this.airVy[c] - gradY * 0.22) * 0.92 * open;
      }
    }

    // 2. Update pressure from face-permeable velocity divergence.
    for (let cy = 0; cy < ny; cy++) {
      for (let cx = 0; cx < nx; cx++) {
        const c = cy * nx + cx;
        const vxL = cx > 0 ? this.airVx[c - 1] * this.permR[c - 1] : 0;
        const vxR = cx + 1 < nx ? this.airVx[c + 1] * this.permR[c] : 0;
        const vyU = cy > 0 ? this.airVy[c - nx] * this.permD[c - nx] : 0;
        const vyD = cy + 1 < ny ? this.airVy[c + nx] * this.permD[c] : 0;

        const div = (vxR - vxL) + (vyD - vyU);
        this.pressure[c] = Math.max(-25, Math.min(25, (this.pressure[c] - div * 0.28) * 0.985));
      }
    }
  }

  aggregateFromWorld(world) {
    this.mass.fill(0);
    this.charge.fill(0);
    this.solidRatio.fill(0);
    this.dmMass.fill(0);
    this.attractors = [];

    const reg = world.registry;
    const elecId = reg.idOf('electricity');
    const plasmaId = reg.idOf('plasma');
    const genId = reg.idOf('generator');
    const batId = reg.idOf('battery');
    const magId = reg.idOf('magnet');
    const nsId = reg.idOf('neutronstar');
    const wdId = reg.idOf('whitedwarf');
    const bhId = reg.idOf('blackhole');
    const whId = reg.idOf('whitehole');
    const dmId = reg.idOf('darkmatter');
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

        const cellMass = m === bhId ? 20000 : m === whId ? -15000 : m === dmId ? 1600 : def.density;
        this.mass[c] += cellMass;
        if (m === dmId) this.dmMass[c] += 1600;
        if ((m === bhId || m === whId || m === nsId || m === wdId) && this.attractors.length < 32) {
          this.attractors.push({ x, y, mass: cellMass });
        }
        if (def.class === 'solid' || def.class === 'tool') {
          this.solidRatio[c] += invChunkArea;
        }
        if (m === elecId || m === plasmaId || m === genId || m === batId || m === magId || m === nsId) {
          this.charge[c] += m === nsId ? 25 : m === magId ? 1.5 : 1;
        } else if (def.conductivity > 0 && world.state[i] >= 4) {
          this.charge[c] += 0.5;
        }
      }
    }

    // Compute 4-edge chunk face permeability so sealed 1px solid/tool walls block pressure
    this.permR.fill(1);
    this.permD.fill(1);
    const isBarrier = (x, y) => {
      const m = world.grid[world.idx(x, y)];
      if (m === EMPTY_ID) return false;
      const cls = reg.get(m)?.class;
      return cls === 'solid' || cls === 'tool';
    };
    for (let cy = 0; cy < this.chunksY; cy++) {
      const y0 = cy * this.chunkSize;
      const y1 = Math.min(world.height, y0 + this.chunkSize);
      for (let cx = 0; cx < this.chunksX; cx++) {
        const c = cy * this.chunksX + cx;
        const x0 = cx * this.chunkSize;
        const x1 = Math.min(world.width, x0 + this.chunkSize);
        if (cx + 1 < this.chunksX && x1 < world.width) {
          let blocked = 0;
          const rows = y1 - y0;
          for (let y = y0; y < y1; y++) {
            if (isBarrier(x1 - 1, y) || isBarrier(x1, y)) blocked++;
          }
          this.permR[c] = rows > 0 ? Math.max(0, 1 - blocked / rows) : 1;
        }
        if (cy + 1 < this.chunksY && y1 < world.height) {
          let blocked = 0;
          const cols = x1 - x0;
          for (let x = x0; x < x1; x++) {
            if (isBarrier(x, y1 - 1) || isBarrier(x, y1)) blocked++;
          }
          this.permD[c] = cols > 0 ? Math.max(0, 1 - blocked / cols) : 1;
        }
      }
    }
  }

  /**
   * Compute inverse-square self-gravity acceleration (gx, gy) per chunk
   * from chunk masses, with softening and subtle orbital swirl.
   */
  stepSelfGravity(strength = 1) {
    this.gx.fill(0);
    this.gy.fill(0);
    const scale = 0.00022 * strength;

    for (let cy = 0; cy < this.chunksY; cy++) {
      for (let cx = 0; cx < this.chunksX; cx++) {
        const c = cy * this.chunksX + cx;
        let ax = 0;
        let ay = 0;

        for (let oy = 0; oy < this.chunksY; oy++) {
          for (let ox = 0; ox < this.chunksX; ox++) {
            const o = oy * this.chunksX + ox;
            if (o === c) continue;
            const m = this.mass[o];
            if (m === 0) continue;

            const dx = ox - cx;
            const dy = oy - cy;
            const d2 = dx * dx + dy * dy + 1.5;
            const invD = 1 / Math.sqrt(d2);
            const f = (m * scale) / d2;

            // Radial attraction + slight tangential curl for accretion swirl
            ax += (dx * invD - dy * invD * 0.14) * f;
            ay += (dy * invD + dx * invD * 0.14) * f;
          }
        }

        this.gx[c] = ax;
        this.gy[c] = ay;
      }
    }
  }

  /**
   * Compute coarse electric/magnetic field vectors (ex, ey) per chunk
   * from chunk charge (Electricity, Plasma, Generator, Battery, Magnet).
   */
  stepEM(strength = 1) {
    this.ex.fill(0);
    this.ey.fill(0);
    const scale = 0.08 * strength;

    for (let cy = 0; cy < this.chunksY; cy++) {
      for (let cx = 0; cx < this.chunksX; cx++) {
        const c = cy * this.chunksX + cx;
        let fx = 0;
        let fy = 0;

        for (let oy = 0; oy < this.chunksY; oy++) {
          for (let ox = 0; ox < this.chunksX; ox++) {
            const o = oy * this.chunksX + ox;
            if (o === c) continue;
            const q = this.charge[o];
            if (q <= 0) continue;

            const dx = ox - cx;
            const dy = oy - cy;
            const d2 = dx * dx + dy * dy + 1.2;
            const invD = 1 / Math.sqrt(d2);
            const f = (q * scale) / d2;

            // Attractive/deflecting EM + Lorentz curl
            fx += (dx * invD - dy * invD * 0.25) * f;
            fy += (dy * invD + dx * invD * 0.25) * f;
          }
        }

        this.ex[c] = fx;
        this.ey[c] = fy;
      }
    }
  }

  exportSnapshot() {
    return {
      mass: this.mass.slice(),
      charge: this.charge.slice(),
      solidRatio: this.solidRatio.slice(),
      pressure: this.pressure.slice(),
      airVx: this.airVx.slice(),
      airVy: this.airVy.slice(),
      gx: this.gx.slice(),
      gy: this.gy.slice(),
      ex: this.ex.slice(),
      ey: this.ey.slice(),
      dmMass: this.dmMass.slice(),
      ripples: this.ripples.map((r) => ({ ...r })),
      attractors: this.attractors.map((a) => ({ ...a })),
    };
  }

  importSnapshot(snap) {
    if (!snap) return;
    if (snap.mass) this.mass.set(snap.mass);
    if (snap.charge) this.charge.set(snap.charge);
    if (snap.solidRatio) this.solidRatio.set(snap.solidRatio);
    if (snap.pressure) this.pressure.set(snap.pressure);
    if (snap.airVx) this.airVx.set(snap.airVx);
    if (snap.airVy) this.airVy.set(snap.airVy);
    if (snap.gx) this.gx.set(snap.gx);
    if (snap.gy) this.gy.set(snap.gy);
    if (snap.ex) this.ex.set(snap.ex);
    if (snap.ey) this.ey.set(snap.ey);
    if (snap.dmMass) this.dmMass.set(snap.dmMass);
    this.ripples = Array.isArray(snap.ripples) ? snap.ripples.map((r) => ({ ...r })) : [];
    this.attractors = Array.isArray(snap.attractors) ? snap.attractors.map((a) => ({ ...a })) : [];
  }
}
