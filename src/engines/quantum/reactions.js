import { Q_KINDS } from './ParticleStore.js';

export const ELECTRON_REST_MEV = 0.511;
export const PAIR_THRESHOLD_MEV = 1.022;

/**
 * Compute WKB transmission probability T = exp(-2 * sqrt(max(0, V0 - E)) * L)
 */
export function wkbTunnelProbability(energyMeV, barrierHeightMeV, barrierWidth) {
  if (energyMeV >= barrierHeightMeV) return 1;
  const kappa = Math.sqrt(Math.max(0, barrierHeightMeV - energyMeV));
  return Math.exp(-2 * kappa * Math.max(0, barrierWidth));
}

/**
 * Step energy-thresholded quantum reactions, quark flux-tube confinement,
 * WKB barrier tunneling, and detector neutrino scintillation.
 */
export function stepQuantumReactions(store, field, {
  dt = 0.05,
  stringTension = 1.8,
  stringBreakDist = 38,
  rng = Math.random,
} = {}) {
  const n = store.count;
  const targets = [];
  const barriers = [];
  const detectors = [];

  for (let e = 0; e < field.elements.length; e++) {
    const el = field.elements[e];
    if (el.type === 'target') targets.push(el);
    else if (el.type === 'barrierWall') barriers.push(el);
    else if (el.type === 'detectorRing') detectors.push(el);
  }

  // 1. Quark flux-tube confinement: linear tension F = -sigma only between explicit pairId partners
  const quarkPairs = new Map();
  for (let i = 0; i < n; i++) {
    if (store.alive[i] && store.kind[i] === Q_KINDS.QUARK && store.pairId[i] > 0) {
      const pid = store.pairId[i];
      let list = quarkPairs.get(pid);
      if (!list) {
        list = [];
        quarkPairs.set(pid, list);
      }
      list.push(i);
    }
  }
  for (const list of quarkPairs.values()) {
    if (list.length < 2) continue;
    const a = list[0];
    const b = list[1];
    const dx = store.x[b] - store.x[a];
    const dy = store.y[b] - store.y[a];
    const dist = Math.hypot(dx, dy);
    if (dist > 0.5) {
      const ux = dx / dist;
      const uy = dy / dist;
      const accelA = (stringTension / Math.max(0.5, store.m[a])) * dt;
      const accelB = (stringTension / Math.max(0.5, store.m[b])) * dt;
      store.vx[a] += ux * accelA;
      store.vy[a] += uy * accelA;
      store.vx[b] -= ux * accelB;
      store.vy[b] -= uy * accelB;

      if (dist >= stringBreakDist && store.aliveCount + 2 <= store.capacity) {
        const p1 = store.nextPairId++;
        const p2 = store.nextPairId++;
        store.pairId[a] = p1;
        store.pairId[b] = p2;
        const n1x = store.x[a] + ux * 6;
        const n1y = store.y[a] + uy * 6;
        const n2x = store.x[b] - ux * 6;
        const n2y = store.y[b] - uy * 6;
        store.addParticle({ x: n1x, y: n1y, vx: store.vx[a] * 0.6, vy: store.vy[a] * 0.6, kind: Q_KINDS.QUARK, q: -2 / 3, pairId: p1 });
        store.addParticle({ x: n2x, y: n2y, vx: store.vx[b] * 0.6, vy: store.vy[b] * 0.6, kind: Q_KINDS.QUARK, q: 2 / 3, pairId: p2 });
        store.flashes.push({ x: (store.x[a] + store.x[b]) * 0.5, y: (store.y[a] + store.y[b]) * 0.5, r: 6, life: 14, energyMeV: 140 });
      }
    }
  }

  // 2. Pairwise e- + e+ -> 2 gamma annihilation
  for (let i = 0; i < n; i++) {
    if (!store.alive[i] || store.kind[i] !== Q_KINDS.ELECTRON) continue;
    for (let j = 0; j < n; j++) {
      if (!store.alive[j] || store.kind[j] !== Q_KINDS.POSITRON) continue;
      const dx = store.x[j] - store.x[i];
      const dy = store.y[j] - store.y[i];
      if (dx * dx + dy * dy <= 4.0) {
        const cx = (store.x[i] + store.x[j]) * 0.5;
        const cy = (store.y[i] + store.y[j]) * 0.5;
        const mTot = Math.max(1e-6, store.m[i] + store.m[j]);
        const vxCm = (store.m[i] * store.vx[i] + store.m[j] * store.vx[j]) / mTot;
        const vyCm = (store.m[i] * store.vy[i] + store.m[j] * store.vy[j]) / mTot;
        const k1 = 0.5 * store.m[i] * (store.vx[i] * store.vx[i] + store.vy[i] * store.vy[i]);
        const k2 = 0.5 * store.m[j] * (store.vx[j] * store.vx[j] + store.vy[j] * store.vy[j]);
        const totalE = PAIR_THRESHOLD_MEV + 0.05 * (k1 + k2);
        const dirAngle = Math.atan2(dy, dx) + Math.PI * 0.5;
        const cSpeed = 6;
        const ox = Math.cos(dirAngle) * cSpeed;
        const oy = Math.sin(dirAngle) * cSpeed;

        store.removeParticle(i);
        store.removeParticle(j);
        store.addParticle({ x: cx, y: cy, vx: vxCm + ox, vy: vyCm + oy, kind: Q_KINDS.PHOTON, energyMeV: totalE * 0.5, life: 120 });
        store.addParticle({ x: cx, y: cy, vx: vxCm - ox, vy: vyCm - oy, kind: Q_KINDS.PHOTON, energyMeV: totalE * 0.5, life: 120 });
        store.flashes.push({ x: cx, y: cy, r: 8, life: 16, energyMeV: totalE });
        break;
      }
    }
  }

  // 3. Photon pair production (strictly >= 1.022 MeV near target/proton), WKB tunneling & neutrino scintillation
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i]) continue;
    const k = store.kind[i];

    if (k === Q_KINDS.PHOTON && store.energyMeV[i] >= PAIR_THRESHOLD_MEV) {
      let nearNucleus = false;
      for (let t = 0; t < targets.length; t++) {
        const el = targets[t];
        const hw = (el.w ?? 10) * 0.5;
        const hh = (el.h ?? 24) * 0.5;
        if (Math.abs(store.x[i] - el.x) <= hw && Math.abs(store.y[i] - el.y) <= hh) {
          nearNucleus = true;
          break;
        }
      }
      if (!nearNucleus) {
        for (let j = 0; j < store.count; j++) {
          if (j !== i && store.alive[j] && store.kind[j] === Q_KINDS.PROTON) {
            const dx = store.x[j] - store.x[i];
            const dy = store.y[j] - store.y[i];
            if (dx * dx + dy * dy <= 9) {
              nearNucleus = true;
              break;
            }
          }
        }
      }
      if (nearNucleus) {
        const excess = store.energyMeV[i] - PAIR_THRESHOLD_MEV;
        const splitSpeed = Math.max(0.8, Math.sqrt(excess) * 1.5);
        const px = store.x[i];
        const py = store.y[i];
        const ang = Math.atan2(store.vy[i], store.vx[i]);
        const perpX = -Math.sin(ang) * splitSpeed;
        const perpY = Math.cos(ang) * splitSpeed;
        const fwdX = Math.cos(ang) * splitSpeed * 0.6;
        const fwdY = Math.sin(ang) * splitSpeed * 0.6;
        store.removeParticle(i);
        store.addParticle({ x: px, y: py, vx: fwdX + perpX, vy: fwdY + perpY, kind: Q_KINDS.ELECTRON, energyMeV: ELECTRON_REST_MEV + excess * 0.5, life: 600 });
        store.addParticle({ x: px, y: py, vx: fwdX - perpX, vy: fwdY - perpY, kind: Q_KINDS.POSITRON, energyMeV: ELECTRON_REST_MEV + excess * 0.5, life: 600 });
        store.flashes.push({ x: px, y: py, r: 7, life: 14, energyMeV: PAIR_THRESHOLD_MEV + excess });
        continue;
      }
    }

    if (k === Q_KINDS.ELECTRON && barriers.length > 0) {
      for (let b = 0; b < barriers.length; b++) {
        const wall = barriers[b];
        const w = wall.w ?? 4;
        const h = wall.h ?? 80;
        const hw = w * 0.5;
        const hh = h * 0.5;
        if (Math.abs(store.x[i] - wall.x) <= hw && Math.abs(store.y[i] - wall.y) <= hh) {
          const ke = 0.5 * store.m[i] * (store.vx[i] * store.vx[i] + store.vy[i] * store.vy[i]) * 0.1;
          const prob = wkbTunnelProbability(ke, wall.v0 ?? 2.5, w * 0.25);
          if (rng() < prob) {
            // Tunneled cleanly through barrier
            const dir = store.vx[i] >= 0 ? 1 : -1;
            store.x[i] = wall.x + dir * (hw + 1.5);
          } else {
            // Reflected
            const dir = store.vx[i] >= 0 ? -1 : 1;
            store.vx[i] = -store.vx[i];
            store.x[i] = wall.x + dir * (hw + 1.5);
          }
          break;
        }
      }
    }

    if (k === Q_KINDS.NEUTRINO && detectors.length > 0 && rng() < 0.015) {
      for (let d = 0; d < detectors.length; d++) {
        const det = detectors[d];
        const r = det.r ?? 60;
        const dist = Math.hypot(store.x[i] - det.x, store.y[i] - det.y);
        if (Math.abs(dist - r) < 4) {
          store.flashes.push({ x: store.x[i], y: store.y[i], r: 5, life: 12, energyMeV: store.energyMeV[i] });
          break;
        }
      }
    }
  }
}
