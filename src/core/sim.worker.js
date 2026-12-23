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
    world.gravity = msg.gravity;
    world.ambientTemp = msg.ambientTemp;
    if (msg.physics) Object.assign(world.physics, msg.physics);
    world.wakeAll();

    const steps = msg.steps || 1;
    for (let n = 0; n < steps; n++) sim.step();

    const gridOut = world.grid.slice();
    const lifeOut = world.life.slice();
    const stateOut = world.state.slice();
    const heatOut = world.heat.slice();
    const vxOut = world.vx.slice();
    const vyOut = world.vy.slice();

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
      },
      [gridOut.buffer, lifeOut.buffer, stateOut.buffer, heatOut.buffer, vxOut.buffer, vyOut.buffer]
    );
    world.soundFlags = 0;
    busy = false;
  }
};
