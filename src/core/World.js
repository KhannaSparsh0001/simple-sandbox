import { AMBIENT_TEMP, EMPTY_ID, ERASER_ID } from '../materials/registry.js';

export const DEFAULT_WIDTH = 330;
export const DEFAULT_HEIGHT = 200;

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
    this.updated = new Uint8Array(this.size);

    this.heat.fill(AMBIENT_TEMP);
    this.undoStack = [];
    this.redoStack = [];
    this.maxUndo = 30;
  }

  idx(x, y) {
    return y * this.width + x;
  }

  inside(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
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

    this.updated[a] = 1;
    this.updated[b] = 1;
  }

  setCell(x, y, materialId, lifeValue = 0, stateValue = 0) {
    if (!this.inside(x, y)) return;
    const i = this.idx(x, y);
    this.grid[i] = materialId;
    this.life[i] = lifeValue;
    this.state[i] = stateValue;
  }

  paintBrush(x, y, materialId, radius = 5, shapeMode = 'circle', rng = Math.random) {
    if (!this.inside(x, y)) return;
    const r = Math.max(1, radius);
    const def = materialId > 0 ? this.registry.get(materialId) : null;
    const fireId = this.registry.idOf('fire');
    const elecId = this.registry.idOf('electricity');
    const steamId = this.registry.idOf('steam');
    const lavaId = this.registry.idOf('lava');
    const plasmaId = this.registry.idOf('plasma');
    const acidId = this.registry.idOf('acid');

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (shapeMode === 'square' && Math.max(Math.abs(dx), Math.abs(dy)) > r) continue;
        if (shapeMode !== 'square' && dx * dx + dy * dy > r * r) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!this.inside(xx, yy)) continue;
        const i = this.idx(xx, yy);
        if (materialId === ERASER_ID) {
          this.grid[i] = EMPTY_ID;
          this.life[i] = 0;
          this.state[i] = 0;
          this.heat[i] = AMBIENT_TEMP;
        } else if (this.grid[i] === EMPTY_ID || def?.class === 'energy' || def?.class === 'tool') {
          this.grid[i] = materialId;
          this.state[i] = 0;
          if (materialId === fireId) {
            this.life[i] = 18 + rng() * 17;
            this.heat[i] = 200;
          } else if (materialId === plasmaId) {
            this.life[i] = 18 + rng() * 17;
            this.heat[i] = 400;
          } else if (materialId === elecId) {
            this.life[i] = 3;
          } else if (materialId === steamId) {
            this.life[i] = 120;
            this.heat[i] = 110;
          } else if (materialId === lavaId) {
            this.life[i] = 0;
            this.heat[i] = 650;
          } else if (materialId === acidId) {
            this.life[i] = 6;
          } else {
            this.life[i] = 0;
          }
        }
      }
    }
  }

  snapshot() {
    return {
      grid: this.grid.slice(),
      life: this.life.slice(),
      state: this.state.slice(),
      heat: this.heat.slice(),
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
    this.heat.fill(AMBIENT_TEMP);
  }

  countActiveCells() {
    let count = 0;
    for (let i = 0; i < this.size; i++) {
      if (this.grid[i] !== EMPTY_ID) count++;
    }
    return count;
  }
}
