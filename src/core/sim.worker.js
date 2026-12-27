import { createDefaultRegistry } from '../materials/definitions.js';
import { World } from './World.js';
import { Simulation } from './Simulation.js';

let registry = createDefaultRegistry();
let world = null;
let sim = null;
let busy = false;

self.onmessage = (e) => {
  const msg = e.data;
  if (!msg) return;

  if (msg.type === 'init') {
    registry = createDefaultRegistry();
    world = new World(registry, msg.width, msg.height);
    if (Array.isArray(msg.customMaterials)) {
      for (const cm of msg.customMaterials) registry.registerCustom(cm);
    }
    sim = new Simulation(world);
    busy = false;
    return;
  }

  if (!world || !sim) return;

  if (msg.type === 'step') {
    if (busy) return;
    busy = true;
    world.grid.set(msg.grid);
    world.life.set(msg.life);
    world.state.set(msg.state);
    world.heat.set(msg.heat);
    world.vx.set(msg.vx);
    world.vy.set(msg.vy);
    if (msg.rx) world.rx.set(msg.rx);
    if (msg.ry) world.ry.set(msg.ry);
    world.gravity = msg.gravity;
    world.ambientTemp = msg.ambientTemp;
    world.nightMode = Boolean(msg.nightMode);
    if (msg.physics) Object.assign(world.physics, msg.physics);
    if (Array.isArray(msg.machines)) world.machines.deserialize(msg.machines);
    if (Array.isArray(msg.critters)) world.critters.deserialize(msg.critters);
    if (Array.isArray(msg.particles) && world.particles) {
      world.particles.items = msg.particles.map((p) => ({ ...p }));
    }
    world.activeChunks.fill(0);
    world.nextActiveChunks.fill(0);
    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        if (world.grid[world.idx(x, y)] !== 0) world.wake(x, y);
      }
    }

    const steps = msg.steps || 1;
    for (let n = 0; n < steps; n++) sim.step();

    const gridOut = world.grid.slice();
    const lifeOut = world.life.slice();
    const stateOut = world.state.slice();
    const heatOut = world.heat.slice();
    const vxOut = world.vx.slice();
    const vyOut = world.vy.slice();
    const rxOut = world.rx.slice();
    const ryOut = world.ry.slice();
    const macroSnap = sim.macro.exportSnapshot();

    self.postMessage(
      {
        type: 'frame',
        epoch: msg.epoch,
        tick: sim.tick,
        soundFlags: world.soundFlags,
        grid: gridOut,
        life: lifeOut,
        state: stateOut,
        heat: heatOut,
        vx: vxOut,
        vy: vyOut,
        rx: rxOut,
        ry: ryOut,
        machines: world.machines.serialize(),
        critters: world.critters.serialize(),
        particles: world.particles ? world.particles.items.map((p) => ({ ...p })) : [],
        laserBeams: world.laserBeams.slice(),
        macro: macroSnap,
      },
      [
        gridOut.buffer, lifeOut.buffer, stateOut.buffer, heatOut.buffer,
        vxOut.buffer, vyOut.buffer, rxOut.buffer, ryOut.buffer,
        macroSnap.mass.buffer, macroSnap.charge.buffer, macroSnap.solidRatio.buffer,
        macroSnap.pressure.buffer, macroSnap.airVx.buffer, macroSnap.airVy.buffer,
        macroSnap.gx.buffer, macroSnap.gy.buffer, macroSnap.ex.buffer, macroSnap.ey.buffer,
        macroSnap.dmMass.buffer,
      ]
    );
    world.soundFlags = 0;
    busy = false;
  }
};
