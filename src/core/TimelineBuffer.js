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
    world.vx.fill(0);
    world.vy.fill(0);
    world.wakeAll();
    return frame.tick;
  }
}
