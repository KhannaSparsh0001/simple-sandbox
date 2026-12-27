import { BODY_KINDS } from './BodyStore.js';

const MAX_NODES = 16384;
const MAX_DEPTH = 24;
const TRAVERSAL_STACK = new Int32Array(512);

/**
 * Pooled, zero-GC 2D Barnes-Hut quadtree for O(N log N) gravitational acceleration.
 */
export class BarnesHutTree {
  constructor(maxNodes = MAX_NODES) {
    this.maxNodes = maxNodes;
    this.nodeCount = 0;

    this.cx = new Float64Array(maxNodes);
    this.cy = new Float64Array(maxNodes);
    this.half = new Float64Array(maxNodes);
    this.mass = new Float64Array(maxNodes);
    this.comX = new Float64Array(maxNodes);
    this.comY = new Float64Array(maxNodes);
    this.bodyIdx = new Int32Array(maxNodes);
    this.nw = new Int32Array(maxNodes);
    this.ne = new Int32Array(maxNodes);
    this.sw = new Int32Array(maxNodes);
    this.se = new Int32Array(maxNodes);
  }

  _allocNode(cx, cy, half) {
    if (this.nodeCount >= this.maxNodes) return -1;
    const id = this.nodeCount++;
    this.cx[id] = cx;
    this.cy[id] = cy;
    this.half[id] = half;
    this.mass[id] = 0;
    this.comX[id] = 0;
    this.comY[id] = 0;
    this.bodyIdx[id] = -1;
    this.nw[id] = -1;
    this.ne[id] = -1;
    this.sw[id] = -1;
    this.se[id] = -1;
    return id;
  }

  _childSlot(nodeId, bx, by) {
    const east = bx >= this.cx[nodeId];
    const south = by >= this.cy[nodeId];
    if (!south && !east) return 'nw';
    if (!south && east) return 'ne';
    if (south && !east) return 'sw';
    return 'se';
  }

  _getOrCreateChild(nodeId, slot) {
    let child = this[slot][nodeId];
    if (child !== -1) return child;
    const h = this.half[nodeId] * 0.5;
    const ox = (slot === 'ne' || slot === 'se') ? h : -h;
    const oy = (slot === 'sw' || slot === 'se') ? h : -h;
    child = this._allocNode(this.cx[nodeId] + ox, this.cy[nodeId] + oy, h);
    this[slot][nodeId] = child;
    return child;
  }

  _insert(nodeId, store, idx, depth = 0) {
    const m = store.mass[idx];
    const bx = store.x[idx];
    const by = store.y[idx];

    if (this.mass[nodeId] === 0 && this.bodyIdx[nodeId] === -1 && this.nw[nodeId] === -1 && this.ne[nodeId] === -1 && this.sw[nodeId] === -1 && this.se[nodeId] === -1) {
      this.bodyIdx[nodeId] = idx;
      this.mass[nodeId] = m;
      this.comX[nodeId] = bx;
      this.comY[nodeId] = by;
      return;
    }

    const totalM = this.mass[nodeId] + m;
    if (totalM > 0) {
      this.comX[nodeId] = (this.comX[nodeId] * this.mass[nodeId] + bx * m) / totalM;
      this.comY[nodeId] = (this.comY[nodeId] * this.mass[nodeId] + by * m) / totalM;
    }
    this.mass[nodeId] = totalM;

    if (depth >= MAX_DEPTH) {
      this.bodyIdx[nodeId] = -2;
      return;
    }

    if (this.bodyIdx[nodeId] >= 0) {
      const existing = this.bodyIdx[nodeId];
      this.bodyIdx[nodeId] = -2;
      const eSlot = this._childSlot(nodeId, store.x[existing], store.y[existing]);
      const eChild = this._getOrCreateChild(nodeId, eSlot);
      if (eChild !== -1) this._insert(eChild, store, existing, depth + 1);
    }

    const slot = this._childSlot(nodeId, bx, by);
    const child = this._getOrCreateChild(nodeId, slot);
    if (child !== -1) this._insert(child, store, idx, depth + 1);
  }

  build(store) {
    this.nodeCount = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let any = false;

    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      any = true;
      const x = store.x[i];
      const y = store.y[i];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (!any) return -1;

    const span = Math.max(maxX - minX, maxY - minY, 2);
    const root = this._allocNode((minX + maxX) * 0.5, (minY + maxY) * 0.5, span * 0.55);
    for (let i = 0; i < store.count; i++) {
      if (store.alive[i]) this._insert(root, store, i, 0);
    }
    return root;
  }

  _traverseAccel(px, py, G = 1, eps = 0.5, theta = 0.6, skipIdx = -1) {
    if (this.nodeCount === 0) {
      this._ax = 0;
      this._ay = 0;
      return;
    }
    const eps2 = eps * eps;
    const theta2 = theta * theta;
    let ax = 0;
    let ay = 0;
    let sp = 0;
    TRAVERSAL_STACK[sp++] = 0;

    while (sp > 0) {
      const node = TRAVERSAL_STACK[--sp];
      const m = this.mass[node];
      if (m === 0) continue;

      const b = this.bodyIdx[node];
      if (b >= 0) {
        if (b === skipIdx) continue;
        const dx = this.comX[node] - px;
        const dy = this.comY[node] - py;
        const d2 = dx * dx + dy * dy + eps2;
        const invD3 = 1 / (d2 * Math.sqrt(d2));
        ax += dx * invD3 * G * m;
        ay += dy * invD3 * G * m;
        continue;
      }

      const dx = this.comX[node] - px;
      const dy = this.comY[node] - py;
      const dist2 = dx * dx + dy * dy;
      const size = this.half[node] * 2;
      if (b === -1 || (dist2 > 0 && (size * size) / dist2 < theta2)) {
        const d2 = dist2 + eps2;
        const invD3 = 1 / (d2 * Math.sqrt(d2));
        ax += dx * invD3 * G * m;
        ay += dy * invD3 * G * m;
        continue;
      }

      if (this.nw[node] !== -1 && sp < TRAVERSAL_STACK.length) TRAVERSAL_STACK[sp++] = this.nw[node];
      if (this.ne[node] !== -1 && sp < TRAVERSAL_STACK.length) TRAVERSAL_STACK[sp++] = this.ne[node];
      if (this.sw[node] !== -1 && sp < TRAVERSAL_STACK.length) TRAVERSAL_STACK[sp++] = this.sw[node];
      if (this.se[node] !== -1 && sp < TRAVERSAL_STACK.length) TRAVERSAL_STACK[sp++] = this.se[node];
    }

    this._ax = ax;
    this._ay = ay;
  }

  computeAccelAt(px, py, G = 1, eps = 0.5, theta = 0.6, skipIdx = -1) {
    this._traverseAccel(px, py, G, eps, theta, skipIdx);
    return { ax: this._ax, ay: this._ay };
  }

  computeAccelForBody(store, idx, G = 1, eps = 0.5, theta = 0.6) {
    this._traverseAccel(store.x[idx], store.y[idx], G, eps, theta, idx);
    store.ax[idx] = this._ax;
    store.ay[idx] = this._ay;
  }
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Spawn a rotating spiral galaxy + collisionless Dark Matter halo
 * with circular velocities v(r) = sqrt(G * M(<r) / r) from true enclosed mass.
 */
export function spawnGalaxy(store, {
  cx = 0,
  cy = 0,
  radius = 110,
  starCount = 320,
  dmCount = 160,
  coreMass = 600,
  diskMass = 320,
  dmMass = 900,
  G = 1,
  arms = 2,
  seed = 42,
} = {}) {
  const rng = mulberry32(seed);
  const spawned = [];

  const coreIdx = store.addBody({
    x: cx,
    y: cy,
    vx: 0,
    vy: 0,
    mass: coreMass,
    radius: 2.2,
    temp: 0,
    kind: BODY_KINDS.BLACK_HOLE,
  });
  if (coreIdx !== -1) spawned.push({ idx: coreIdx, r: 0 });

  const perStarM = starCount > 0 ? diskMass / starCount : 1;
  for (let s = 0; s < starCount; s++) {
    const arm = s % arms;
    const frac = (s + 0.5) / starCount;
    const r = 4 + Math.pow(frac, 0.75) * (radius - 4);
    const theta = (arm * Math.PI * 2) / arms + r * 0.055 + (rng() - 0.5) * 0.45;
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    const isStar = s % 5 === 0;
    const idx = store.addBody({
      x,
      y,
      mass: perStarM,
      radius: isStar ? 0.85 : 0.45,
      temp: isStar ? 5600 : 180,
      lum: isStar ? 1 : 0,
      fuel: isStar ? 100 : 0,
      kind: isStar ? BODY_KINDS.STAR : BODY_KINDS.DUST,
    });
    if (idx !== -1) spawned.push({ idx, r });
  }

  const perDmM = dmCount > 0 ? dmMass / dmCount : 1;
  for (let d = 0; d < dmCount; d++) {
    const r = 6 + rng() * radius * 1.15;
    const theta = rng() * Math.PI * 2;
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    const idx = store.addBody({
      x,
      y,
      mass: perDmM,
      radius: 1.2,
      temp: 0,
      kind: BODY_KINDS.DARK_MATTER,
    });
    if (idx !== -1) spawned.push({ idx, r });
  }

  // Sort by galactocentric radius to compute true enclosed mass M(<r)
  spawned.sort((a, b) => a.r - b.r);
  let enclosed = 0;
  for (let k = 0; k < spawned.length; k++) {
    const { idx, r } = spawned[k];
    enclosed += store.mass[idx];
    if (r < 1) continue;
    const dx = store.x[idx] - cx;
    const dy = store.y[idx] - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) continue;
    const v = Math.sqrt((G * enclosed) / dist);
    store.vx[idx] = (-dy / dist) * v;
    store.vy[idx] = (dx / dist) * v;
  }

  return spawned.length;
}
