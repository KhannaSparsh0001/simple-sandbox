export const BODY_KINDS = {
  DUST: 0,
  ASTEROID: 1,
  PLANET: 2,
  GAS_GIANT: 3,
  STAR: 4,
  WHITE_DWARF: 5,
  NEUTRON_STAR: 6,
  BLACK_HOLE: 7,
  DARK_MATTER: 8,
};

export const TRAIL_LEN = 64;

/**
 * Structure-of-Arrays continuous N-body store for CosmosEngine.
 */
export class BodyStore {
  constructor(capacity = 2048) {
    this.capacity = capacity;
    this.count = 0; // highest allocated index + 1 (compacted on remove or scanned via alive)
    this.aliveCount = 0;

    this.x = new Float64Array(capacity);
    this.y = new Float64Array(capacity);
    this.vx = new Float64Array(capacity);
    this.vy = new Float64Array(capacity);
    this.ax = new Float64Array(capacity);
    this.ay = new Float64Array(capacity);
    this.mass = new Float64Array(capacity);
    this.radius = new Float64Array(capacity);
    this.temp = new Float64Array(capacity);
    this.lum = new Float64Array(capacity);
    this.fuel = new Float64Array(capacity);
    this.age = new Float64Array(capacity);
    this.spin = new Float64Array(capacity);

    this.kind = new Uint8Array(capacity);
    this.alive = new Uint8Array(capacity);

    this.trailX = new Float32Array(capacity * TRAIL_LEN);
    this.trailY = new Float32Array(capacity * TRAIL_LEN);
    this.trailCount = new Uint8Array(capacity);
    this.trailHead = new Uint8Array(capacity);

    this.ripples = [];
    this.tick = 0;
  }

  clear() {
    this.alive.fill(0);
    this.count = 0;
    this.aliveCount = 0;
    this.trailCount.fill(0);
    this.trailHead.fill(0);
    this.ripples.length = 0;
    this.tick = 0;
  }

  addBody({
    x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    mass = 1,
    radius = 1,
    temp = 200,
    lum = 0,
    fuel = 0,
    age = 0,
    spin = 0,
    kind = BODY_KINDS.PLANET,
  } = {}) {
    let idx = -1;
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      if (this.count >= this.capacity) return -1;
      idx = this.count++;
    }
    this.alive[idx] = 1;
    this.aliveCount++;
    this.x[idx] = x;
    this.y[idx] = y;
    this.vx[idx] = vx;
    this.vy[idx] = vy;
    this.ax[idx] = 0;
    this.ay[idx] = 0;
    this.mass[idx] = mass;
    this.radius[idx] = radius;
    this.temp[idx] = temp;
    this.lum[idx] = lum;
    this.fuel[idx] = fuel;
    this.age[idx] = age;
    this.spin[idx] = spin;
    this.kind[idx] = kind;
    this.trailCount[idx] = 0;
    this.trailHead[idx] = 0;
    this._accelDirty = true;
    return idx;
  }

  removeBody(i) {
    if (i < 0 || i >= this.count || !this.alive[i]) return;
    this.alive[i] = 0;
    this.aliveCount--;
    this.trailCount[i] = 0;
    this._accelDirty = true;
    while (this.count > 0 && !this.alive[this.count - 1]) {
      this.count--;
    }
  }

  recordTrail(i) {
    if (this.kind[i] === BODY_KINDS.DUST) return;
    const base = i * TRAIL_LEN;
    const head = this.trailHead[i];
    this.trailX[base + head] = this.x[i];
    this.trailY[base + head] = this.y[i];
    this.trailHead[i] = (head + 1) % TRAIL_LEN;
    if (this.trailCount[i] < TRAIL_LEN) this.trailCount[i]++;
  }

  totalEnergy(G = 1, eps = 0.5) {
    const eps2 = eps * eps;
    let ke = 0;
    let pe = 0;
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      const mi = this.mass[i];
      ke += 0.5 * mi * (this.vx[i] * this.vx[i] + this.vy[i] * this.vy[i]);
      for (let j = i + 1; j < this.count; j++) {
        if (!this.alive[j]) continue;
        const dx = this.x[j] - this.x[i];
        const dy = this.y[j] - this.y[i];
        const r = Math.sqrt(dx * dx + dy * dy + eps2);
        pe -= (G * mi * this.mass[j]) / r;
      }
    }
    return ke + pe;
  }

  totalMomentum() {
    let px = 0;
    let py = 0;
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      px += this.mass[i] * this.vx[i];
      py += this.mass[i] * this.vy[i];
    }
    return { px, py };
  }

  totalAngularMomentum() {
    let L = 0;
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      L += this.mass[i] * (this.x[i] * this.vy[i] - this.y[i] * this.vx[i]);
    }
    return L;
  }

  serialize() {
    const bodies = [];
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      bodies.push({
        x: this.x[i],
        y: this.y[i],
        vx: this.vx[i],
        vy: this.vy[i],
        mass: this.mass[i],
        radius: this.radius[i],
        temp: this.temp[i],
        lum: this.lum[i],
        fuel: this.fuel[i],
        age: this.age[i],
        spin: this.spin[i],
        kind: this.kind[i],
      });
    }
    return {
      tick: this.tick,
      bodies,
      ripples: this.ripples.map((r) => ({ ...r })),
    };
  }

  deserialize(data) {
    this.clear();
    if (!data) return;
    this.tick = Number.isFinite(data.tick) ? data.tick : 0;
    if (Array.isArray(data.bodies)) {
      for (const b of data.bodies) {
        this.addBody(b);
      }
    }
    if (Array.isArray(data.ripples)) {
      this.ripples = data.ripples.map((r) => ({ ...r }));
    }
  }
}
