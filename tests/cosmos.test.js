import test from 'node:test';
import assert from 'node:assert/strict';
import { BODY_KINDS, BodyStore } from '../src/engines/cosmos/BodyStore.js';
import { computeAccel, predictOrbit, stepVerlet } from '../src/engines/cosmos/integrator.js';
import { spawnGalaxy } from '../src/engines/cosmos/barnesHut.js';
import { stepHubbleExpansion, stepRocheDisruption, stepStellarEvolution, tempToRGB } from '../src/engines/cosmos/stellar.js';
import { CosmosEngine } from '../src/engines/cosmos/CosmosEngine.js';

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

test('v6 phase 6: Barnes-Hut matches direct summation (<2% RMS) and 500-body galaxy runs 60 ticks <1000ms', () => {
  const store = new BodyStore(1024);
  spawnGalaxy(store, { starCount: 340, dmCount: 160, radius: 100 });
  assert.ok(store.aliveCount >= 500);

  computeAccel(store, 1, 0.5, { forceDirect: true });
  const directAx = store.ax.slice(0, store.count);
  const directAy = store.ay.slice(0, store.count);

  computeAccel(store, 1, 0.5, { forceDirect: false, theta: 0.6 });
  let errSum2 = 0;
  let refSum2 = 0;
  for (let i = 0; i < store.count; i++) {
    if (!store.alive[i]) continue;
    const dex = store.ax[i] - directAx[i];
    const dey = store.ay[i] - directAy[i];
    errSum2 += dex * dex + dey * dey;
    refSum2 += directAx[i] * directAx[i] + directAy[i] * directAy[i];
  }
  const relRms = Math.sqrt(errSum2 / Math.max(1e-12, refSum2));
  assert.ok(relRms < 0.02, `Expected Barnes-Hut RMS error <2%, got ${(relRms * 100).toFixed(3)}%`);

  const t0 = performance.now();
  for (let t = 0; t < 60; t++) {
    stepVerlet(store, { G: 1, eps: 0.5, dt: 0.04, maxSubsteps: 2 });
  }
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 1000, `Expected 500-body galaxy 60 ticks <1000ms, took ${elapsed.toFixed(1)}ms`);
});

test('v6 phase 7: Hubble expansion scales linearly with distance, star collapses to 1 remnant, and Roche shreds crossing planet', () => {
  // 1. Linear Hubble law v = H0 * d (exact proportionality)
  const hStore = new BodyStore(16);
  const distances = [10, 25, 50, 100];
  for (const d of distances) {
    hStore.addBody({ x: d, y: 0, vx: 0, vy: 0, mass: 0.001, radius: 0.5, kind: BODY_KINDS.DUST });
  }
  const H0 = 0.5;
  const dt = 0.1;
  stepHubbleExpansion(hStore, H0, dt, 0, 0);
  for (let i = 0; i < distances.length; i++) {
    const vRec = (hStore.x[i] - distances[i]) / dt;
    const expected = H0 * distances[i];
    assert.ok(Math.abs(vRec - expected) < 1e-9, `Hubble recession at d=${distances[i]} should equal ${expected}, got ${vRec}`);
  }

  // 2. Single-body stellar collapse (no duplicate clusters)
  const sStore = new BodyStore(16);
  const starIdx = sStore.addBody({ x: 0, y: 0, mass: 360, radius: 2, fuel: 0.1, kind: BODY_KINDS.STAR });
  for (let t = 0; t < 5; t++) stepStellarEvolution(sStore, 0.5, 0.5);
  assert.equal(sStore.aliveCount, 1, 'Collapsing star must remain 1 single remnant');
  assert.equal(sStore.kind[starIdx], BODY_KINDS.BLACK_HOLE, 'High-mass star should collapse into a Black Hole');
  assert.equal(tempToRGB(5800)[0], 255);

  // 3. Roche limit disruption shreds crossing planet into orbiting dust ring
  const rStore = new BodyStore(32);
  rStore.addBody({ x: 0, y: 0, mass: 500, radius: 1.5, kind: BODY_KINDS.BLACK_HOLE });
  rStore.addBody({ x: 3, y: 0, vx: 0, vy: 4, mass: 2, radius: 1.2, kind: BODY_KINDS.PLANET });
  const disrupted = stepRocheDisruption(rStore, () => 0.5);
  assert.equal(disrupted, 1, 'Planet inside Roche limit should be tidally disrupted');
  assert.ok(rStore.aliveCount >= 6, 'Disrupted planet should spawn orbiting dust fragments');
});

test('v7 phase 1: solar_system Sun stays alive after 500 ticks and binary_inspiral merges into Black Hole with GW ripple', () => {
  const solar = new CosmosEngine();
  solar.loadPreset('solar_system');
  solar.step(500);
  assert.equal(solar.store.kind[0], BODY_KINDS.STAR, 'Solar System Sun must remain a main-sequence Star after 500 ticks');

  const bin = new CosmosEngine();
  bin.loadPreset('binary_inspiral');
  let mergedRipple = false;
  for (let t = 0; t < 800; t++) {
    bin.step(1);
    if (bin.store.ripples.length > 0) mergedRipple = true;
  }
  let bhCount = 0;
  for (let i = 0; i < bin.store.count; i++) {
    if (bin.store.alive[i] && bin.store.kind[i] === BODY_KINDS.BLACK_HOLE) bhCount++;
  }
  assert.equal(bhCount, 1, 'binary_inspiral neutron stars should merge into 1 Black Hole');
  assert.equal(mergedRipple, true, 'binary_inspiral merger should emit a GW ripple');
});

test('cosmos dust accretion ignites into Planet (>=2) and Star (>=80)', () => {
  const s = new BodyStore(16);
  s.addBody({ x: 0, y: 0, vx: 0, vy: 0, mass: 50, radius: 1.5, kind: BODY_KINDS.DUST });
  s.addBody({ x: 1, y: 0, vx: 0, vy: 0, mass: 45, radius: 1.5, kind: BODY_KINDS.DUST });
  stepVerlet(s, { G: 1, eps: 0.5, dt: 0.05 });
  assert.equal(s.aliveCount, 1);
  assert.equal(s.kind[0], BODY_KINDS.STAR, 'Accreted dust >= 80 mass must ignite into a Star');
  assert.ok(s.lum[0] > 0 && s.fuel[0] > 0);
});

test('cosmos boundary containment bounces fast bodies instead of passing through canvas', () => {
  const c = new CosmosEngine();
  c.clear();
  c.store.addBody({ x: 100, y: 0, vx: 60, vy: 0, mass: 1, radius: 1.5, kind: BODY_KINDS.PLANET });
  c.step(40);
  const hw = (c.viewWidth * 0.5) / c.renderer.zoom;
  assert.ok(Math.abs(c.store.x[0]) <= hw + 1e-6, 'Body must stay within visible canvas bounds');
  assert.ok(c.store.vx[0] < 0, 'Body hitting right edge must bounce back');
});
