import { ParticleStore, Q_KINDS } from './ParticleStore.js';
import { EMField2D } from './EMField2D.js';
import { stepBoris } from './boris.js';
import { stepQuantumReactions } from './reactions.js';
import { QuantumRenderer } from './QuantumRenderer.js';
import { QUANTUM_PRESETS, loadQuantumPreset } from './quantumPresets.js';

const QUANTUM_PALETTE = [
  { id: 'electron', name: 'Electron (e⁻)', color: '#38bdf8', kind: Q_KINDS.ELECTRON },
  { id: 'positron', name: 'Positron (e⁺)', color: '#fb7185', kind: Q_KINDS.POSITRON },
  { id: 'proton', name: 'Proton (p⁺)', color: '#ef4444', kind: Q_KINDS.PROTON },
  { id: 'neutron', name: 'Neutron (n⁰)', color: '#cbd5e1', kind: Q_KINDS.NEUTRON },
  { id: 'photon', name: 'Gamma Photon (2 MeV)', color: '#facc15', kind: Q_KINDS.PHOTON, energyMeV: 2.0 },
  { id: 'neutrino', name: 'Neutrino (ν)', color: '#34d399', kind: Q_KINDS.NEUTRINO },
  { id: 'quark', name: 'Quark (u/d)', color: '#c084fc', kind: Q_KINDS.QUARK },
  { id: 'dipole_magnet', name: 'Dipole Magnet', color: '#0284c7', element: { type: 'dipoleMagnet', r: 26, bz: 0.9 } },
  { id: 'target', name: 'Heavy Target', color: '#f59e0b', element: { type: 'target', w: 14, h: 48 } },
  { id: 'barrier', name: 'WKB Barrier', color: '#94a3b8', element: { type: 'barrierWall', w: 6, h: 72, v0: 2.2 } },
  { id: 'eraser', name: 'Eraser', color: '#f87171', isEraser: true },
];

/**
 * Scale 3 (Continuous Charged Particles + Signed E/B Field Collider) EngineHost adapter.
 */
export class QuantumEngine {
  constructor({ capacity = 1500, width = 330, height = 200 } = {}) {
    this.id = 'quantum';
    this.label = 'Quantum (Collider)';
    this.width = width;
    this.height = height;
    this.store = new ParticleStore(capacity);
    this.field = new EMField2D(64, 40, width, height);
    this.renderer = new QuantumRenderer();
    this.config = {
      dt: 0.08,
      kCoulomb: 2.0,
      eps: 1.5,
      enableCoulomb: true,
      wrapBounds: false,
      bounceBounds: true,
    };
    this.loadPreset('cyclotron');
  }

  step(dtScale = 1) {
    const steps = Math.max(1, Math.round(dtScale));
    for (let s = 0; s < steps; s++) {
      stepBoris(this.store, this.field, this.config);
      stepQuantumReactions(this.store, this.field, { dt: this.config.dt });
    }
    return this.store.tick;
  }

  render(ctx, width = this.width, height = this.height, viewState = {}) {
    this.renderer.render(ctx, this.store, this.field, width, height, viewState);
  }

  clear() {
    this.store.clear();
    this.field.clear();
  }

  handlePointer(type, pos, toolState = {}) {
    if (!pos) return false;
    const spec = QUANTUM_PALETTE.find((p) => p.id === toolState.quantumItem) || QUANTUM_PALETTE[0];
    if (spec.isEraser) {
      if (type !== 'down' && type !== 'move') return false;
      let removed = false;
      for (let i = this.store.count - 1; i >= 0; i--) {
        if (!this.store.alive[i]) continue;
        const dx = this.store.x[i] - pos.x;
        const dy = this.store.y[i] - pos.y;
        if (dx * dx + dy * dy <= 64) {
          this.store.removeParticle(i);
          removed = true;
          break;
        }
      }
      if (!removed) {
        for (let k = this.field.elements.length - 1; k >= 0; k--) {
          const el = this.field.elements[k];
          const r = el.r ?? Math.max(el.w ?? 16, el.h ?? 16) * 0.5;
          if (Math.hypot(el.x - pos.x, el.y - pos.y) <= r) {
            this.field.elements.splice(k, 1);
            this.field.rebuildStaticFields();
            removed = true;
            break;
          }
        }
      }
      return removed;
    }
    if (spec.element) {
      if (type === 'down') {
        this.field.addElement({ ...spec.element, x: pos.x, y: pos.y });
        return true;
      }
      return false;
    }
    if ((type === 'down' && toolState.shapeMode !== 'throw') || (type === 'up' && toolState.shapeMode === 'throw')) {
      this.store.addParticle({
        x: pos.x,
        y: pos.y,
        vx: toolState.vx ?? (spec.kind === Q_KINDS.PHOTON ? 5 : 2.5),
        vy: toolState.vy ?? 0,
        kind: spec.kind,
        energyMeV: spec.energyMeV ?? null,
        life: 800,
      });
      return true;
    }
    return false;
  }

  getPalette() {
    return QUANTUM_PALETTE;
  }

  getPresets() {
    return QUANTUM_PRESETS;
  }

  loadPreset(presetId) {
    return loadQuantumPreset(this.store, this.field, presetId, this.config);
  }

  getStats() {
    return {
      tick: this.store.tick,
      totalFilled: this.store.aliveCount,
      particleCount: this.store.aliveCount,
      flashes: this.store.flashes.length,
      elements: this.field.elements.length,
    };
  }

  serialize() {
    return {
      engine: 'quantum',
      version: 1,
      config: { ...this.config },
      field: this.field.serialize(),
      store: this.store.serialize(),
    };
  }

  deserialize(data) {
    if (!data) return;
    if (data.config && typeof data.config === 'object') Object.assign(this.config, data.config);
    if (data.field) this.field.deserialize(data.field);
    if (data.store) this.store.deserialize(data.store);
  }
}
