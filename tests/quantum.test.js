import test from 'node:test';
import assert from 'node:assert/strict';
import { ParticleStore, Q_KINDS } from '../src/engines/quantum/ParticleStore.js';
import { EMField2D } from '../src/engines/quantum/EMField2D.js';
import { stepBoris } from '../src/engines/quantum/boris.js';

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
