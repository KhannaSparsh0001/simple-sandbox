import { BODY_KINDS } from './BodyStore.js';
import { BarnesHutTree } from './barnesHut.js';
import { stepHubbleExpansion, stepRocheDisruption, stepStellarEvolution } from './stellar.js';

const SHARED_TREE = new BarnesHutTree();
const DIRECT_THRESHOLD = 128;

/**
 * Compute softened Newtonian gravitational acceleration (ax, ay) at arbitrary point (px, py),
 * optionally excluding body index `skipIdx`.
 */
export function computeAccelAt(store, px, py, G = 1, eps = 0.5, skipIdx = -1) {
  const eps2 = eps * eps;
  let ax = 0;
  let ay = 0;
  for (let j = 0; j < store.count; j++) {
    if (j === skipIdx || !store.alive[j]) continue;
    const dx = store.x[j] - px;
    const dy = store.y[j] - py;
    const d2 = dx * dx + dy * dy + eps2;
    const invD = 1 / Math.sqrt(d2);
    const f = (G * store.mass[j]) / d2;
    ax += dx * invD * f;
    ay += dy * invD * f;
  }
  return { ax, ay };
}

/**
 * Recompute gravitational acceleration for all alive bodies.
 * Uses exact symmetric pair summation for <= 128 bodies and Barnes-Hut O(N log N) above.
 */
export function computeAccel(store, G = 1, eps = 0.5, { forceDirect = false, theta = 0.6 } = {}) {
  for (let i = 0; i < store.count; i++) {
    store.ax[i] = 0;
    store.ay[i] = 0;
  }

  if (!forceDirect && store.aliveCount > DIRECT_THRESHOLD) {
    SHARED_TREE.build(store);
    for (let i = 0; i < store.count; i++) {
      if (store.alive[i]) SHARED_TREE.computeAccelForBody(store, i, G, eps, theta);
    }
    return;
  }

  const eps2 = eps * eps;
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i]) continue;
    const xi = store.x[i];
    const yi = store.y[i];
    const mi = store.mass[i];
    for (let j = i + 1; j < store.count; j++) {
      if (!store.alive[j]) continue;
      const dx = store.x[j] - xi;
      const dy = store.y[j] - yi;
      const d2 = dx * dx + dy * dy + eps2;
      const invD3 = 1 / (d2 * Math.sqrt(d2));
      const fx = dx * invD3 * G;
      const fy = dy * invD3 * G;
      const mj = store.mass[j];
      store.ax[i] += fx * mj;
      store.ay[i] += fy * mj;
      store.ax[j] -= fx * mi;
      store.ay[j] -= fy * mi;
    }
  }
}

/**
 * Resolve inelastic collisions / mergers for non-DarkMatter bodies,
 * conserving total mass and linear momentum exactly.
 */
export function resolveMergers(store) {
  let merged = false;
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i] || store.kind[i] === BODY_KINDS.DARK_MATTER) continue;
    for (let j = i + 1; j < store.count; j++) {
      if (!store.alive[j] || store.kind[j] === BODY_KINDS.DARK_MATTER) continue;
      const rSum = store.radius[i] + store.radius[j];
      const dx = store.x[j] - store.x[i];
      if (dx > rSum || dx < -rSum) continue;
      const dy = store.y[j] - store.y[i];
      if (dy > rSum || dy < -rSum) continue;
      if (dx * dx + dy * dy >= rSum * rSum) continue;

      const keep = store.mass[i] >= store.mass[j] ? i : j;
      const absorb = keep === i ? j : i;
      const m1 = store.mass[keep];
      const m2 = store.mass[absorb];
      const totalM = m1 + m2;
      if (totalM <= 0) continue;

      store.x[keep] = (store.x[keep] * m1 + store.x[absorb] * m2) / totalM;
      store.y[keep] = (store.y[keep] * m1 + store.y[absorb] * m2) / totalM;
      store.vx[keep] = (store.vx[keep] * m1 + store.vx[absorb] * m2) / totalM;
      store.vy[keep] = (store.vy[keep] * m1 + store.vy[absorb] * m2) / totalM;
      store.mass[keep] = totalM;
      store.radius[keep] = Math.max(store.radius[keep], Math.cbrt(Math.pow(store.radius[keep], 3) + Math.pow(store.radius[absorb], 3)));
      store.temp[keep] = Math.max(store.temp[keep], store.temp[absorb]);
      store.fuel[keep] += store.fuel[absorb];

      const k1 = store.kind[keep];
      const k2 = store.kind[absorb];
      if ((k1 === BODY_KINDS.DUST || k1 === BODY_KINDS.ASTEROID) && totalM >= 80) {
        // Protostar ignition when accreting nebula/dust reaches stellar mass
        store.kind[keep] = BODY_KINDS.STAR;
        store.temp[keep] = 5800;
        store.lum[keep] = Math.pow(totalM / 100, 3.5);
        store.fuel[keep] = totalM * 0.5;
        store.radius[keep] = Math.max(2.2, Math.cbrt(totalM) * 0.5);
      } else if (k1 === BODY_KINDS.DUST && totalM >= 2) {
        store.kind[keep] = BODY_KINDS.PLANET;
        store.radius[keep] = Math.max(1.1, store.radius[keep]);
      } else if (k1 >= BODY_KINDS.WHITE_DWARF && k2 >= BODY_KINDS.WHITE_DWARF) {
        if (store.ripples.length >= 16) store.ripples.shift();
        store.ripples.push({ x: store.x[keep], y: store.y[keep], r: store.radius[keep], maxR: 120, amp: 1 });
        if (k1 === BODY_KINDS.NEUTRON_STAR && k2 === BODY_KINDS.NEUTRON_STAR) {
          store.kind[keep] = BODY_KINDS.BLACK_HOLE;
        }
      }

      store.removeBody(absorb);
      merged = true;
      if (keep === j) break;
    }
  }
  return merged;
}

/**
 * Advance the BodyStore by one tick using adaptive-substepped symplectic Velocity Verlet.
 */
export function stepVerlet(store, {
  G = 1,
  eps = 0.5,
  dt = 0.05,
  maxSubsteps = 8,
  maxDisp = 0.75,
  recordTrails = true,
  hubbleRate = 0,
  hubbleOriginX = 0,
  hubbleOriginY = 0,
  gwDamping = 0,
  enableStellar = false,
  enableRoche = false,
  fuelBurnRate = 0.05,
  bounds = null,
  rng = Math.random,
} = {}) {
  let maxSpeed = 0;
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i]) continue;
    const spd = Math.hypot(store.vx[i], store.vy[i]);
    if (spd > maxSpeed) maxSpeed = spd;
  }
  const substeps = Math.min(maxSubsteps, Math.max(1, Math.ceil((maxSpeed * dt) / maxDisp)));
  const subDt = dt / substeps;
  const halfDt = 0.5 * subDt;

  if (store._accelDirty !== false || store.tick === 0) {
    computeAccel(store, G, eps);
    store._accelDirty = false;
  }

  for (let s = 0; s < substeps; s++) {
    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      store.vx[i] += store.ax[i] * halfDt;
      store.vy[i] += store.ay[i] * halfDt;
      store.x[i] += store.vx[i] * subDt;
      store.y[i] += store.vy[i] * subDt;
    }

    computeAccel(store, G, eps);

    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      store.vx[i] += store.ax[i] * halfDt;
      store.vy[i] += store.ay[i] * halfDt;
    }

    if ((s === substeps - 1 || maxSpeed * subDt > 0.5) && resolveMergers(store)) {
      computeAccel(store, G, eps);
    }
  }

  if (bounds && hubbleRate === 0) {
    const { minX, maxX, minY, maxY } = bounds;
    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      const pad = Math.min(8, Math.max(0.5, store.radius[i]));
      if (store.x[i] < minX + pad) {
        store.x[i] = minX + pad;
        store.vx[i] = Math.abs(store.vx[i]) * 0.96;
      } else if (store.x[i] > maxX - pad) {
        store.x[i] = maxX - pad;
        store.vx[i] = -Math.abs(store.vx[i]) * 0.96;
      }
      if (store.y[i] < minY + pad) {
        store.y[i] = minY + pad;
        store.vy[i] = Math.abs(store.vy[i]) * 0.96;
      } else if (store.y[i] > maxY - pad) {
        store.y[i] = maxY - pad;
        store.vy[i] = -Math.abs(store.vy[i]) * 0.96;
      }
    }
  }

  if (gwDamping > 0) {
    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i] || store.kind[i] < BODY_KINDS.WHITE_DWARF || store.kind[i] === BODY_KINDS.DARK_MATTER) continue;
      for (let j = i + 1; j < store.count; j++) {
        if (!store.alive[j] || store.kind[j] < BODY_KINDS.WHITE_DWARF || store.kind[j] === BODY_KINDS.DARK_MATTER) continue;
        const dx = store.x[j] - store.x[i];
        const dy = store.y[j] - store.y[i];
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < 784) {
          const m1 = store.mass[i];
          const m2 = store.mass[j];
          const tot = m1 + m2;
          const vcmX = (store.vx[i] * m1 + store.vx[j] * m2) / tot;
          const vcmY = (store.vy[i] * m1 + store.vy[j] * m2) / tot;
          const damp = Math.max(0.95, 1 - gwDamping * dt * (120 / (d2 + 12)));
          store.vx[i] = vcmX + (store.vx[i] - vcmX) * damp;
          store.vy[i] = vcmY + (store.vy[i] - vcmY) * damp;
          store.vx[j] = vcmX + (store.vx[j] - vcmX) * damp;
          store.vy[j] = vcmY + (store.vy[j] - vcmY) * damp;
        }
      }
    }
  }

  if (hubbleRate > 0) {
    stepHubbleExpansion(store, hubbleRate, dt, hubbleOriginX, hubbleOriginY);
    store._accelDirty = true;
  }
  if (enableStellar) {
    stepStellarEvolution(store, dt, fuelBurnRate);
  }
  if (enableRoche) {
    if (stepRocheDisruption(store, rng) > 0) {
      store._accelDirty = true;
    }
  }

  for (let i = store.ripples.length - 1; i >= 0; i--) {
    store.ripples[i].r += 1.5;
    if (store.ripples[i].r > store.ripples[i].maxR) store.ripples.splice(i, 1);
  }

  store.tick++;
  if (recordTrails && store.tick % 2 === 0) {
    for (let i = 0; i < store.count; i++) {
      if (store.alive[i]) store.recordTrail(i);
    }
  }
}

/**
 * Predict a test particle trajectory using the exact same Velocity Verlet & computeAccelAt().
 */
export function predictOrbit(store, startX, startY, vx, vy, steps = 64, { G = 1, eps = 0.5, dt = 0.05 } = {}) {
  const pts = [];
  let px = startX;
  let py = startY;
  let pvx = vx;
  let pvy = vy;
  const halfDt = 0.5 * dt;
  let acc = computeAccelAt(store, px, py, G, eps);

  for (let s = 0; s < steps; s++) {
    pvx += acc.ax * halfDt;
    pvy += acc.ay * halfDt;
    px += pvx * dt;
    py += pvy * dt;
    acc = computeAccelAt(store, px, py, G, eps);
    pvx += acc.ax * halfDt;
    pvy += acc.ay * halfDt;
    pts.push({ x: px, y: py });
  }
  return pts;
}
