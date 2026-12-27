import test from 'node:test';
import assert from 'node:assert/strict';
import { ParticleStore, Q_KINDS } from '../src/engines/quantum/ParticleStore.js';
import { EMField2D } from '../src/engines/quantum/EMField2D.js';
import { stepBoris } from '../src/engines/quantum/boris.js';
import { stepQuantumReactions, wkbTunnelProbability } from '../src/engines/quantum/reactions.js';
import { QuantumEngine } from '../src/engines/quantum/QuantumEngine.js';

test('v6 phase 10: Boris pusher conserves |v| (<0.001% drift) in uniform B and curves e- opposite e+', () => {
  const store = new ParticleStore(32);
  const field = new EMField2D(32, 20, 330, 200);
  field.uniformBz = 2.0;
  field.rebuildStaticFields();

  const eIdx = store.addParticle({ x: 165, y: 100, vx: 4, vy: 0, kind: Q_KINDS.ELECTRON, life: 5000 });
  const pIdx = store.addParticle({ x: 165, y: 100, vx: 4, vy: 0, kind: Q_KINDS.POSITRON, life: 5000 });
  const v0 = Math.hypot(store.vx[eIdx], store.vy[eIdx]);

  for (let t = 0; t < 2000; t++) {
    stepBoris(store, field, { dt: 0.05, enableCoulomb: false, recordTrails: false });
  }

  const v1 = Math.hypot(store.vx[eIdx], store.vy[eIdx]);
  const relDrift = Math.abs(v1 - v0) / v0;
  assert.ok(relDrift < 0.00001, `Expected <0.001% speed drift in pure B, got ${(relDrift * 100).toFixed(6)}%`);

  // Check opposite curvature after a short step
  const s2 = new ParticleStore(16);
  const e2 = s2.addParticle({ x: 165, y: 100, vx: 4, vy: 0, kind: Q_KINDS.ELECTRON });
  const p2 = s2.addParticle({ x: 165, y: 100, vx: 4, vy: 0, kind: Q_KINDS.POSITRON });
  stepBoris(s2, field, { dt: 0.05, enableCoulomb: false });
  assert.ok(s2.vy[e2] > 0 && s2.vy[p2] < 0, 'Electron and Positron must curve in opposite directions');
});

test('v6 phase 10: opposite charges (proton & electron) attract and like charges (electrons) repel', () => {
  const field = new EMField2D(32, 20, 330, 200);

  // Opposite charges attract
  const att = new ParticleStore(16);
  const p = att.addParticle({ x: 150, y: 100, vx: 0, vy: 0, kind: Q_KINDS.PROTON });
  const e = att.addParticle({ x: 170, y: 100, vx: 0, vy: 0, kind: Q_KINDS.ELECTRON });
  for (let t = 0; t < 10; t++) stepBoris(att, field, { dt: 0.1, kCoulomb: 50, enableCoulomb: true });
  assert.ok(att.x[e] < 170 && att.x[p] > 150, 'Proton and Electron should attract each other');

  // Same charges repel
  const rep = new ParticleStore(16);
  const e1 = rep.addParticle({ x: 160, y: 100, vx: 0, vy: 0, kind: Q_KINDS.ELECTRON });
  const e2 = rep.addParticle({ x: 170, y: 100, vx: 0, vy: 0, kind: Q_KINDS.ELECTRON });
  for (let t = 0; t < 10; t++) stepBoris(rep, field, { dt: 0.1, kCoulomb: 50, enableCoulomb: true });
  assert.ok(rep.x[e1] < 160 && rep.x[e2] > 170, 'Two Electrons should repel each other');
});

test('v6 phase 11: pair production blocked <1.022 MeV, e-e+ annihilates to 2 photons, quark string pulls, WKB decays with width', () => {
  const field = new EMField2D(32, 20, 330, 200);
  field.addElement({ type: 'target', x: 165, y: 100, w: 12, h: 20 });

  // 1. Sub-threshold 0.5 MeV photon cannot pair-produce
  const lowStore = new ParticleStore(16);
  lowStore.addParticle({ x: 165, y: 100, vx: 4, vy: 0, kind: Q_KINDS.PHOTON, energyMeV: 0.5 });
  stepQuantumReactions(lowStore, field);
  assert.equal(lowStore.aliveCount, 1);
  assert.equal(lowStore.kind[0], Q_KINDS.PHOTON, '0.5 MeV photon must NOT pair-produce');

  // 2. Super-threshold 2.0 MeV photon pair-produces e- + e+
  const highStore = new ParticleStore(16);
  highStore.addParticle({ x: 165, y: 100, vx: 4, vy: 0, kind: Q_KINDS.PHOTON, energyMeV: 2.0 });
  stepQuantumReactions(highStore, field);
  assert.equal(highStore.aliveCount, 2, '2.0 MeV photon near target should pair-produce e- + e+');

  // 3. e- + e+ annihilation produces 2 opposite-velocity photons
  const annStore = new ParticleStore(16);
  annStore.addParticle({ x: 100, y: 100, vx: 1, vy: 0, kind: Q_KINDS.ELECTRON });
  annStore.addParticle({ x: 100.5, y: 100, vx: -1, vy: 0, kind: Q_KINDS.POSITRON });
  stepQuantumReactions(annStore, field);
  assert.equal(annStore.aliveCount, 2);
  let photonCount = 0;
  for (let i = 0; i < annStore.count; i++) {
    if (annStore.alive[i] && annStore.kind[i] === Q_KINDS.PHOTON) photonCount++;
  }
  assert.equal(photonCount, 2, 'e- + e+ annihilation must emit 2 photons');

  // 4. Quark string force pulls paired quarks together
  const qStore = new ParticleStore(16);
  const qa = qStore.addParticle({ x: 140, y: 100, vx: 0, vy: 0, kind: Q_KINDS.QUARK, pairId: 1 });
  const qb = qStore.addParticle({ x: 160, y: 100, vx: 0, vy: 0, kind: Q_KINDS.QUARK, pairId: 1 });
  stepQuantumReactions(qStore, field, { dt: 0.1 });
  assert.ok(qStore.vx[qa] > 0 && qStore.vx[qb] < 0, 'Flux tube must pull separated quarks toward each other');

  // 5. WKB probability decreases exponentially with barrier width
  const pThin = wkbTunnelProbability(0.5, 2.5, 1);
  const pThick = wkbTunnelProbability(0.5, 2.5, 3);
  assert.ok(pThin > pThick && pThick > 0, 'WKB transmission must decay with barrier width');
});

test('v7 phase 2: quark string break stays bounded (<30 particles) and different pairIds do not cross-attract', () => {
  const field = new EMField2D(32, 20, 330, 200);
  const s = new ParticleStore(256);
  s.addParticle({ x: 130, y: 100, vx: -2.5, vy: 0, kind: Q_KINDS.QUARK, pairId: 1 });
  s.addParticle({ x: 175, y: 100, vx: 2.5, vy: 0, kind: Q_KINDS.QUARK, pairId: 1 });

  for (let t = 0; t < 200; t++) {
    stepBoris(s, field, { dt: 0.08, enableCoulomb: false, recordTrails: false });
    stepQuantumReactions(s, field, { dt: 0.08 });
  }
  assert.ok(s.aliveCount < 30, `Quark string break must not flood particles (got ${s.aliveCount})`);

  const iso = new ParticleStore(16);
  const q1 = iso.addParticle({ x: 50, y: 100, vx: 0, vy: 0, kind: Q_KINDS.QUARK, pairId: 10 });
  const q2 = iso.addParticle({ x: 200, y: 100, vx: 0, vy: 0, kind: Q_KINDS.QUARK, pairId: 20 });
  stepQuantumReactions(iso, field, { dt: 0.1 });
  assert.equal(iso.vx[q1], 0, 'Unpaired quarks with different pairIds must not attract');
  assert.equal(iso.vx[q2], 0, 'Unpaired quarks with different pairIds must not attract');
});

test('v7 phase 3: wkb_tunneling disables wrapBounds and quark_string preset stays bounded over 200 ticks', () => {
  const q = new QuantumEngine();
  q.loadPreset('wkb_tunneling');
  assert.equal(q.config.wrapBounds, false, 'wkb_tunneling should disable wrapBounds so reflected electrons exit');

  q.loadPreset('quark_string');
  assert.equal(q.config.wrapBounds, true, 'quark_string should keep wrapBounds enabled');
  q.step(200);
  assert.ok(q.store.aliveCount < 30, `quark_string preset must stay bounded (got ${q.store.aliveCount})`);
});

test('quantum boundary containment bounces particles off canvas walls by default', () => {
  const q = new QuantumEngine();
  q.clear();
  q.store.addParticle({ x: 325, y: 100, vx: 10, vy: 0, kind: Q_KINDS.ELECTRON, life: 500 });
  q.step(10);
  assert.equal(q.store.aliveCount, 1, 'Particle must remain alive after bouncing off wall');
  assert.ok(q.store.x[0] <= q.width - 1 && q.store.vx[0] < 0, 'Particle hitting right wall must bounce back');
});
