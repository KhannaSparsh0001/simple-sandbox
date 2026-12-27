export const Q_KINDS = {
  ELECTRON: 0,
  POSITRON: 1,
  PROTON: 2,
  NEUTRON: 3,
  PHOTON: 4,
  NEUTRINO: 5,
  QUARK: 6,
  MUON: 7,
};

export const Q_TRAIL_LEN = 32;

export const PARTICLE_DEFAULTS = {
  [Q_KINDS.ELECTRON]: { q: -1, m: 1, energyMeV: 0.511 },
  [Q_KINDS.POSITRON]: { q: 1, m: 1, energyMeV: 0.511 },
  [Q_KINDS.PROTON]: { q: 1, m: 18.36, energyMeV: 938.3 },
  [Q_KINDS.NEUTRON]: { q: 0, m: 18.39, energyMeV: 939.6 },
  [Q_KINDS.PHOTON]: { q: 0, m: 0, energyMeV: 1.5 },
  [Q_KINDS.NEUTRINO]: { q: 0, m: 0, energyMeV: 0.05 },
  [Q_KINDS.QUARK]: { q: 2 / 3, m: 4, energyMeV: 5 },
  [Q_KINDS.MUON]: { q: -1, m: 20.6, energyMeV: 105.7 },
};

/**
 * Structure-of-Arrays particle store for QuantumEngine.
 */
export class ParticleStore {
  constructor(capacity = 1500) {
    this.capacity = capacity;
    this.count = 0;
    this.aliveCount = 0;

    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.q = new Float32Array(capacity);
    this.m = new Float32Array(capacity);
    this.energyMeV = new Float32Array(capacity);
    this.spin = new Float32Array(capacity);
    this.life = new Float32Array(capacity);

    this.kind = new Uint8Array(capacity);
    this.alive = new Uint8Array(capacity);
    this.pairId = new Int32Array(capacity);
    this.pairId.fill(-1);
    this.nextPairId = 1;

    this._coulombEx = new Float32Array(capacity);
    this._coulombEy = new Float32Array(capacity);

    this.trailX = new Float32Array(capacity * Q_TRAIL_LEN);
    this.trailY = new Float32Array(capacity * Q_TRAIL_LEN);
    this.trailCount = new Uint8Array(capacity);
    this.trailHead = new Uint8Array(capacity);

    this.flashes = [];
    this.tick = 0;
  }

  clear() {
    this.alive.fill(0);
    this.pairId.fill(-1);
    this.nextPairId = 1;
    this.count = 0;
    this.aliveCount = 0;
    this.trailCount.fill(0);
    this.trailHead.fill(0);
    this.flashes.length = 0;
    this.tick = 0;
  }

  addParticle({
    x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    kind = Q_KINDS.ELECTRON,
    q = null,
    m = null,
    energyMeV = null,
    spin = 0.5,
    life = 1000,
    pairId = -1,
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
    const defs = PARTICLE_DEFAULTS[kind] || PARTICLE_DEFAULTS[Q_KINDS.ELECTRON];
    this.alive[idx] = 1;
    this.aliveCount++;
    this.x[idx] = x;
    this.y[idx] = y;
    this.vx[idx] = vx;
    this.vy[idx] = vy;
    this.kind[idx] = kind;
    this.q[idx] = q ?? defs.q;
    this.m[idx] = m ?? defs.m;
    this.energyMeV[idx] = energyMeV ?? defs.energyMeV;
    this.spin[idx] = spin;
    this.life[idx] = life;
    this.pairId[idx] = pairId;
    this.trailCount[idx] = 0;
    this.trailHead[idx] = 0;
    return idx;
  }

  removeParticle(i) {
    if (i < 0 || i >= this.count || !this.alive[i]) return;
    this.alive[i] = 0;
    this.aliveCount--;
    this.trailCount[i] = 0;
    while (this.count > 0 && !this.alive[this.count - 1]) {
      this.count--;
    }
  }

  recordTrail(i) {
    const base = i * Q_TRAIL_LEN;
    const head = this.trailHead[i];
    this.trailX[base + head] = this.x[i];
    this.trailY[base + head] = this.y[i];
    this.trailHead[i] = (head + 1) % Q_TRAIL_LEN;
    if (this.trailCount[i] < Q_TRAIL_LEN) this.trailCount[i]++;
  }

  serialize() {
    const particles = [];
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      particles.push({
        x: this.x[i],
        y: this.y[i],
        vx: this.vx[i],
        vy: this.vy[i],
        kind: this.kind[i],
        q: this.q[i],
        m: this.m[i],
        energyMeV: this.energyMeV[i],
        spin: this.spin[i],
        life: this.life[i],
        pairId: this.pairId[i],
      });
    }
    return { tick: this.tick, nextPairId: this.nextPairId, particles };
  }

  deserialize(data) {
    this.clear();
    if (!data) return;
    this.tick = Number.isFinite(data.tick) ? data.tick : 0;
    this.nextPairId = Number.isFinite(data.nextPairId) ? data.nextPairId : 1;
    if (Array.isArray(data.particles)) {
      for (const p of data.particles) this.addParticle(p);
    }
  }
}
