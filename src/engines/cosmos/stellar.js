import { BODY_KINDS } from './BodyStore.js';

/**
 * Convert effective blackbody temperature (Kelvin) to [r, g, b] (0..255).
 */
export function tempToRGB(kelvin) {
  const t = Math.max(1000, Math.min(40000, kelvin)) / 100;
  let r;
  let g;
  let b;
  if (t <= 66) {
    r = 255;
    g = Math.max(0, Math.min(255, 99.4708025861 * Math.log(t) - 161.1195681661));
    b = t <= 19 ? 0 : Math.max(0, Math.min(255, 138.5177312231 * Math.log(t - 10) - 305.0447927307));
  } else {
    r = Math.max(0, Math.min(255, 329.698727446 * Math.pow(t - 60, -0.1332047592)));
    g = Math.max(0, Math.min(255, 288.1221695283 * Math.pow(t - 60, -0.0755148492)));
    b = 255;
  }
  return [r | 0, g | 0, b | 0];
}

/**
 * Advance stellar luminosity, blackbody temperature, fuel depletion, and single-body remnant collapse.
 */
export function stepStellarEvolution(store, dt = 0.05, fuelBurnRate = 0.05) {
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i]) continue;
    store.age[i] += dt;
    if (store.kind[i] !== BODY_KINDS.STAR) continue;

    const m = Math.max(1, store.mass[i]);
    const relM = m / 100;
    const L = Math.pow(relM, 3.5);
    store.lum[i] = L;
    store.temp[i] = Math.max(2800, Math.min(35000, 5800 * Math.pow(relM, 0.55)));
    store.fuel[i] -= L * dt * fuelBurnRate;

    if (store.fuel[i] <= 0) {
      store.fuel[i] = 0;
      if (m < 140) {
        store.kind[i] = BODY_KINDS.WHITE_DWARF;
        store.radius[i] = Math.max(0.45, store.radius[i] * 0.45);
        store.temp[i] = 18000;
        store.lum[i] = 0.25;
      } else if (m < 320) {
        store.kind[i] = BODY_KINDS.NEUTRON_STAR;
        store.radius[i] = Math.max(0.35, store.radius[i] * 0.25);
        store.temp[i] = 45000;
        store.lum[i] = 0.8;
        store.spin[i] = 1;
        if (store.ripples.length >= 16) store.ripples.shift();
        store.ripples.push({ x: store.x[i], y: store.y[i], r: store.radius[i], maxR: 90, amp: 0.9 });
      } else {
        store.kind[i] = BODY_KINDS.BLACK_HOLE;
        store.radius[i] = Math.max(0.5, 0.004 * m);
        store.temp[i] = 0;
        store.lum[i] = 0;
        if (store.ripples.length >= 16) store.ripples.shift();
        store.ripples.push({ x: store.x[i], y: store.y[i], r: store.radius[i], maxR: 120, amp: 1.1 });
      }
    }
  }
}

/**
 * Tidally disrupt planets/asteroids that cross inside a compact/massive body's Roche limit:
 * d_roche = 2.44 * R_M * (rho_M / rho_m)^(1/3).
 */
export function stepRocheDisruption(store, rng = Math.random) {
  const primaries = [];
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i]) continue;
    const k = store.kind[i];
    if (k >= BODY_KINDS.WHITE_DWARF && k !== BODY_KINDS.DARK_MATTER) {
      primaries.push(i);
    }
  }
  if (primaries.length === 0) return 0;

  let disrupted = 0;
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i]) continue;
    const k = store.kind[i];
    if (k !== BODY_KINDS.PLANET && k !== BODY_KINDS.ASTEROID) continue;

    const rm = Math.max(0.2, store.radius[i]);
    const rhoM = store.mass[i] / (rm * rm * rm);
    if (rhoM <= 0) continue;

    for (let p = 0; p < primaries.length; p++) {
      const pi = primaries[p];
      if (!store.alive[pi] || store.mass[pi] <= store.mass[i] * 4) continue;
      const rP = Math.max(0.2, store.radius[pi]);
      const rhoP = store.mass[pi] / (rP * rP * rP);
      const dRoche = 2.44 * rP * Math.cbrt(rhoP / rhoM);

      const dx = store.x[i] - store.x[pi];
      const dy = store.y[i] - store.y[pi];
      const d2 = dx * dx + dy * dy;
      if (d2 < dRoche * dRoche && d2 > 0.01) {
        const bx = store.x[i];
        const by = store.y[i];
        const bvx = store.vx[i];
        const bvy = store.vy[i];
        const totalMass = store.mass[i];
        const dist = Math.sqrt(d2);
        const tx = -dy / dist;
        const ty = dx / dist;
        const fragCount = k === BODY_KINDS.PLANET ? 8 : 5;
        const fragMass = totalMass / fragCount;

        store.removeBody(i);
        for (let f = 0; f < fragCount; f++) {
          const offset = ((f / (fragCount - 1)) - 0.5) * rm * 2.2;
          const jitter = (rng() - 0.5) * 0.15;
          store.addBody({
            x: bx + tx * offset + (dx / dist) * jitter,
            y: by + ty * offset + (dy / dist) * jitter,
            vx: bvx + tx * jitter * 0.5,
            vy: bvy + ty * jitter * 0.5,
            mass: fragMass,
            radius: Math.max(0.25, rm * 0.35),
            temp: 400,
            kind: BODY_KINDS.DUST,
          });
        }
        disrupted++;
        break;
      }
    }
  }
  return disrupted;
}

/**
 * True Hubble-Lemaitre metric expansion: v_rec = H0 * d radially from (originX, originY).
 */
export function stepHubbleExpansion(store, hubbleRate = 0, dt = 0.05, originX = 0, originY = 0) {
  if (!hubbleRate || hubbleRate <= 0) return;
  const factor = hubbleRate * dt;
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i]) continue;
    const dx = store.x[i] - originX;
    const dy = store.y[i] - originY;
    store.x[i] += dx * factor;
    store.y[i] += dy * factor;
  }
}
