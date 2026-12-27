import { Q_KINDS } from './ParticleStore.js';

export const QUANTUM_PRESETS = [
  { id: 'cyclotron', category: 'quantum', label: 'Cyclotron', description: 'e⁻ and e⁺ spiraling in opposite directions inside a uniform magnetic field + RF cavity.' },
  { id: 'ee_collider', category: 'quantum', label: 'e⁺e⁻ Head-On Collider', description: 'Colliding electrons and positrons annihilating into back-to-back gamma photons.' },
  { id: 'pair_threshold', category: 'quantum', label: 'Pair Production Threshold', description: '0.5 MeV vs 2.5 MeV photon beams hitting a heavy target (E ≥ 1.022 MeV required).' },
  { id: 'quark_string', category: 'quantum', label: 'Quark Flux-Tube String', description: 'Paired quarks bound by linear strong-force tension snapping into new quark pairs.' },
  { id: 'wkb_tunneling', category: 'quantum', label: 'WKB Tunneling Barrier', description: 'Electron beam hitting a potential barrier with exponential WKB transmission.' },
];

export function loadQuantumPreset(store, field, presetId, config = {}) {
  store.clear();
  field.clear();
  config.wrapBounds = false;
  config.bounceBounds = true;

  if (presetId === 'cyclotron') {
    field.uniformBz = 0.85;
    field.addElement({ type: 'detectorRing', x: 165, y: 100, r: 75 });
    field.addElement({ type: 'rfCavity', x: 165, y: 100, w: 18, h: 120, ex: 0.25, ey: 0 });
    for (let k = 0; k < 6; k++) {
      store.addParticle({ x: 165, y: 78 + k * 4, vx: 3.5, vy: 0, kind: Q_KINDS.ELECTRON, life: 2000 });
      store.addParticle({ x: 165, y: 122 - k * 4, vx: 3.5, vy: 0, kind: Q_KINDS.POSITRON, life: 2000 });
    }
    return true;
  }

  if (presetId === 'ee_collider') {
    field.addElement({ type: 'detectorRing', x: 165, y: 100, r: 40 });
    field.addElement({ type: 'detectorRing', x: 165, y: 100, r: 75 });
    field.addElement({ type: 'dipoleMagnet', x: 165, y: 100, r: 42, bz: 0.35 });
    for (let k = 0; k < 8; k++) {
      const y = 94 + k * 1.5;
      store.addParticle({ x: 75 - k * 5, y, vx: 5.5, vy: 0, kind: Q_KINDS.ELECTRON, life: 1200 });
      store.addParticle({ x: 255 + k * 5, y, vx: -5.5, vy: 0, kind: Q_KINDS.POSITRON, life: 1200 });
    }
    return true;
  }

  if (presetId === 'pair_threshold') {
    config.wrapBounds = false;
    config.bounceBounds = false;
    field.addElement({ type: 'target', x: 195, y: 100, w: 14, h: 90 });
    field.addElement({ type: 'dipoleMagnet', x: 245, y: 100, r: 45, bz: 0.6 });
    field.addElement({ type: 'detectorRing', x: 245, y: 100, r: 60 });
    for (let k = 0; k < 6; k++) {
      store.addParticle({ x: 60 + k * 12, y: 75, vx: 6, vy: 0, kind: Q_KINDS.PHOTON, energyMeV: 0.5, life: 400 });
      store.addParticle({ x: 60 + k * 12, y: 125, vx: 6, vy: 0, kind: Q_KINDS.PHOTON, energyMeV: 2.5, life: 400 });
    }
    return true;
  }

  if (presetId === 'quark_string') {
    config.wrapBounds = true;
    config.bounceBounds = false;
    field.addElement({ type: 'detectorRing', x: 165, y: 100, r: 65 });
    store.addParticle({ x: 155, y: 100, vx: -3.2, vy: 0.2, kind: Q_KINDS.QUARK, q: 2 / 3, pairId: 1, life: 2000 });
    store.addParticle({ x: 175, y: 100, vx: 3.2, vy: -0.2, kind: Q_KINDS.QUARK, q: -2 / 3, pairId: 1, life: 2000 });
    store.nextPairId = 2;
    return true;
  }

  if (presetId === 'wkb_tunneling') {
    config.wrapBounds = false;
    config.bounceBounds = false;
    field.addElement({ type: 'barrierWall', x: 175, y: 100, w: 6, h: 120, v0: 2.2 });
    for (let k = 0; k < 14; k++) {
      store.addParticle({ x: 65 + (k % 4) * 14, y: 55 + k * 7, vx: 4.8, vy: 0, kind: Q_KINDS.ELECTRON, life: 600 });
    }
    return true;
  }

  return false;
}
