/**
 * Ring buffer of lightweight world snapshots for frame-by-frame timeline scrubbing.
 */
export class TimelineBuffer {
  constructor(maxFrames = 120) {
    this.maxFrames = maxFrames;
    this.frames = [];
  }

  get length() {
    return this.frames.length;
  }

  clear() {
    this.frames = [];
  }

  record(world, tick = 0) {
    this.frames.push({
      tick,
      grid: world.grid.slice(),
      life: world.life.slice(),
      state: world.state.slice(),
      heat: world.heat.slice(),
      vx: world.vx.slice(),
      vy: world.vy.slice(),
      particles: world.particles ? world.particles.items.map((p) => ({ ...p })) : [],
      machines: world.machines ? world.machines.serialize() : [],
      critters: world.critters ? world.critters.serialize() : [],
    });
    if (this.frames.length > this.maxFrames) {
      this.frames.shift();
    }
  }

  getFrame(index) {
    if (index < 0 || index >= this.frames.length) return null;
    return this.frames[index];
  }

  restore(world, index) {
    const frame = this.getFrame(index);
    if (!frame) return null;
    world.grid.set(frame.grid);
    world.life.set(frame.life);
    world.state.set(frame.state);
    world.heat.set(frame.heat);
    if (frame.vx) world.vx.set(frame.vx);
    else world.vx.fill(0);
    if (frame.vy) world.vy.set(frame.vy);
    else world.vy.fill(0);
    if (world.machines && Array.isArray(frame.machines)) {
      world.machines.deserialize(frame.machines);
    }
    if (world.critters && Array.isArray(frame.critters)) {
      world.critters.deserialize(frame.critters);
    }
    if (world.particles) {
      world.particles.items = Array.isArray(frame.particles) ? frame.particles.map((p) => ({ ...p })) : [];
    }
    world.wakeAll();
    return frame.tick;
  }
}
