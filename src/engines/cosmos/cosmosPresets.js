import { BODY_KINDS } from './BodyStore.js';
import { spawnGalaxy } from './barnesHut.js';

export const COSMOS_PRESETS = [
  { id: 'solar_system', category: 'cosmos', label: 'Solar System', description: 'Keplerian star system with 4 planets, gas giant, and asteroid belt.' },
  { id: 'binary_inspiral', category: 'cosmos', label: 'Binary Star Inspiral', description: 'Twin compact stars orbiting and merging with a gravitational-wave ripple.' },
  { id: 'spiral_galaxy', category: 'cosmos', label: 'Spiral Galaxy + Dark Matter', description: '500-body flat-rotation-curve spiral galaxy stabilized by a collisionless Dark Matter halo.' },
  { id: 'roche_disruption', category: 'cosmos', label: 'Roche Limit Disruption', description: 'Planet on an eccentric orbit crossing a Black Hole Roche radius into a dust ring.' },
  { id: 'hubble_race', category: 'cosmos', label: 'Hubble Expansion Race', description: 'Distant clusters receding under true linear Hubble-Lemaitre expansion (v = H0 * d).' },
  { id: 'cold_nebula', category: 'cosmos', label: 'Cold Nebula Collapse', description: 'Self-gravitating dust cloud collapsing into protostars and planetesimals.' },
];

export function loadCosmosPreset(store, presetId, config = {}) {
  store.clear();
  const G = config.G ?? 1;
  config.hubbleRate = 0;
  config.gwDamping = 0;

  if (presetId === 'solar_system') {
    const M = 600;
    store.addBody({ x: 0, y: 0, mass: M, radius: 4.5, temp: 5800, lum: 1, fuel: 250, kind: BODY_KINDS.STAR });
    const planets = [
      { r: 16, mass: 0.4, radius: 0.85, kind: BODY_KINDS.PLANET, temp: 420 },
      { r: 28, mass: 1.2, radius: 1.2, kind: BODY_KINDS.PLANET, temp: 290 },
      { r: 46, mass: 12, radius: 2.3, kind: BODY_KINDS.GAS_GIANT, temp: 145 },
      { r: 68, mass: 4, radius: 1.7, kind: BODY_KINDS.GAS_GIANT, temp: 85 },
    ];
    for (const p of planets) {
      const v = Math.sqrt((G * M) / p.r);
      store.addBody({ x: p.r, y: 0, vx: 0, vy: v, mass: p.mass, radius: p.radius, temp: p.temp, kind: p.kind });
    }
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2;
      const r = 35 + (k % 4) * 1.1;
      const v = Math.sqrt((G * M) / r);
      store.addBody({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        vx: -Math.sin(a) * v,
        vy: Math.cos(a) * v,
        mass: 0.05,
        radius: 0.45,
        kind: BODY_KINDS.ASTEROID,
      });
    }
    return true;
  }

  if (presetId === 'binary_inspiral') {
    config.gwDamping = 0.04;
    const m = 180;
    const r = 10;
    const v = Math.sqrt((G * m) / (4 * r)) * 0.86;
    store.addBody({ x: -r, y: 0, vx: 0, vy: -v, mass: m, radius: 1.6, temp: 45000, lum: 0.8, spin: 1, kind: BODY_KINDS.NEUTRON_STAR });
    store.addBody({ x: r, y: 0, vx: 0, vy: v, mass: m, radius: 1.6, temp: 45000, lum: 0.8, spin: 1, kind: BODY_KINDS.NEUTRON_STAR });
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const dr = 28 + (k % 3) * 2;
      const dv = Math.sqrt((G * (m * 2)) / dr);
      store.addBody({
        x: Math.cos(a) * dr,
        y: Math.sin(a) * dr,
        vx: -Math.sin(a) * dv,
        vy: Math.cos(a) * dv,
        mass: 0.2,
        radius: 0.5,
        kind: BODY_KINDS.DUST,
      });
    }
    return true;
  }

  if (presetId === 'spiral_galaxy') {
    spawnGalaxy(store, { starCount: 340, dmCount: 160, radius: 95, G });
    return true;
  }

  if (presetId === 'roche_disruption') {
    const M = 750;
    store.addBody({ x: 0, y: 0, mass: M, radius: 2.2, kind: BODY_KINDS.BLACK_HOLE });
    // Eccentric orbit dipping inside Roche radius
    const r0 = 26;
    const vCirc = Math.sqrt((G * M) / r0);
    store.addBody({ x: r0, y: 0, vx: 0, vy: vCirc * 0.52, mass: 1.5, radius: 1.8, temp: 220, kind: BODY_KINDS.PLANET });
    return true;
  }

  if (presetId === 'hubble_race') {
    config.hubbleRate = 0.08;
    const centers = [
      [-55, -35], [55, -35], [-55, 35], [55, 35], [0, -55], [0, 55],
    ];
    for (const [cx, cy] of centers) {
      store.addBody({ x: cx, y: cy, mass: 120, radius: 2.2, temp: 6200, lum: 1, fuel: 300, kind: BODY_KINDS.STAR });
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const r = 6 + (k % 2) * 3;
        const v = Math.sqrt((G * 120) / r);
        store.addBody({
          x: cx + Math.cos(a) * r,
          y: cy + Math.sin(a) * r,
          vx: -Math.sin(a) * v,
          vy: Math.cos(a) * v,
          mass: 0.5,
          radius: 0.7,
          kind: BODY_KINDS.PLANET,
        });
      }
    }
    return true;
  }

  if (presetId === 'cold_nebula') {
    for (let k = 0; k < 220; k++) {
      const a = (k * 2.399963) % (Math.PI * 2);
      const r = Math.sqrt(k / 220) * 48;
      store.addBody({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        vx: -Math.sin(a) * r * 0.04,
        vy: Math.cos(a) * r * 0.04,
        mass: 1.8,
        radius: 0.7,
        temp: 40,
        kind: BODY_KINDS.DUST,
      });
    }
    return true;
  }

  return false;
}
