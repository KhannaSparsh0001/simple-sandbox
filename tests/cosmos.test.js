import test from 'node:test';
import assert from 'node:assert/strict';
import { BODY_KINDS, BodyStore } from '../src/engines/cosmos/BodyStore.js';
import { predictOrbit, stepVerlet } from '../src/engines/cosmos/integrator.js';

test('v6 phase 5: equal-mass binary circular orbit preserves energy (<0.1%) and angular momentum (<0.01%) over 10,000 ticks', () => {
  const store = new BodyStore(64);
  const G = 1;
  const eps = 0.01;
  const m = 100;
  const r = 10; // separation = 20
  // Circular orbit speed for equal-mass binary at half-separation r: v = sqrt(G * m / (4 * r))
  const v = Math.sqrt((G * m) / (4 * r));

  store.addBody({ x: -r, y: 0, vx: 0, vy: -v, mass: m, radius: 0.5, kind: BODY_KINDS.STAR });
  store.addBody({ x: r, y: 0, vx: 0, vy: v, mass: m, radius: 0.5, kind: BODY_KINDS.STAR });

  const e0 = store.totalEnergy(G, eps);
  const L0 = store.totalAngularMomentum();

  for (let t = 0; t < 10000; t++) {
    stepVerlet(store, { G, eps, dt: 0.02, recordTrails: false });
  }

  const e1 = store.totalEnergy(G, eps);
  const L1 = store.totalAngularMomentum();
  const relEnergyDrift = Math.abs((e1 - e0) / e0);
  const relAngDrift = Math.abs((L1 - L0) / L0);

  assert.ok(relEnergyDrift < 0.001, `Expected <0.1% energy drift, got ${(relEnergyDrift * 100).toFixed(6)}%`);
  assert.ok(relAngDrift < 0.0001, `Expected <0.01% angular momentum drift, got ${(relAngDrift * 100).toFixed(6)}%`);
});

test('v6 phase 5: head-on merger conserves total mass and momentum to 1e-9', () => {
  const store = new BodyStore(32);
  store.addBody({ x: -1, y: 0, vx: 3.5, vy: 0.5, mass: 120, radius: 1.5, kind: BODY_KINDS.PLANET });
  store.addBody({ x: 1, y: 0, vx: -1.5, vy: -0.25, mass: 80, radius: 1.5, kind: BODY_KINDS.PLANET });

  const p0 = store.totalMomentum();
  stepVerlet(store, { G: 1, eps: 0.5, dt: 0.05 });

  assert.equal(store.aliveCount, 1, 'Colliding bodies should merge into 1');
  assert.ok(Math.abs(store.mass[0] - 200) < 1e-9, 'Total mass must be conserved');
  const p1 = store.totalMomentum();
  assert.ok(Math.abs(p1.px - p0.px) < 1e-9, 'X momentum must be conserved');
  assert.ok(Math.abs(p1.py - p0.py) < 1e-9, 'Y momentum must be conserved');
});

test('v6 phase 5: darkMatter passes straight through a star with zero collision', () => {
  const store = new BodyStore(32);
  store.addBody({ x: 0, y: 0, vx: 0, vy: 0, mass: 100, radius: 2, kind: BODY_KINDS.STAR });
  store.addBody({ x: -1, y: 0, vx: 2, vy: 0, mass: 50, radius: 2, kind: BODY_KINDS.DARK_MATTER });

  for (let t = 0; t < 20; t++) {
    stepVerlet(store, { G: 1, eps: 0.5, dt: 0.05 });
  }

  assert.equal(store.aliveCount, 2, 'Dark Matter must never merge with baryonic matter');
  const pts = predictOrbit(store, 10, 0, 0, 2, 10, { G: 1, eps: 0.5, dt: 0.05 });
  assert.equal(pts.length, 10);
});
