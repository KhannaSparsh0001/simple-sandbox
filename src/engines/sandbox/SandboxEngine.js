import { createDefaultRegistry } from '../../materials/definitions.js';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, World } from '../../core/World.js';
import { Simulation } from '../../core/Simulation.js';
import { Renderer } from '../../rendering/Renderer.js';
import { TimelineBuffer } from '../../core/TimelineBuffer.js';
import { StatsTracker } from '../../core/StatsTracker.js';
import { PRESETS, loadPreset } from '../../core/presets/index.js';
import { loadWorldData, serializeWorld } from '../../persistence/worldStorage.js';

/**
 * Scale 1 (Cellular Grid) EngineHost adapter wrapping World, Simulation, and Renderer.
 */
export class SandboxEngine {
  constructor({
    registry = createDefaultRegistry(),
    width = DEFAULT_WIDTH,
    height = DEFAULT_HEIGHT,
    canvas = null,
    world = null,
    sim = null,
    renderer = null,
    rng = Math.random,
  } = {}) {
    this.id = 'sandbox';
    this.label = 'Sandbox (Grid CA)';
    this.registry = registry;
    this.world = world || new World(registry, width, height);
    this.sim = sim || new Simulation(this.world, rng);
    this.renderer = renderer || (canvas ? new Renderer(canvas, this.world) : null);
    this.timeline = new TimelineBuffer(120);
    this.stats = new StatsTracker(60);
  }

  step(dtScale = 1) {
    const steps = Math.max(1, Math.round(dtScale));
    for (let s = 0; s < steps; s++) {
      this.sim.step();
    }
    return this.sim.tick;
  }

  render(ctx = null, width = this.world.width, height = this.world.height, viewState = null) {
    if (!this.renderer && ctx?.canvas) {
      this.renderer = new Renderer(ctx.canvas, this.world);
    }
    if (!this.renderer) return;
    if (viewState?.overlayMode) {
      this.renderer.overlayMode = viewState.overlayMode;
    }
    if (typeof viewState?.nightMode === 'boolean') {
      this.renderer.nightMode = viewState.nightMode;
      this.world.nightMode = viewState.nightMode;
    }
    this.renderer.render(this.sim.tick, this.sim.macro);
  }

  clear(recordUndo = true) {
    this.world.clear(recordUndo);
    this.sim.macro.resetFields();
    this.sim.tick = 0;
    this.timeline.clear();
    this.stats.clear();
  }

  handlePointer(type, pos, toolState = {}) {
    if (!pos || !this.world.inside(pos.x, pos.y)) return false;
    const materialId = toolState.materialId ?? 1;
    const radius = toolState.brush ?? 4;
    const shapeMode = toolState.shapeMode ?? 'circle';
    const dir = toolState.dir ?? 0;
    if (type === 'down' || type === 'move') {
      if (shapeMode === 'fill' && type === 'down') {
        this.world.floodFill(pos.x, pos.y, materialId);
        return true;
      }
      if (shapeMode === 'spray') {
        this.world.paintSpray(pos.x, pos.y, materialId, radius);
        return true;
      }
      this.world.paintBrush(pos.x, pos.y, materialId, radius, shapeMode, Math.random, dir);
      return true;
    }
    return false;
  }

  getPalette() {
    return this.registry.all ? this.registry.all() : this.registry.materials || [];
  }

  getPresets() {
    return PRESETS;
  }

  loadPreset(presetId) {
    const ok = loadPreset(this.world, presetId);
    if (ok) {
      this.sim.tick = 0;
      this.sim.macro.resetFields();
      this.timeline.clear();
      this.stats.clear();
      this.timeline.record(this.world, 0);
    }
    return ok;
  }

  getStats() {
    return this.stats.collectSnapshot(this.world, this.sim.tick, this.sim.macro);
  }

  serialize() {
    return serializeWorld(this.world);
  }

  deserialize(data) {
    loadWorldData(this.world, data);
    this.sim.tick = 0;
    this.sim.macro.resetFields();
    this.world.wakeAll();
  }
}
