import { BODY_KINDS, BodyStore } from './BodyStore.js';
import { predictOrbit, stepVerlet } from './integrator.js';
import { spawnGalaxy } from './barnesHut.js';
import { CosmosRenderer } from './CosmosRenderer.js';
import { COSMOS_PRESETS, loadCosmosPreset } from './cosmosPresets.js';

const COSMOS_PALETTE = [
  { id: 'dust', name: 'Cosmic Dust', color: '#cbd5e1', kind: BODY_KINDS.DUST, mass: 0.5, radius: 0.6, temp: 120 },
  { id: 'asteroid', name: 'Asteroid', color: '#94a3b8', kind: BODY_KINDS.ASTEROID, mass: 0.4, radius: 0.8, temp: 180 },
  { id: 'planet', name: 'Planet', color: '#60a5fa', kind: BODY_KINDS.PLANET, mass: 2.0, radius: 1.4, temp: 288 },
  { id: 'gas_giant', name: 'Gas Giant', color: '#f59e0b', kind: BODY_KINDS.GAS_GIANT, mass: 18, radius: 2.4, temp: 140 },
  { id: 'star', name: 'Star', color: '#fde047', kind: BODY_KINDS.STAR, mass: 300, radius: 3.4, temp: 5800, lum: 1, fuel: 150 },
  { id: 'white_dwarf', name: 'White Dwarf', color: '#e0f2fe', kind: BODY_KINDS.WHITE_DWARF, mass: 120, radius: 1.1, temp: 18000, lum: 0.3 },
  { id: 'neutron_star', name: 'Neutron Star', color: '#7dd3fc', kind: BODY_KINDS.NEUTRON_STAR, mass: 220, radius: 0.9, temp: 45000, lum: 0.8, spin: 1 },
  { id: 'black_hole', name: 'Black Hole', color: '#7c3aed', kind: BODY_KINDS.BLACK_HOLE, mass: 650, radius: 2.0, temp: 0 },
  { id: 'dark_matter', name: 'Dark Matter', color: '#a855f7', kind: BODY_KINDS.DARK_MATTER, mass: 40, radius: 1.5, temp: 0 },
  { id: 'eraser', name: 'Erase Body', color: '#f87171', isEraser: true },
];

const KIND_NAMES = [
  'Dust', 'Asteroid', 'Planet', 'Gas Giant', 'Star',
  'White Dwarf', 'Neutron Star', 'Black Hole', 'Dark Matter',
];

/**
 * Compute one-way cross-scale zoom-in target from an inspected Cosmos body.
 */
export function buildBridgeTarget(bodyInfo) {
  if (!bodyInfo) return null;
  const k = bodyInfo.kind;
  if (k === BODY_KINDS.ASTEROID || k === BODY_KINDS.PLANET || k === BODY_KINDS.GAS_GIANT) {
    const celsius = Math.max(-270, Math.min(900, Math.round((bodyInfo.temp ?? 288) - 273)));
    const presetHint = celsius < -10 ? 'ice' : celsius > 120 ? 'volcanic' : 'temperate';
    return {
      engine: 'sandbox',
      label: 'Inspect Surface → Sandbox',
      gravity: k === BODY_KINDS.ASTEROID ? 0 : 1,
      ambientTemp: celsius,
      presetHint,
    };
  }
  if (k === BODY_KINDS.STAR || k === BODY_KINDS.WHITE_DWARF || k === BODY_KINDS.NEUTRON_STAR || k === BODY_KINDS.BLACK_HOLE) {
    const energyMeV = Number(Math.max(1.2, Math.min(8, (bodyInfo.temp || 5800) / 2500)).toFixed(2));
    return {
      engine: 'quantum',
      label: 'Inspect Core → Quantum',
      energyMeV,
      particleCount: 16,
      uniformBz: k === BODY_KINDS.NEUTRON_STAR ? 1.8 : 0.7,
    };
  }
  return null;
}

/**
 * Scale 2 (Continuous N-Body Astrophysics & Cosmology) EngineHost adapter.
 */
export class CosmosEngine {
  constructor({ capacity = 2048 } = {}) {
    this.id = 'cosmos';
    this.label = 'Cosmos (N-Body)';
    this.store = new BodyStore(capacity);
    this.renderer = new CosmosRenderer();
    this.config = {
      G: 1,
      eps: 0.5,
      dt: 0.04,
      hubbleRate: 0,
      gwDamping: 0,
      enableStellar: true,
      enableRoche: true,
      fuelBurnRate: 0.0002,
      bounceBounds: true,
    };
    this.viewWidth = 330;
    this.viewHeight = 200;
    this.loadPreset('solar_system');
  }

  step(dtScale = 1) {
    const steps = Math.max(1, Math.round(dtScale));
    const hw = (this.viewWidth * 0.5) / this.renderer.zoom;
    const hh = (this.viewHeight * 0.5) / this.renderer.zoom;
    const bounds = this.config.bounceBounds && this.config.hubbleRate === 0
      ? {
          minX: this.renderer.camX - hw,
          maxX: this.renderer.camX + hw,
          minY: this.renderer.camY - hh,
          maxY: this.renderer.camY + hh,
        }
      : null;
    for (let s = 0; s < steps; s++) {
      stepVerlet(this.store, { ...this.config, bounds });
    }
    return this.store.tick;
  }

  render(ctx, width = 330, height = 200, viewState = {}) {
    this.viewWidth = width;
    this.viewHeight = height;
    this.renderer.render(ctx, this.store, width, height, viewState);
  }

  clear() {
    this.store.clear();
    this.renderer.selectedBody = -1;
    this.config.hubbleRate = 0;
  }

  predictOrbit(screenX, screenY, vx, vy, steps = 54, width = 330, height = 200) {
    const { wx, wy } = this.renderer.screenToWorld(screenX, screenY, width, height);
    const pts = predictOrbit(this.store, wx, wy, vx, vy, steps, this.config);
    return pts.map((p) => {
      const s = this.renderer.worldToScreen(p.x, p.y, width, height);
      return { x: s.sx, y: s.sy };
    });
  }

  handlePointer(type, pos, toolState = {}) {
    if (!pos) return false;
    const width = toolState.width ?? 330;
    const height = toolState.height ?? 200;
    const { wx, wy } = this.renderer.screenToWorld(pos.x, pos.y, width, height);
    const spec = COSMOS_PALETTE.find((p) => p.id === toolState.cosmosItem) || COSMOS_PALETTE[2];

    if (toolState.inspect) {
      if (type === 'down') {
        this.renderer.selectedBody = this.renderer.pickBodyAt(this.store, wx, wy, 10 / this.renderer.zoom);
        return true;
      }
      return false;
    }

    if (spec.isEraser) {
      if (type === 'down' || type === 'move') {
        const hit = this.renderer.pickBodyAt(this.store, wx, wy, 10 / this.renderer.zoom);
        if (hit !== -1) {
          this.store.removeBody(hit);
          if (this.renderer.selectedBody === hit) this.renderer.selectedBody = -1;
          return true;
        }
      }
      return false;
    }

    if (type === 'down' && toolState.shapeMode === 'galaxy') {
      spawnGalaxy(this.store, {
        cx: wx,
        cy: wy,
        radius: Math.max(24, (toolState.brush ?? 5) * 8),
        starCount: 160,
        dmCount: 80,
        G: this.config.G,
      });
      return true;
    }

    if (type === 'down' && toolState.shapeMode !== 'throw') {
      this.store.addBody({
        x: wx,
        y: wy,
        vx: toolState.vx ?? 0,
        vy: toolState.vy ?? 0,
        mass: spec.mass,
        radius: spec.radius,
        temp: spec.temp,
        lum: spec.lum ?? 0,
        fuel: spec.fuel ?? 0,
        spin: spec.spin ?? 0,
        kind: spec.kind,
      });
      return true;
    }

    if (type === 'up' && toolState.shapeMode === 'throw') {
      this.store.addBody({
        x: wx,
        y: wy,
        vx: toolState.vx ?? 0,
        vy: toolState.vy ?? 0,
        mass: spec.mass,
        radius: spec.radius,
        temp: spec.temp,
        lum: spec.lum ?? 0,
        fuel: spec.fuel ?? 0,
        spin: spec.spin ?? 0,
        kind: spec.kind,
      });
      return true;
    }

    return false;
  }

  getPalette() {
    return COSMOS_PALETTE;
  }

  getPresets() {
    return COSMOS_PRESETS;
  }

  loadPreset(presetId) {
    this.renderer.camX = 0;
    this.renderer.camY = 0;
    this.renderer.zoom = presetId === 'spiral_galaxy' ? 1.0 : 1.3;
    this.renderer.selectedBody = -1;
    return loadCosmosPreset(this.store, presetId, this.config);
  }

  getSelectedBodyInfo() {
    const i = this.renderer.selectedBody;
    if (i < 0 || i >= this.store.count || !this.store.alive[i]) return null;
    const kind = this.store.kind[i];
    return {
      idx: i,
      kind,
      kindName: KIND_NAMES[kind] || 'Body',
      x: this.store.x[i],
      y: this.store.y[i],
      speed: Math.hypot(this.store.vx[i], this.store.vy[i]),
      mass: this.store.mass[i],
      radius: this.store.radius[i],
      temp: this.store.temp[i],
      lum: this.store.lum[i],
      fuel: this.store.fuel[i],
    };
  }

  zoomAt(factor, sx, sy, width = 330, height = 200) {
    const before = this.renderer.screenToWorld(sx, sy, width, height);
    this.renderer.zoom = Math.max(0.15, Math.min(24, this.renderer.zoom * factor));
    const after = this.renderer.screenToWorld(sx, sy, width, height);
    this.renderer.camX += before.wx - after.wx;
    this.renderer.camY += before.wy - after.wy;
  }

  panBy(dsx, dsy) {
    this.renderer.camX -= dsx / this.renderer.zoom;
    this.renderer.camY -= dsy / this.renderer.zoom;
  }

  getStats() {
    const p = this.store.totalMomentum();
    return {
      tick: this.store.tick,
      totalFilled: this.store.aliveCount,
      bodyCount: this.store.aliveCount,
      totalEnergy: this.store.totalEnergy(this.config.G, this.config.eps),
      momentum: Math.hypot(p.px, p.py),
      angularMomentum: this.store.totalAngularMomentum(),
      ripples: this.store.ripples.length,
    };
  }

  serialize() {
    return {
      engine: 'cosmos',
      version: 1,
      config: { ...this.config },
      camera: { camX: this.renderer.camX, camY: this.renderer.camY, zoom: this.renderer.zoom },
      store: this.store.serialize(),
    };
  }

  deserialize(data) {
    if (!data) return;
    if (data.config && typeof data.config === 'object') Object.assign(this.config, data.config);
    if (data.camera && typeof data.camera === 'object') {
      this.renderer.camX = data.camera.camX ?? 0;
      this.renderer.camY = data.camera.camY ?? 0;
      this.renderer.zoom = data.camera.zoom ?? 1.6;
    }
    if (data.store) this.store.deserialize(data.store);
    this.renderer.selectedBody = -1;
  }
}
