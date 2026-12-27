/**
 * Symplectic Boris particle pusher for Lorentz force F = q (E + v x B)
 * plus optional pairwise softened Coulomb interaction (signed q_i * q_j).
 */
export function stepBoris(store, field, {
  dt = 0.05,
  kCoulomb = 1.5,
  eps = 1.5,
  enableCoulomb = true,
  wrapBounds = false,
  bounceBounds = false,
  recordTrails = true,
} = {}) {
  const n = store.count;
  const eps2 = eps * eps;

  // Pairwise Coulomb electric field using pooled arrays when enabled and count is moderate
  const useCoulomb = enableCoulomb && store.aliveCount <= 400;
  const coulombEx = useCoulomb ? store._coulombEx : null;
  const coulombEy = useCoulomb ? store._coulombEy : null;

  if (useCoulomb) {
    coulombEx.fill(0, 0, n);
    coulombEy.fill(0, 0, n);
    for (let i = 0; i < n; i++) {
      if (!store.alive[i] || store.q[i] === 0) continue;
      for (let j = i + 1; j < n; j++) {
        if (!store.alive[j] || store.q[j] === 0) continue;
        const dx = store.x[i] - store.x[j];
        const dy = store.y[i] - store.y[j];
        const d2 = dx * dx + dy * dy + eps2;
        const invD3 = 1 / (d2 * Math.sqrt(d2));
        const base = kCoulomb * invD3;
        // Force on i from j: +k * q_i * q_j * (r_i - r_j) / d^3 => E_at_i = +k * q_j * (r_i - r_j) / d^3
        coulombEx[i] += dx * base * store.q[j];
        coulombEy[i] += dy * base * store.q[j];
        coulombEx[j] -= dx * base * store.q[i];
        coulombEy[j] -= dy * base * store.q[i];
      }
    }
  }

  const halfDt = 0.5 * dt;
  const w = field.worldW;
  const h = field.worldH;

  for (let i = 0; i < n; i++) {
    if (!store.alive[i]) continue;

    const q = store.q[i];
    const m = store.m[i];

    if (q !== 0 && m > 0) {
      const { ex, ey, bz } = field.sampleAt(store.x[i], store.y[i]);
      const totEx = ex + (coulombEx ? coulombEx[i] : 0);
      const totEy = ey + (coulombEy ? coulombEy[i] : 0);
      const qOverM = q / m;

      // 1. Half electric kick
      const vMinusX = store.vx[i] + qOverM * totEx * halfDt;
      const vMinusY = store.vy[i] + qOverM * totEy * halfDt;

      // 2. Magnetic rotation (Bz along +z)
      const tz = qOverM * bz * halfDt;
      const sz = (2 * tz) / (1 + tz * tz);
      const vPrimeX = vMinusX + vMinusY * tz;
      const vPrimeY = vMinusY - vMinusX * tz;
      const vPlusX = vMinusX + vPrimeY * sz;
      const vPlusY = vMinusY - vPrimeX * sz;

      // 3. Second half electric kick
      store.vx[i] = vPlusX + qOverM * totEx * halfDt;
      store.vy[i] = vPlusY + qOverM * totEy * halfDt;
    }

    store.x[i] += store.vx[i] * dt;
    store.y[i] += store.vy[i] * dt;

    if (wrapBounds) {
      if (store.x[i] < 0) store.x[i] += w;
      else if (store.x[i] >= w) store.x[i] -= w;
      if (store.y[i] < 0) store.y[i] += h;
      else if (store.y[i] >= h) store.y[i] -= h;
    } else if (bounceBounds) {
      if (store.x[i] < 1) {
        store.x[i] = 1;
        store.vx[i] = Math.abs(store.vx[i]);
      } else if (store.x[i] > w - 1) {
        store.x[i] = w - 1;
        store.vx[i] = -Math.abs(store.vx[i]);
      }
      if (store.y[i] < 1) {
        store.y[i] = 1;
        store.vy[i] = Math.abs(store.vy[i]);
      } else if (store.y[i] > h - 1) {
        store.y[i] = h - 1;
        store.vy[i] = -Math.abs(store.vy[i]);
      }
    } else if (store.x[i] < 0 || store.x[i] >= w || store.y[i] < 0 || store.y[i] >= h) {
      store.removeParticle(i);
      continue;
    }

    store.life[i] -= 1;
    if (store.life[i] <= 0) {
      store.removeParticle(i);
      continue;
    }

    if (recordTrails && (store.tick & 1) === 0) {
      store.recordTrail(i);
    }
  }

  for (let i = store.flashes.length - 1; i >= 0; i--) {
    store.flashes[i].life--;
    if (store.flashes[i].life <= 0) store.flashes.splice(i, 1);
  }

  store.tick++;
}
