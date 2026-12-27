import { AMBIENT_TEMP, EMPTY_ID, ERASER_ID } from '../materials/registry.js';
import { MachineManager } from '../entities/MachineManager.js';
import { CritterManager } from '../entities/CritterManager.js';
import { ParticleOverlay } from './ParticleOverlay.js';

export const DEFAULT_WIDTH = 330;
export const DEFAULT_HEIGHT = 200;

export function createPhysicsConfig(mode = 'earth') {
  if (mode === 'space') {
    return {
      mode: 'space',
      gravity: 0,
      vacuum: true,
      selfGravity: true,
      selfGravityStrength: 1,
      pressureEnabled: false,
      emEnabled: false,
      thermalScale: 0.5,
      impactHeating: true,
    };
  }
  if (mode === 'cosmos') {
    return {
      mode: 'cosmos',
      gravity: 0,
      vacuum: true,
      selfGravity: true,
      selfGravityStrength: 1,
      hubbleRate: 0.3,
      pressureEnabled: false,
      emEnabled: false,
      thermalScale: 0.5,
      impactHeating: true,
    };
  }
  if (mode === 'em') {
    return {
      mode: 'em',
      gravity: 0,
      vacuum: true,
      selfGravity: false,
      selfGravityStrength: 1,
      pressureEnabled: false,
      emEnabled: true,
      thermalScale: 1,
      impactHeating: false,
    };
  }
  if (mode === 'pressure') {
    return {
      mode: 'pressure',
      gravity: 1,
      vacuum: false,
      selfGravity: false,
      selfGravityStrength: 1,
      pressureEnabled: true,
      emEnabled: false,
      thermalScale: 1,
      impactHeating: false,
    };
  }
  return {
    mode: 'earth',
    gravity: 1,
    vacuum: false,
    selfGravity: false,
    selfGravityStrength: 1,
    pressureEnabled: false,
    emEnabled: false,
    thermalScale: 1,
    impactHeating: false,
  };
}

/**
 * Holds typed-array grid state, undo/redo history, and cell/brush helpers.
 */
export class World {
  constructor(registry, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT) {
    this.registry = registry;
    this.width = width;
    this.height = height;
    this.size = width * height;

    this.grid = new Uint8Array(this.size);
    this.life = new Uint8Array(this.size);
    this.state = new Uint8Array(this.size);
    this.heat = new Float32Array(this.size);
    this.vx = new Float32Array(this.size);
    this.vy = new Float32Array(this.size);
    this.rx = new Float32Array(this.size);
    this.ry = new Float32Array(this.size);
    this.updated = new Uint8Array(this.size);

    this.chunkSize = 16;
    this.chunksX = Math.ceil(this.width / this.chunkSize);
    this.chunksY = Math.ceil(this.height / this.chunkSize);
    this.activeChunks = new Uint8Array(this.chunksX * this.chunksY);
    this.nextActiveChunks = new Uint8Array(this.chunksX * this.chunksY);

    this.heat.fill(AMBIENT_TEMP);
    this.physics = createPhysicsConfig('earth');
    this.ambientTemp = AMBIENT_TEMP;
    this.particles = new ParticleOverlay(600);
    this.soundFlags = 0; // bit 1 = spark, bit 2 = sizzle, bit 4 = pop
    this.notes = '';
    this.labels = []; // [{ x, y, text }]
    this.laserBeams = []; // [{ x0, y0, x1, y1 }]
    this.machines = new MachineManager();
    this.critters = new CritterManager();
    this._nsStrokeId = 0;
    this.undoStack = [];
    this.redoStack = [];
    this.maxUndo = 30;
  }

  get gravity() {
    return this.physics.gravity;
  }

  set gravity(val) {
    this.physics.gravity = val;
  }

  setMode(mode) {
    this.physics = createPhysicsConfig(mode);
    if (mode === 'space' || mode === 'cosmos') {
      const amb = mode === 'cosmos' ? -270 : -200;
      this.ambientTemp = amb;
      for (let i = 0; i < this.size; i++) {
        if (this.grid[i] === EMPTY_ID) this.heat[i] = amb;
      }
    } else if (this.ambientTemp <= -150) {
      this.ambientTemp = AMBIENT_TEMP;
      for (let i = 0; i < this.size; i++) {
        if (this.grid[i] === EMPTY_ID) this.heat[i] = AMBIENT_TEMP;
      }
    }
    this.wakeAll();
  }

  resetPhysics() {
    this.physics = createPhysicsConfig('earth');
    this.ambientTemp = AMBIENT_TEMP;
    this.wakeAll();
  }

  idx(x, y) {
    return y * this.width + x;
  }

  inside(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  wake(x, y) {
    if (!this.inside(x, y)) return;
    const cx = x >> 4;
    const cy = y >> 4;
    const c = cy * this.chunksX + cx;
    this.activeChunks[c] = 1;
    this.nextActiveChunks[c] = 1;
    if ((x & 15) === 0 && cx > 0) this.nextActiveChunks[c - 1] = 1;
    if ((x & 15) === 15 && cx + 1 < this.chunksX) this.nextActiveChunks[c + 1] = 1;
    if ((y & 15) === 0 && cy > 0) this.nextActiveChunks[c - this.chunksX] = 1;
    if ((y & 15) === 15 && cy + 1 < this.chunksY) this.nextActiveChunks[c + this.chunksX] = 1;
  }

  wakeAll() {
    this.activeChunks.fill(1);
    this.nextActiveChunks.fill(1);
  }

  swap(a, b) {
    let t = this.grid[a];
    this.grid[a] = this.grid[b];
    this.grid[b] = t;

    t = this.life[a];
    this.life[a] = this.life[b];
    this.life[b] = t;

    t = this.state[a];
    this.state[a] = this.state[b];
    this.state[b] = t;

    t = this.heat[a];
    this.heat[a] = this.heat[b];
    this.heat[b] = t;

    t = this.vx[a];
    this.vx[a] = this.vx[b];
    this.vx[b] = t;

    t = this.vy[a];
    this.vy[a] = this.vy[b];
    this.vy[b] = t;

    t = this.rx[a];
    this.rx[a] = this.rx[b];
    this.rx[b] = t;

    t = this.ry[a];
    this.ry[a] = this.ry[b];
    this.ry[b] = t;

    this.updated[a] = 1;
    this.updated[b] = 1;
    this.wake(a % this.width, (a / this.width) | 0);
    this.wake(b % this.width, (b / this.width) | 0);
  }

  setCell(x, y, materialId, lifeValue = 0, stateValue = 0) {
    if (!this.inside(x, y)) return;
    const i = this.idx(x, y);
    this.grid[i] = materialId;
    this.life[i] = lifeValue;
    this.state[i] = stateValue;
    this.vx[i] = 0;
    this.vy[i] = 0;
    this.rx[i] = 0;
    this.ry[i] = 0;
    this.heat[i] = this.ambientTemp;
    this.wake(x, y);
  }

  paintBrush(x, y, materialId, radius = 5, shapeMode = 'circle', rng = Math.random, dir = 0) {
    if (!this.inside(x, y)) return;
    if (materialId === this.registry.idOf('neutronstar')) {
      this._nsStrokeId = (this._nsStrokeId % 250) + 1;
    }
    const r = Math.max(1, radius);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (shapeMode === 'square' && Math.max(Math.abs(dx), Math.abs(dy)) > r) continue;
        if (shapeMode !== 'square' && dx * dx + dy * dy > r * r) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (this.inside(xx, yy)) {
          this._applyCellBrush(xx, yy, materialId, rng, dir);
        }
      }
    }
  }

  _applyCellBrush(x, y, materialId, rng = Math.random, dir = 0) {
    const i = this.idx(x, y);
    const existingId = this.grid[i];
    const def = materialId > 0 ? this.registry.get(materialId) : null;
    const existingDef = existingId > 0 ? this.registry.get(existingId) : null;
    if (materialId === ERASER_ID) {
      this.machines?.removeAt(this, x, y);
      this.grid[i] = EMPTY_ID;
      this.life[i] = 0;
      this.state[i] = 0;
      this.vx[i] = 0;
      this.vy[i] = 0;
      this.rx[i] = 0;
      this.ry[i] = 0;
      this.heat[i] = this.ambientTemp;
      this.wake(x, y);
      return;
    }
    const canPaintOver =
      existingId === EMPTY_ID ||
      def?.class === 'energy' ||
      def?.class === 'tool' ||
      existingDef?.class === 'gas' ||
      (existingDef?.class === 'liquid' && (def?.class === 'critter' || def?.class === 'powder' || def?.class === 'liquid' || materialId === this.registry.idOf('algae'))) ||
      (materialId === this.registry.idOf('worm') && (existingId === this.registry.idOf('dirt') || existingId === this.registry.idOf('clay')));

    if (canPaintOver) {
      this.grid[i] = materialId;
      this.vx[i] = 0;
      this.vy[i] = 0;
      this.rx[i] = 0;
      this.ry[i] = 0;
      this.heat[i] = this.ambientTemp;
      if (
        materialId === this.registry.idOf('conveyor') ||
        materialId === this.registry.idOf('fan') ||
        materialId === this.registry.idOf('piston')
      ) {
        this.state[i] = dir & 3;
      } else {
        this.state[i] = 0;
      }
      if (materialId === this.registry.idOf('fire')) {
        this.life[i] = 18 + rng() * 17;
        this.heat[i] = 200;
      } else if (materialId === this.registry.idOf('plasma')) {
        this.life[i] = 18 + rng() * 17;
        this.heat[i] = 400;
      } else if (materialId === this.registry.idOf('electricity')) {
        this.life[i] = 3;
      } else if (materialId === this.registry.idOf('steam')) {
        this.life[i] = 120;
        this.heat[i] = 110;
      } else if (materialId === this.registry.idOf('lava')) {
        this.life[i] = 0;
        this.heat[i] = 650;
      } else if (materialId === this.registry.idOf('acid')) {
        this.life[i] = 6;
      } else if (materialId === this.registry.idOf('neutronstar')) {
        this.life[i] = this._nsStrokeId || 1;
      } else if (def?.class === 'critter') {
        this.life[i] = 180;
        this.state[i] = rng() < 0.5 ? 0 : 1;
      } else {
        this.life[i] = 0;
      }
      this.wake(x, y);
    }
  }

  paintRect(x0, y0, x1, y1, materialId, rng = Math.random) {
    const minX = Math.max(0, Math.min(x0, x1));
    const maxX = Math.min(this.width - 1, Math.max(x0, x1));
    const minY = Math.max(0, Math.min(y0, y1));
    const maxY = Math.min(this.height - 1, Math.max(y0, y1));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        this._applyCellBrush(x, y, materialId, rng);
      }
    }
  }

  paintSpray(x, y, materialId, radius = 5, density = 0.15, rng = Math.random) {
    if (!this.inside(x, y)) return 0;
    const r = Math.max(1, radius);
    let placed = 0;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        if (rng() > density) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (this.inside(xx, yy)) {
          this._applyCellBrush(xx, yy, materialId, rng);
          placed++;
        }
      }
    }
    return placed;
  }

  floodFill(startX, startY, materialId, rng = Math.random) {
    if (!this.inside(startX, startY)) return 0;
    const targetId = this.grid[this.idx(startX, startY)];
    const replacementId = materialId === ERASER_ID ? EMPTY_ID : materialId;
    if (targetId === replacementId) return 0;

    const visited = new Uint8Array(this.size);
    const stack = [startX, startY];
    let filled = 0;

    while (stack.length > 0) {
      const y = stack.pop();
      const x = stack.pop();
      if (!this.inside(x, y)) continue;
      const i = this.idx(x, y);
      if (visited[i] || this.grid[i] !== targetId) continue;
      visited[i] = 1;

      if (materialId === ERASER_ID) {
        this.grid[i] = EMPTY_ID;
        this.life[i] = 0;
        this.state[i] = 0;
        this.vx[i] = 0;
        this.vy[i] = 0;
        this.heat[i] = this.ambientTemp;
        this.wake(x, y);
      } else {
        this.grid[i] = replacementId;
        this.state[i] = 0;
        this.life[i] = replacementId === this.registry.idOf('acid') ? 6 : 0;
        if (replacementId === this.registry.idOf('lava')) this.heat[i] = 650;
        else if (replacementId === this.registry.idOf('steam')) {
          this.heat[i] = 110;
          this.life[i] = 120;
        } else if (replacementId === this.registry.idOf('fire')) {
          this.heat[i] = 200;
          this.life[i] = 18 + rng() * 17;
        }
        this.wake(x, y);
      }
      filled++;
      stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
    }
    return filled;
  }

  copyRegion(x0, y0, x1, y1) {
    const minX = Math.max(0, Math.min(x0, x1));
    const maxX = Math.min(this.width - 1, Math.max(x0, x1));
    const minY = Math.max(0, Math.min(y0, y1));
    const maxY = Math.min(this.height - 1, Math.max(y0, y1));
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    const size = w * h;
    const grid = new Uint8Array(size);
    const life = new Uint8Array(size);
    const state = new Uint8Array(size);
    const heat = new Float32Array(size);
    const vx = new Float32Array(size);
    const vy = new Float32Array(size);

    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const src = this.idx(minX + dx, minY + dy);
        const dst = dy * w + dx;
        grid[dst] = this.grid[src];
        life[dst] = this.life[src];
        state[dst] = this.state[src];
        heat[dst] = this.heat[src];
        vx[dst] = this.vx[src];
        vy[dst] = this.vy[src];
      }
    }
    return { width: w, height: h, grid, life, state, heat, vx, vy };
  }

  pasteRegion(startX, startY, clip) {
    if (!clip || !clip.width || !clip.height) return 0;
    let pasted = 0;
    for (let dy = 0; dy < clip.height; dy++) {
      for (let dx = 0; dx < clip.width; dx++) {
        const tx = startX + dx;
        const ty = startY + dy;
        if (!this.inside(tx, ty)) continue;
        const src = dy * clip.width + dx;
        const m = clip.grid[src];
        if (m === EMPTY_ID) continue;
        const dst = this.idx(tx, ty);
        this.grid[dst] = m;
        this.life[dst] = clip.life[src];
        this.state[dst] = clip.state[src];
        this.heat[dst] = clip.heat[src];
        this.vx[dst] = clip.vx ? clip.vx[src] : 0;
        this.vy[dst] = clip.vy ? clip.vy[src] : 0;
        this.wake(tx, ty);
        pasted++;
      }
    }
    return pasted;
  }

  snapshot() {
    return {
      grid: this.grid.slice(),
      life: this.life.slice(),
      state: this.state.slice(),
      heat: this.heat.slice(),
      vx: this.vx.slice(),
      vy: this.vy.slice(),
      machines: this.machines ? this.machines.serialize() : [],
      critters: this.critters ? this.critters.serialize() : [],
      labels: this.labels.map((l) => ({ ...l })),
      notes: this.notes || '',
      ambientTemp: this.ambientTemp,
      physics: { ...this.physics },
    };
  }

  pushUndo() {
    this.undoStack.push(this.snapshot());
    if (this.undoStack.length > this.maxUndo) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  restore(snap) {
    this.grid.set(snap.grid);
    this.life.set(snap.life);
    if (snap.state) this.state.set(snap.state);
    else this.state.fill(0);
    this.heat.set(snap.heat);
    if (snap.vx) this.vx.set(snap.vx);
    else this.vx.fill(0);
    if (snap.vy) this.vy.set(snap.vy);
    else this.vy.fill(0);
    if (this.machines && Array.isArray(snap.machines)) {
      this.machines.deserialize(snap.machines);
    }
    if (this.critters && Array.isArray(snap.critters)) {
      this.critters.deserialize(snap.critters);
    }
    if (Array.isArray(snap.labels)) {
      this.labels = snap.labels.map((l) => ({ ...l }));
    }
    if (typeof snap.notes === 'string') {
      this.notes = snap.notes;
    }
    if (Number.isFinite(snap.ambientTemp)) {
      this.ambientTemp = snap.ambientTemp;
    }
    if (snap.physics && typeof snap.physics === 'object') {
      Object.assign(this.physics, snap.physics);
    }
    this.wakeAll();
  }

  undo() {
    if (!this.undoStack.length) return false;
    this.redoStack.push(this.snapshot());
    this.restore(this.undoStack.pop());
    return true;
  }

  redo() {
    if (!this.redoStack.length) return false;
    this.undoStack.push(this.snapshot());
    this.restore(this.redoStack.pop());
    return true;
  }

  clear(recordUndo = true) {
    if (recordUndo) this.pushUndo();
    this.grid.fill(EMPTY_ID);
    this.life.fill(0);
    this.state.fill(0);
    this.heat.fill(this.ambientTemp);
    this.vx.fill(0);
    this.vy.fill(0);
    this.rx.fill(0);
    this.ry.fill(0);
    this.notes = '';
    this.labels = [];
    this.laserBeams = [];
    this.machines.clear();
    this.critters.clear();
    this.particles?.clear();
    this.activeChunks.fill(0);
    this.nextActiveChunks.fill(0);
  }

  addLabel(x, y, text) {
    const clean = String(text || '').trim().slice(0, 32);
    if (!clean || !this.inside(x, y)) return null;
    const existing = this.labels.find((l) => Math.abs(l.x - x) <= 4 && Math.abs(l.y - y) <= 4);
    if (existing) {
      existing.x = x;
      existing.y = y;
      existing.text = clean;
      return existing;
    }
    const entry = { x, y, text: clean };
    this.labels.push(entry);
    return entry;
  }

  removeLabelNear(x, y, radius = 6) {
    const before = this.labels.length;
    this.labels = this.labels.filter((l) => Math.abs(l.x - x) > radius || Math.abs(l.y - y) > radius);
    return this.labels.length < before;
  }

  purgeMaterial(materialId) {
    let removed = 0;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const i = this.idx(x, y);
        if (this.grid[i] === materialId) {
          this.grid[i] = EMPTY_ID;
          this.life[i] = 0;
          this.state[i] = 0;
          this.vx[i] = 0;
          this.vy[i] = 0;
          this.heat[i] = this.ambientTemp;
          this.wake(x, y);
          removed++;
        }
      }
    }
    return removed;
  }

  countActiveCells() {
    let count = 0;
    for (let i = 0; i < this.size; i++) {
      if (this.grid[i] !== EMPTY_ID) count++;
    }
    return count;
  }
}
