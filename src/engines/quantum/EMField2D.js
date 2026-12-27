/**
 * Coarse 64x40 signed Electric (Ex, Ey) and out-of-plane Magnetic (Bz) field grid
 * plus static collider structures (magnets, RF cavities, plates, barriers, detectors).
 */
export class EMField2D {
  constructor(gx = 64, gy = 40, worldW = 330, worldH = 200) {
    this.gx = gx;
    this.gy = gy;
    this.worldW = worldW;
    this.worldH = worldH;
    this.size = gx * gy;

    this.Ex = new Float32Array(this.size);
    this.Ey = new Float32Array(this.size);
    this.Bz = new Float32Array(this.size);

    this.uniformEx = 0;
    this.uniformEy = 0;
    this.uniformBz = 0;

    this.elements = []; // { type: 'dipoleMagnet'|'parallelPlate'|'rfCavity'|'barrierWall'|'detectorRing'|'target', ... }
  }

  clear() {
    this.Ex.fill(0);
    this.Ey.fill(0);
    this.Bz.fill(0);
    this.uniformEx = 0;
    this.uniformEy = 0;
    this.uniformBz = 0;
    this.elements.length = 0;
  }

  addElement(el) {
    this.elements.push({ ...el });
    this.rebuildStaticFields();
  }

  rebuildStaticFields() {
    this.Ex.fill(this.uniformEx);
    this.Ey.fill(this.uniformEy);
    this.Bz.fill(this.uniformBz);

    const cellW = this.worldW / this.gx;
    const cellH = this.worldH / this.gy;

    for (let gy = 0; gy < this.gy; gy++) {
      const wy = (gy + 0.5) * cellH;
      for (let gx = 0; gx < this.gx; gx++) {
        const wx = (gx + 0.5) * cellW;
        const c = gy * this.gx + gx;

        for (let k = 0; k < this.elements.length; k++) {
          const el = this.elements[k];
          if (el.type === 'dipoleMagnet' || el.type === 'solenoidRing') {
            const dx = wx - el.x;
            const dy = wy - el.y;
            const r = el.r ?? 24;
            if (dx * dx + dy * dy <= r * r) {
              this.Bz[c] += el.bz ?? 1.2;
            }
          } else if (el.type === 'parallelPlate') {
            const hw = (el.w ?? 60) * 0.5;
            const hh = (el.h ?? 30) * 0.5;
            if (Math.abs(wx - el.x) <= hw && Math.abs(wy - el.y) <= hh) {
              this.Ex[c] += el.ex ?? 0;
              this.Ey[c] += el.ey ?? 0;
            }
          } else if (el.type === 'rfCavity') {
            const hw = (el.w ?? 16) * 0.5;
            const hh = (el.h ?? 16) * 0.5;
            if (Math.abs(wx - el.x) <= hw && Math.abs(wy - el.y) <= hh) {
              this.Ex[c] += el.ex ?? 0.35;
              this.Ey[c] += el.ey ?? 0;
            }
          }
        }
      }
    }
  }

  sampleAt(wx, wy) {
    const fx = Math.max(0, Math.min(this.gx - 1.001, (wx / this.worldW) * this.gx - 0.5));
    const fy = Math.max(0, Math.min(this.gy - 1.001, (wy / this.worldH) * this.gy - 0.5));
    const x0 = fx | 0;
    const y0 = fy | 0;
    const x1 = Math.min(this.gx - 1, x0 + 1);
    const y1 = Math.min(this.gy - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;

    const i00 = y0 * this.gx + x0;
    const i10 = y0 * this.gx + x1;
    const i01 = y1 * this.gx + x0;
    const i11 = y1 * this.gx + x1;

    const w00 = (1 - tx) * (1 - ty);
    const w10 = tx * (1 - ty);
    const w01 = (1 - tx) * ty;
    const w11 = tx * ty;

    return {
      ex: this.Ex[i00] * w00 + this.Ex[i10] * w10 + this.Ex[i01] * w01 + this.Ex[i11] * w11,
      ey: this.Ey[i00] * w00 + this.Ey[i10] * w10 + this.Ey[i01] * w01 + this.Ey[i11] * w11,
      bz: this.Bz[i00] * w00 + this.Bz[i10] * w10 + this.Bz[i01] * w01 + this.Bz[i11] * w11,
    };
  }

  serialize() {
    return {
      uniformEx: this.uniformEx,
      uniformEy: this.uniformEy,
      uniformBz: this.uniformBz,
      elements: this.elements.map((e) => ({ ...e })),
    };
  }

  deserialize(data) {
    this.clear();
    if (!data) return;
    this.uniformEx = data.uniformEx ?? 0;
    this.uniformEy = data.uniformEy ?? 0;
    this.uniformBz = data.uniformBz ?? 0;
    if (Array.isArray(data.elements)) {
      this.elements = data.elements.map((e) => ({ ...e }));
    }
    this.rebuildStaticFields();
  }
}
