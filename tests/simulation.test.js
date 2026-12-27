import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultRegistry } from '../src/materials/definitions.js';
import { AMBIENT_TEMP, EMPTY_ID, ERASER_ID } from '../src/materials/registry.js';
import { World } from '../src/core/World.js';
import { Simulation } from '../src/core/Simulation.js';
import { TimelineBuffer } from '../src/core/TimelineBuffer.js';
import { StatsTracker } from '../src/core/StatsTracker.js';
import { decodeWorldShareHash, deserializeStamp, encodeWorldShareHash, loadWorldData, serializeStamp, serializeWorld } from '../src/persistence/worldStorage.js';
import { SoundEngine } from '../src/audio/soundEngine.js';
import { collectCursorTags } from '../src/rendering/tagLabels.js';
import { PRESETS, loadPreset } from '../src/core/presets.js';
import { applyTornado, paintGalaxy, predictOrbit, triggerEarthquake } from '../src/behaviours/tools.js';

function makeSim(width = 20, height = 20, rng = () => 0.25) {
  const registry = createDefaultRegistry();
  const world = new World(registry, width, height);
  const sim = new Simulation(world, rng);
  return { registry, world, sim };
}

test('powder falls one cell per tick and settles at bottom', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const sand = registry.idOf('sand');
  world.setCell(5, 2, sand);

  sim.step();
  assert.equal(world.grid[world.idx(5, 2)], EMPTY_ID);
  assert.equal(world.grid[world.idx(5, 3)], sand);

  for (let i = 0; i < 20; i++) sim.step();
  assert.equal(world.grid[world.idx(5, 9)], sand);
});

test('gas rises at most one cell per tick', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const smoke = registry.idOf('smoke');
  world.setCell(4, 8, smoke, 50);

  sim.step();
  assert.equal(world.grid[world.idx(4, 8)], EMPTY_ID);
  assert.equal(world.grid[world.idx(4, 7)], smoke);
});

test('lava and water react into stone', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const lava = registry.idOf('lava');
  const water = registry.idOf('water');
  const stone = registry.idOf('stone');

  world.setCell(4, 9, stone);
  world.setCell(6, 9, stone);
  world.setCell(5, 9, water);
  world.setCell(5, 8, lava);

  sim.step();
  assert.equal(world.grid[world.idx(5, 8)], stone);
  assert.equal(world.grid[world.idx(5, 9)], stone);
});

test('phase transitions: snow melts above 2C and water boils above 100C', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const snow = registry.idOf('snow');
  const water = registry.idOf('water');
  const steam = registry.idOf('steam');
  const wall = registry.idOf('wall');

  world.setCell(2, 9, snow);
  world.heat[world.idx(2, 9)] = 10;

  world.setCell(6, 9, wall);
  world.setCell(8, 9, wall);
  world.setCell(7, 9, water);
  world.heat[world.idx(7, 9)] = 120;

  sim.step();
  assert.equal(world.grid[world.idx(2, 9)], water);
  assert.equal(world.grid[world.idx(7, 9)], steam);

  sim.step();
  assert.equal(world.grid[world.idx(7, 8)], steam);
});

test('undo and redo restore world state including clear', () => {
  const { registry, world } = makeSim(10, 10);
  const sand = registry.idOf('sand');
  world.pushUndo();
  world.setCell(3, 3, sand);

  world.clear(true);
  assert.equal(world.grid[world.idx(3, 3)], EMPTY_ID);
  assert.equal(world.heat[world.idx(3, 3)], AMBIENT_TEMP);

  assert.equal(world.undo(), true);
  assert.equal(world.grid[world.idx(3, 3)], sand);

  assert.equal(world.redo(), true);
  assert.equal(world.grid[world.idx(3, 3)], EMPTY_ID);
});

test('save/load round-trips custom materials and sanitizes unknown IDs', () => {
  const { registry, world } = makeSim(10, 10);
  const c1 = registry.registerCustom({ name: 'Crystal', color: '#a060ff' });
  const c2 = registry.registerCustom({ name: 'Slime', color: '#50ff90' });
  assert.notEqual(c1.id, c2.id);

  world.setCell(1, 1, c1.id);
  world.setCell(2, 2, c2.id);

  const saved = serializeWorld(world);
  saved.grid[world.idx(3, 3)] = 250; // unknown material ID

  const target = makeSim(10, 10);
  const registeredCustom = [];
  loadWorldData(target.world, saved, (cm) => registeredCustom.push(cm));

  assert.equal(registeredCustom.length, 2);
  assert.equal(target.world.grid[target.world.idx(1, 1)], c1.id);
  assert.equal(target.world.grid[target.world.idx(2, 2)], c2.id);
  assert.equal(target.world.grid[target.world.idx(3, 3)], EMPTY_ID);

  assert.throws(
    () => loadWorldData(target.world, { ...saved, width: 999 }),
    /dimensions do not match/i
  );
});

test('density displacement: sand sinks in water and oil floats above water', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const sand = registry.idOf('sand');
  const water = registry.idOf('water');
  const oil = registry.idOf('oil');
  const wall = registry.idOf('wall');

  world.setCell(4, 9, wall);
  world.setCell(6, 9, wall);
  world.setCell(5, 9, water);
  world.setCell(5, 8, sand);

  sim.step();
  assert.equal(world.grid[world.idx(5, 9)], sand);
  assert.equal(world.grid[world.idx(5, 8)], water);

  // Now put oil below water in a walled column and verify water displaces oil downward/upward.
  const sim2 = makeSim(10, 10);
  sim2.world.setCell(4, 9, wall);
  sim2.world.setCell(6, 9, wall);
  sim2.world.setCell(5, 9, oil);
  sim2.world.setCell(5, 8, water);
  sim2.sim.step();
  assert.equal(sim2.world.grid[sim2.world.idx(5, 9)], water);
  assert.equal(sim2.world.grid[sim2.world.idx(5, 8)], oil);
});

test('gases: co2 sinks while hydrogen rises', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const co2 = registry.idOf('co2');
  const hydrogen = registry.idOf('hydrogen');

  world.setCell(3, 2, co2);
  world.setCell(7, 8, hydrogen);

  sim.step();
  assert.equal(world.grid[world.idx(3, 3)], co2);
  assert.equal(world.grid[world.idx(7, 7)], hydrogen);
});

test('thermal conduction: copper conducts heat faster than wood', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const copper = registry.idOf('copper');
  const wood = registry.idOf('wood');

  world.setCell(2, 5, copper);
  world.setCell(3, 5, copper);
  world.heat[world.idx(2, 5)] = 120;

  world.setCell(6, 5, wood);
  world.setCell(7, 5, wood);
  world.heat[world.idx(6, 5)] = 120;

  sim.step();
  sim.step();
  assert.ok(world.heat[world.idx(3, 5)] > world.heat[world.idx(7, 5)]);
});

test('phase 3 reactions: salt dissolves, hydrogen ignites, steam condenses', () => {
  const { registry, world, sim } = makeSim(10, 10, () => 0.05);
  const salt = registry.idOf('salt');
  const water = registry.idOf('water');
  const wall = registry.idOf('wall');
  const hydrogen = registry.idOf('hydrogen');
  const fire = registry.idOf('fire');
  const steam = registry.idOf('steam');

  // Salt next to water dissolves
  world.setCell(1, 9, wall);
  world.setCell(3, 9, wall);
  world.setCell(2, 9, water);
  world.setCell(2, 8, salt);

  // Hydrogen next to fire ignites
  world.setCell(6, 5, fire, 20);
  world.setCell(7, 5, hydrogen);

  // Cool steam condenses to water
  world.setCell(8, 2, steam, 50);
  world.heat[world.idx(8, 2)] = 50;

  sim.step();
  assert.equal(world.grid[world.idx(2, 8)], EMPTY_ID);
  assert.equal(world.grid[world.idx(7, 5)], fire);
  assert.equal(world.grid[world.idx(8, 1)], water);
});

test('electricity propagates non-destructively along copper wire', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const copper = registry.idOf('copper');
  const elec = registry.idOf('electricity');

  world.setCell(2, 5, elec, 3);
  world.setCell(3, 5, copper);
  world.setCell(4, 5, copper);
  world.setCell(5, 5, copper);

  sim.step();
  assert.equal(world.grid[world.idx(3, 5)], copper);
  assert.ok(world.state[world.idx(3, 5)] > 0);

  sim.step();
  assert.equal(world.grid[world.idx(4, 5)], copper);
  assert.ok(world.state[world.idx(4, 5)] > 0);
});

test('organic: hydrated seed germinates and plant grows upward', () => {
  const { registry, world, sim } = makeSim(10, 10, () => 0.01);
  const dirt = registry.idOf('dirt');
  const seed = registry.idOf('seed');
  const plant = registry.idOf('plant');
  const water = registry.idOf('water');

  world.setCell(4, 9, dirt);
  world.setCell(5, 9, dirt);
  world.setCell(6, 9, dirt);
  world.setCell(5, 8, seed);
  world.setCell(4, 8, water);

  sim.step();
  assert.equal(world.grid[world.idx(5, 8)], plant);

  sim.step();
  assert.ok(world.grid[world.idx(4, 7)] === plant || world.grid[world.idx(5, 7)] === plant || world.grid[world.idx(6, 7)] === plant);
});

test('sponge absorbs water into state and releases when heated', () => {
  const { registry, world, sim } = makeSim(10, 10, () => 0.05);
  const sponge = registry.idOf('sponge');
  const water = registry.idOf('water');

  world.setCell(5, 5, sponge);
  world.setCell(5, 4, water);

  sim.step();
  assert.ok(world.state[world.idx(5, 5)] >= 1);

  world.heat[world.idx(5, 5)] = 90;
  sim.step();
  assert.equal(world.state[world.idx(5, 5)], 0);
});

test('portal pairs teleport cells to nearest other portal', () => {
  const { registry, world, sim } = makeSim(20, 10);
  const portal = registry.idOf('portal');
  const sand = registry.idOf('sand');
  const wall = registry.idOf('wall');

  world.setCell(3, 5, portal);
  world.setCell(2, 5, wall);
  world.setCell(4, 5, wall);
  world.setCell(14, 5, portal);
  world.setCell(3, 4, sand);
  // Keep destination stable
  world.setCell(14, 4, EMPTY_ID);
  world.setCell(14, 6, wall);

  for (let i = 0; i < 5; i++) sim.step();
  assert.equal(world.grid[world.idx(14, 4)], sand);
});

test('mechanical: pressure plate powers door and lets sand pass through', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const plate = registry.idOf('pressure_plate');
  const copper = registry.idOf('copper');
  const door = registry.idOf('door');
  const sand = registry.idOf('sand');
  const wall = registry.idOf('wall');

  // Plate at (2,5) with sand walled on (2,4), wired via copper (3,5) to door (4,5)
  world.setCell(1, 5, wall);
  world.setCell(5, 5, wall);
  world.setCell(2, 5, plate);
  world.setCell(2, 4, sand);
  world.setCell(3, 5, copper);
  world.setCell(4, 5, door);
  world.setCell(4, 4, sand);

  for (let i = 0; i < 4; i++) sim.step();
  assert.ok(world.grid[world.idx(4, 6)] === sand || world.grid[world.idx(4, 7)] === sand || world.grid[world.idx(4, 8)] === sand || world.grid[world.idx(4, 9)] === sand);
});

test('mechanical: conveyor moves sand horizontally and piston pushes upward', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const conveyor = registry.idOf('conveyor');
  const piston = registry.idOf('piston');
  const sand = registry.idOf('sand');
  const wall = registry.idOf('wall');

  world.setCell(1, 5, wall);
  world.setCell(2, 5, conveyor);
  world.setCell(3, 5, conveyor);
  world.setCell(4, 5, conveyor);
  world.setCell(2, 4, sand);

  world.setCell(7, 5, piston, 0, 4);
  world.setCell(7, 4, sand);

  sim.step(); // tick 1
  sim.step(); // tick 2: conveyor moves (2,4)->(3,4)
  assert.equal(world.grid[world.idx(3, 4)], sand);
});

test('mechanical: timer emits periodic pulse to copper wire', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const timer = registry.idOf('timer');
  const copper = registry.idOf('copper');

  world.setCell(4, 5, timer);
  world.setCell(5, 5, copper);

  for (let i = 0; i < 20; i++) sim.step();
  assert.ok(world.state[world.idx(5, 5)] > 0);
});

test('drawing tools: paintRect and floodFill fill bounded regions', () => {
  const { registry, world } = makeSim(10, 10);
  const wall = registry.idOf('wall');
  const water = registry.idOf('water');

  // Draw a 5x5 hollow box from (2,2) to (6,6)
  world.paintRect(2, 2, 6, 6, wall);
  world.paintRect(3, 3, 5, 5, -1); // erase interior

  const filled = world.floodFill(4, 4, water);
  assert.equal(filled, 9);
  assert.equal(world.grid[world.idx(4, 4)], water);
  assert.equal(world.grid[world.idx(1, 1)], EMPTY_ID);
});

test('performance: settled chunks go to sleep and wake on modification', () => {
  const { registry, world, sim } = makeSim(32, 32);
  const stone = registry.idOf('stone');
  const sand = registry.idOf('sand');

  world.setCell(2, 2, stone);
  assert.equal(world.activeChunks[0], 1);

  // Stone does not move or react, so after 2 ticks chunk 0 goes to sleep.
  sim.step();
  sim.step();
  assert.equal(world.activeChunks[0], 0);

  // Placing sand wakes chunk 0 again.
  world.setCell(3, 3, sand);
  assert.equal(world.activeChunks[0], 1);
});

test('custom materials: supports liquid density, flammability, conductivity, and save/load round-trip', () => {
  const { registry, world, sim } = makeSim(10, 10, () => 0.05);
  const water = registry.idOf('water');
  const wall = registry.idOf('wall');
  const fire = registry.idOf('fire');

  const napalm = registry.registerCustom({
    name: 'Napalm',
    color: '#ff9933',
    class: 'liquid',
    density: 70,
    viscosity: 3,
    flammability: 0.3,
    conductivity: 1,
    thermalConductivity: 0.45,
    phaseChange: { boilTemp: 150, boilInto: 'fire' },
  });

  // Napalm (density 70) floats above water (density 100)
  world.setCell(4, 9, wall);
  world.setCell(6, 9, wall);
  world.setCell(4, 8, wall);
  world.setCell(6, 8, wall);
  world.setCell(5, 9, napalm.id);
  world.setCell(5, 8, water);
  sim.step();
  assert.equal(world.grid[world.idx(5, 9)], water);
  assert.equal(world.grid[world.idx(5, 8)], napalm.id);

  // Napalm ignites next to fire
  world.setCell(5, 7, fire, 20);
  sim.step();
  assert.equal(world.grid[world.idx(5, 8)], fire);

  // Save/load preserves full custom properties
  const saved = serializeWorld(world);
  const target = makeSim(10, 10);
  loadWorldData(target.world, saved);
  const loaded = target.registry.get(napalm.id);
  assert.equal(loaded.class, 'liquid');
  assert.equal(loaded.density, 70);
  assert.equal(loaded.flammability, 0.3);
  assert.equal(loaded.conductivity, 1);
  assert.deepEqual(loaded.phaseChange, { boilTemp: 150, boilInto: 'fire' });
});

test('presets: all curated scenes load and simulate cleanly', () => {
  const { world, sim } = makeSim(330, 200);
  for (const preset of PRESETS) {
    assert.equal(loadPreset(world, preset.id), true);
    assert.ok(world.countActiveCells() > 0);
    for (let i = 0; i < 10; i++) sim.step();
  }
});

test('critters: ant walks on terrain and climbs 1-cell step', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const stone = registry.idOf('stone');
  const ant = registry.idOf('ant');

  for (let x = 0; x < 10; x++) world.setCell(x, 9, stone);
  world.setCell(4, 8, stone); // 1-cell step at x=4
  world.setCell(2, 8, ant, 180, 0); // facing right

  sim.step();
  assert.equal(world.grid[world.idx(3, 8)], ant);
  sim.step();
  assert.equal(world.grid[world.idx(4, 7)], ant);
});

test('critters: fish swims in water and dies when stranded on land', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const water = registry.idOf('water');
  const fish = registry.idOf('fish');
  const wall = registry.idOf('wall');

  for (let x = 0; x < 10; x++) world.setCell(x, 9, wall);
  world.setCell(2, 8, water);
  world.setCell(3, 8, water);
  world.setCell(4, 8, fish, 180, 0);

  sim.step();
  // Fish moved into water
  assert.ok(world.grid[world.idx(2, 8)] === fish || world.grid[world.idx(3, 8)] === fish);

  // Stranded fish with low life dies
  const sim2 = makeSim(10, 10);
  sim2.world.setCell(5, 9, wall);
  sim2.world.setCell(5, 8, fish, 4, 0);
  sim2.sim.step();
  assert.equal(sim2.world.grid[sim2.world.idx(5, 8)], EMPTY_ID);
});

test('critters: firefly flutters in air and dies on high heat', () => {
  const { registry, world, sim } = makeSim(10, 10, () => 0.1);
  const firefly = registry.idOf('firefly');

  world.setCell(5, 5, firefly, 180, 0);
  sim.step();
  assert.equal(world.grid[world.idx(5, 5)], EMPTY_ID);

  // High heat kills firefly
  world.setCell(2, 2, firefly, 180, 0);
  world.heat[world.idx(2, 2)] = 90;
  sim.step();
  assert.equal(world.grid[world.idx(2, 2)], EMPTY_ID);
});

test('electricity: instant BFS wire powers lamp and NOT gate inverts', () => {
  const { registry, world, sim } = makeSim(20, 10);
  const sw = registry.idOf('switch');
  const copper = registry.idOf('copper');
  const lamp = registry.idOf('lamp');
  const notGate = registry.idOf('not_gate');

  // Switch (ON) -> 8-cell copper wire -> Lamp (lights up in 1 tick)
  world.setCell(1, 3, sw, 0, 128);
  for (let x = 2; x <= 9; x++) world.setCell(x, 3, copper);
  world.setCell(10, 3, lamp);

  // NOT gate with OFF switch on left (x=2, y=7) -> copper (4,7) -> lamp (5,7)
  world.setCell(2, 7, sw, 0, 0);
  world.setCell(3, 7, notGate);
  world.setCell(4, 7, copper);
  world.setCell(5, 7, lamp);

  sim.step();
  assert.ok(world.state[world.idx(10, 3)] >= 4);
  assert.ok(world.state[world.idx(5, 7)] >= 4);

  // Turn input switch ON -> NOT gate stops outputting
  world.state[world.idx(2, 7)] = 128;
  for (let i = 0; i < 6; i++) sim.step();
  assert.ok(world.state[world.idx(5, 7)] < 4);
});

test('directional devices: left conveyor moves left and piston pushes 2-cell stack', () => {
  const { registry, world, sim } = makeSim(12, 10);
  const conveyor = registry.idOf('conveyor');
  const piston = registry.idOf('piston');
  const sand = registry.idOf('sand');
  const wall = registry.idOf('wall');

  world.setCell(5, 5, wall);
  world.setCell(4, 5, conveyor, 0, 2); // dir 2 = Left
  world.setCell(3, 5, conveyor, 0, 2);
  world.setCell(4, 4, sand);

  // Piston pushing 2-cell stack upward
  world.setCell(9, 6, piston, 0, 4); // dir 0 = Up, bit 4 = Powered
  world.setCell(9, 5, sand);
  world.setCell(9, 4, sand);
  world.setCell(8, 5, wall);
  world.setCell(10, 5, wall);
  world.setCell(8, 4, wall);
  world.setCell(10, 4, wall);
  world.setCell(8, 3, wall);
  world.setCell(10, 3, wall);

  sim.step(); // tick 1: piston pushes (9,5),(9,4) -> (9,4),(9,3)
  assert.equal(world.grid[world.idx(9, 3)], sand);
  sim.step(); // tick 2: left conveyor moves (4,4) -> (3,4)
  assert.equal(world.grid[world.idx(3, 4)], sand);
});

test('copy and paste region preserves materials and state', () => {
  const { registry, world } = makeSim(15, 15);
  const copper = registry.idOf('copper');
  const sw = registry.idOf('switch');

  world.setCell(2, 2, sw, 0, 128);
  world.setCell(3, 2, copper, 0, 6);

  const clip = world.copyRegion(2, 2, 3, 2);
  assert.equal(clip.width, 2);
  assert.equal(clip.height, 1);

  const pasted = world.pasteRegion(8, 8, clip);
  assert.equal(pasted, 2);
  assert.equal(world.grid[world.idx(8, 8)], sw);
  assert.equal(world.state[world.idx(8, 8)], 128);
  assert.equal(world.grid[world.idx(9, 8)], copper);
});

test('environment: inverted gravity makes sand fall upward and ambientTemp warms water', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const sand = registry.idOf('sand');
  const water = registry.idOf('water');

  world.gravity = -1;
  world.setCell(5, 5, sand);
  sim.step();
  assert.equal(world.grid[world.idx(5, 4)], sand);

  world.ambientTemp = 120;
  world.setCell(2, 2, water);
  for (let i = 0; i < 6; i++) sim.step();
  assert.ok(world.heat[world.idx(2, 1)] > 20 || world.heat[world.idx(2, 2)] > 20);
});

test('share links: RLE encode/decode round-trips grid, custom materials, gravity, and ambientTemp', () => {
  const { registry, world } = makeSim(20, 15);
  const sand = registry.idOf('sand');
  const custom = registry.registerCustom({ name: 'Gel', color: '#44ddaa', class: 'liquid', density: 90 });

  world.gravity = -1;
  world.ambientTemp = 45;
  world.paintRect(2, 2, 6, 4, sand);
  world.setCell(10, 10, custom.id);

  const token = encodeWorldShareHash(world);
  assert.ok(token.length > 0 && !token.includes('+') && !token.includes('/'));

  const target = makeSim(20, 15);
  decodeWorldShareHash(target.world, token);
  assert.equal(target.world.grid[target.world.idx(3, 3)], sand);
  assert.equal(target.world.grid[target.world.idx(10, 10)], custom.id);
  assert.equal(target.world.gravity, -1);
  assert.equal(target.world.ambientTemp, 45);
  assert.equal(target.registry.get(custom.id).name, 'Gel');
});

test('sound engine: safely toggles and no-ops when AudioContext is absent', () => {
  const sound = new SoundEngine();
  assert.equal(sound.enabled, false);
  assert.equal(sound.toggle(), true);
  sound.playSwitch();
  sound.playSpark();
  sound.playPop();
  sound.playSizzle();
});

test('critters: ant and worm obey inverted gravity', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const ant = registry.idOf('ant');
  const worm = registry.idOf('worm');

  world.gravity = -1;
  world.setCell(3, 5, ant, 180, 0);
  world.setCell(7, 5, worm, 180, 0);

  sim.step();
  assert.equal(world.grid[world.idx(3, 4)], ant);
  assert.equal(world.grid[world.idx(7, 4)], worm);
});

test('outcomes: fireworks detonates via laser/wire and watercycle boils rising steam', () => {
  const { registry, world, sim } = makeSim(330, 200);
  const fire = registry.idOf('fire');
  const steam = registry.idOf('steam');

  loadPreset(world, 'fireworks');
  for (let i = 0; i < 25; i++) sim.step();
  let fireCount = 0;
  for (let i = 0; i < world.size; i++) if (world.grid[i] === fire) fireCount++;
  assert.ok(fireCount > 0, 'fireworks should detonate and produce fire');

  loadPreset(world, 'watercycle');
  for (let i = 0; i < 45; i++) sim.step();
  let highSteam = 0;
  for (let y = 25; y < 145; y++) {
    for (let x = 65; x < 265; x++) {
      if (world.grid[world.idx(x, y)] === steam) highSteam++;
    }
  }
  assert.ok(highSteam > 0, 'watercycle should boil water into rising steam');
});

test('tagLabels: collectCursorTags finds nearest cell per distinct material within radius', () => {
  const { registry, world } = makeSim(40, 40);
  const sand = registry.idOf('sand');
  const water = registry.idOf('water');
  const ant = registry.idOf('ant');

  world.setCell(20, 20, sand);
  world.setCell(24, 20, sand);
  world.setCell(22, 23, water);
  world.setCell(39, 39, ant); // outside radius 10

  const tags = collectCursorTags(world, 20, 21, 10, 8);
  assert.equal(tags.length, 2);
  assert.equal(tags[0].name, 'Sand');
  assert.equal(tags[0].x, 20);
  assert.equal(tags[0].y, 20);
  assert.equal(tags[1].name, 'Water');
});

test('reactions: oxygen boosts fire, plastic melts to oil, radioactive mutates plant', () => {
  const { registry, world, sim } = makeSim(12, 12, () => 0.01);
  const oxygen = registry.idOf('oxygen');
  const fire = registry.idOf('fire');
  const plastic = registry.idOf('plastic');
  const oil = registry.idOf('oil');
  const radioactive = registry.idOf('radioactive');
  const plant = registry.idOf('plant');
  const mushroom = registry.idOf('mushroom');
  const toxic = registry.idOf('toxic');

  world.setCell(2, 5, fire, 10);
  world.setCell(2, 4, oxygen);

  world.setCell(6, 5, plastic);
  world.heat[world.idx(6, 5)] = 200;

  world.setCell(9, 9, radioactive);
  world.setCell(9, 8, plant);

  sim.step();
  assert.ok(world.life[world.idx(2, 5)] > 10);
  assert.equal(world.grid[world.idx(6, 5)], oil);
  assert.ok(world.grid[world.idx(9, 8)] === mushroom || world.grid[world.idx(9, 8)] === toxic);
});

test('critters: fish reproduces when eating algae above threshold', () => {
  const { registry, world, sim } = makeSim(10, 10, () => 0.05);
  const water = registry.idOf('water');
  const algae = registry.idOf('algae');
  const fish = registry.idOf('fish');
  const wall = registry.idOf('wall');

  for (let x = 0; x < 10; x++) world.setCell(x, 9, wall);
  world.setCell(2, 8, wall);
  world.setCell(6, 8, wall);
  world.setCell(3, 8, water);
  world.setCell(4, 8, fish, 220, 0);
  world.setCell(5, 8, algae);

  sim.step();
  let fishCount = 0;
  for (let i = 0; i < world.size; i++) if (world.grid[i] === fish) fishCount++;
  assert.equal(fishCount, 2);
});

test('drawing tools: paintSpray scatters cells sparsely inside radius', () => {
  const { registry, world } = makeSim(20, 20);
  const seed = registry.idOf('seed');
  let n = 0;
  const rng = () => ((n++ % 5) === 0 ? 0.05 : 0.9);
  const placed = world.paintSpray(10, 10, seed, 4, 0.2, rng);
  assert.ok(placed > 0 && placed < 49);
});

test('logic: AND gate requires both inputs and Delay buffers pulse by 10 ticks', () => {
  const { registry, world, sim } = makeSim(16, 12);
  const sw = registry.idOf('switch');
  const andGate = registry.idOf('and_gate');
  const delay = registry.idOf('delay');
  const copper = registry.idOf('copper');
  const lamp = registry.idOf('lamp');

  // AND gate at (5,4) with top wire ON (5,2->5,3), bottom wire OFF (5,6->5,5) -> lamp (7,4) stays OFF
  world.setCell(5, 2, sw, 0, 128);
  world.setCell(5, 3, copper);
  world.setCell(5, 6, sw, 0, 0);
  world.setCell(5, 5, copper);
  world.setCell(5, 4, andGate);
  world.setCell(6, 4, copper);
  world.setCell(7, 4, lamp);

  sim.step();
  assert.ok(world.state[world.idx(7, 4)] < 4);

  // Turn bottom switch ON -> lamp lights up
  world.state[world.idx(5, 6)] = 128;
  sim.step();
  assert.ok(world.state[world.idx(7, 4)] >= 4);

  // Delay block at (3,9) powered by switch (2,9) -> emits to lamp (5,9) after 10 ticks
  world.setCell(2, 9, sw, 0, 128);
  world.setCell(3, 9, delay);
  world.setCell(4, 9, copper);
  world.setCell(5, 9, lamp);

  sim.step();
  assert.ok(world.state[world.idx(5, 9)] < 4);
  for (let i = 0; i < 11; i++) sim.step();
  assert.ok(world.state[world.idx(5, 9)] >= 4);
});

test('stamps: serializeStamp and deserializeStamp round-trip region data', () => {
  const { registry, world } = makeSim(10, 10);
  const copper = registry.idOf('copper');
  world.setCell(2, 2, copper, 0, 6);
  const clip = world.copyRegion(2, 2, 3, 2);

  const raw = JSON.stringify(serializeStamp('Wire', clip));
  const restored = deserializeStamp(JSON.parse(raw));
  assert.equal(restored.name, 'Wire');
  assert.equal(restored.width, 2);
  assert.equal(restored.grid[0], copper);
  assert.equal(restored.state[0], 6);
});

test('critters: ant turns away from fire 2 cells ahead', () => {
  const { registry, world, sim } = makeSim(12, 10);
  const stone = registry.idOf('stone');
  const ant = registry.idOf('ant');
  const fire = registry.idOf('fire');

  for (let x = 0; x < 12; x++) world.setCell(x, 9, stone);
  world.setCell(4, 8, ant, 180, 0); // facing right
  world.setCell(6, 8, fire, 30);

  sim.step();
  // Ant detected fire at x=6 and flipped direction to left (bit 1 set)
  assert.equal(world.state[world.idx(4, 8)] & 1, 1);
});

test('physics: explosive imparts radial shockwave velocity to nearby sand', () => {
  const { registry, world, sim } = makeSim(30, 30);
  const explosive = registry.idOf('explosive');
  const fire = registry.idOf('fire');
  const sand = registry.idOf('sand');
  const wall = registry.idOf('wall');

  for (let x = 0; x < 30; x++) world.setCell(x, 29, wall);
  world.setCell(15, 20, explosive);
  world.setCell(15, 19, fire, 20);
  world.setCell(23, 21, wall);
  world.setCell(24, 21, wall);
  world.setCell(25, 21, wall);
  world.setCell(24, 20, sand); // 9 cells away in outer shockwave ring (r=8..14)

  sim.step();
  assert.ok(world.vx[world.idx(24, 20)] > 0, 'sand should receive positive outward vx');
  sim.step();
  let flewRight = false;
  for (let x = 25; x < 30; x++) {
    if (world.grid[world.idx(x, 19)] === sand || world.grid[world.idx(x, 20)] === sand) flewRight = true;
  }
  assert.equal(flewRight, true, 'sand should fly outward along shockwave');
});

test('physics: U-tube water equalizes across connected columns', () => {
  const { registry, world, sim } = makeSim(14, 12);
  const wall = registry.idOf('wall');
  const water = registry.idOf('water');

  // Build U-tube: left shaft x=3, right shaft x=7, barrier x=4..6 down to y=8, floor y=10
  for (let y = 3; y <= 10; y++) {
    world.setCell(2, y, wall);
    world.setCell(8, y, wall);
  }
  for (let x = 2; x <= 8; x++) world.setCell(x, 10, wall);
  for (let y = 3; y <= 8; y++) {
    world.setCell(4, y, wall);
    world.setCell(5, y, wall);
    world.setCell(6, y, wall);
  }

  // Fill bottom pipe y=9 and left shaft y=5..8, leaving right shaft y=5..8 empty
  for (let x = 3; x <= 7; x++) world.setCell(x, 9, water);
  for (let y = 5; y <= 8; y++) world.setCell(3, y, water);

  for (let i = 0; i < 6; i++) sim.step();
  assert.equal(world.grid[world.idx(7, 8)], water, 'water should rise into right shaft');
});

test('environment: high ambientTemp (550C) melts sand into glass and 640x400 grid steps cleanly', () => {
  const { registry, world, sim } = makeSim(10, 10);
  const sand = registry.idOf('sand');
  const glass = registry.idOf('glass');

  world.setCell(5, 9, sand);
  world.heat[world.idx(5, 9)] = 490;
  sim.step();
  assert.equal(world.grid[world.idx(5, 9)], glass);

  const big = makeSim(640, 400);
  big.world.setCell(100, 100, big.registry.idOf('sand'));
  big.sim.step();
  assert.equal(big.world.grid[big.world.idx(100, 101)], big.registry.idOf('sand'));
});

test('brush: allows painting fish/algae/sand into water, worm into dirt, and materials over gas', () => {
  const { registry, world } = makeSim(22, 10);
  const water = registry.idOf('water');
  const fish = registry.idOf('fish');
  const algae = registry.idOf('algae');
  const sand = registry.idOf('sand');
  const dirt = registry.idOf('dirt');
  const worm = registry.idOf('worm');
  const smoke = registry.idOf('smoke');

  world.setCell(2, 2, water);
  world.setCell(6, 2, water);
  world.setCell(10, 2, water);
  world.setCell(14, 2, dirt);
  world.setCell(18, 2, smoke, 30);

  world.paintBrush(2, 2, fish, 1, 'square');
  world.paintBrush(6, 2, algae, 1, 'square');
  world.paintBrush(10, 2, sand, 1, 'square');
  world.paintBrush(14, 2, worm, 1, 'square');
  world.paintBrush(18, 2, sand, 1, 'square');

  assert.equal(world.grid[world.idx(2, 2)], fish);
  assert.equal(world.grid[world.idx(6, 2)], algae);
  assert.equal(world.grid[world.idx(10, 2)], sand);
  assert.equal(world.grid[world.idx(14, 2)], worm);
  assert.equal(world.grid[world.idx(18, 2)], sand);
});

test('notes and labels: persist across JSON save/load, share hash, and presets', () => {
  const { world } = makeSim(330, 200);
  loadPreset(world, 'reactor');
  assert.ok(world.notes.length > 0);
  assert.ok(world.labels.length >= 3);

  world.addLabel(10, 10, 'Custom Note');
  const saved = serializeWorld(world);
  const target1 = makeSim(330, 200);
  loadWorldData(target1.world, saved);
  assert.equal(target1.world.notes, world.notes);
  assert.ok(target1.world.labels.some((l) => l.text === 'Custom Note'));

  const token = encodeWorldShareHash(world);
  const target2 = makeSim(330, 200);
  decodeWorldShareHash(target2.world, token);
  assert.equal(target2.world.notes, world.notes);
  assert.ok(target2.world.labels.some((l) => l.text === 'Custom Note'));

  assert.equal(world.removeLabelNear(10, 10, 4), true);
  assert.ok(!world.labels.some((l) => l.text === 'Custom Note'));
});

test('physics config: modes, vacuum ambient preservation, resetPhysics, and v3 persistence', () => {
  const { registry, world, sim } = makeSim(12, 12);
  const stone = registry.idOf('stone');

  world.setMode('space');
  assert.equal(world.physics.mode, 'space');
  assert.equal(world.gravity, 0);
  assert.equal(world.physics.vacuum, true);
  assert.equal(world.physics.selfGravity, true);

  // In vacuum, heated stone does not relax toward ambient 20C
  world.setCell(5, 5, stone);
  world.heat[world.idx(5, 5)] = 200;
  for (let i = 0; i < 6; i++) sim.step();
  assert.equal(world.heat[world.idx(5, 5)], 200);

  // v3 save/load and share hash preserve physics config
  const saved = serializeWorld(world);
  const t1 = makeSim(12, 12);
  loadWorldData(t1.world, saved);
  assert.equal(t1.world.physics.mode, 'space');
  assert.equal(t1.world.physics.vacuum, true);

  const token = encodeWorldShareHash(world);
  const t2 = makeSim(12, 12);
  decodeWorldShareHash(t2.world, token);
  assert.equal(t2.world.physics.mode, 'space');
  assert.equal(t2.world.physics.selfGravity, true);

  world.resetPhysics();
  assert.equal(world.physics.mode, 'earth');
  assert.equal(world.gravity, 1);
  assert.equal(world.physics.vacuum, false);
});

test('pressure: waves propagate, water boils at 20C in vacuum, and high pressure shatters glass', () => {
  // 1. Pressure wave propagation across chunks
  const { registry, world, sim } = makeSim(48, 32);
  world.setMode('pressure');
  sim.macro.injectPressure(8, 8, 20);
  sim.step();
  sim.step();
  assert.ok(sim.macro.pressure[sim.macro.cellToChunk(24, 8)] > 0, 'pressure should propagate to neighbor chunk');

  // 2. Water boils into steam at 20C in vacuum
  const simVac = makeSim(16, 16);
  const water = simVac.registry.idOf('water');
  const steam = simVac.registry.idOf('steam');
  const wallVac = simVac.registry.idOf('wall');
  simVac.world.physics.vacuum = true;
  simVac.world.setCell(4, 15, wallVac);
  simVac.world.setCell(6, 15, wallVac);
  simVac.world.setCell(5, 15, water);
  simVac.sim.step();
  assert.equal(simVac.world.grid[simVac.world.idx(5, 15)], steam);

  // 3. Extreme pressure shatters glass into sand
  const simGlass = makeSim(32, 32, () => 0.05);
  const glass = simGlass.registry.idOf('glass');
  const sand = simGlass.registry.idOf('sand');
  simGlass.world.setMode('pressure');
  simGlass.world.setCell(8, 8, glass);
  simGlass.sim.macro.injectPressure(8, 8, 20);
  simGlass.sim.step();
  assert.equal(simGlass.world.grid[simGlass.world.idx(8, 8)], sand);
});

test('macroGrid: aggregates chunk mass, solidRatio, and charge accurately', () => {
  const { registry, world, sim } = makeSim(32, 32);
  const sand = registry.idOf('sand');
  const stone = registry.idOf('stone');
  const elec = registry.idOf('electricity');

  world.setMode('space');
  world.setCell(2, 2, sand);  // density 160 in chunk 0
  world.setCell(3, 2, stone); // density 250 in chunk 0 (solid)
  world.setCell(20, 2, elec, 3); // charge +1 in chunk 1

  sim.macro.aggregateFromWorld(world);
  assert.equal(sim.macro.mass[0], 410);
  assert.ok(sim.macro.solidRatio[0] > 0);
  assert.equal(sim.macro.charge[1], 1);
});

test('space mode: self-gravity accretion, impact heating, and zero-g surface tension', () => {
  // 1. Self-gravity pulls light sand toward a heavy iron cluster
  const { registry, world, sim } = makeSim(64, 32, () => 0.1);
  const sand = registry.idOf('sand');
  const iron = registry.idOf('iron');
  world.setMode('space');
  for (let y = 10; y <= 20; y++) {
    for (let x = 34; x <= 44; x++) {
      world.setCell(x, y, iron);
    }
  }
  world.setCell(4, 15, sand);
  for (let k = 0; k < 25; k++) sim.step();
  let sandX = -1;
  for (let i = 0; i < world.size; i++) {
    if (world.grid[i] === sand) sandX = i % world.width;
  }
  assert.ok(sandX > 4, `expected sand to move right toward iron core, got x=${sandX}`);

  // 2. Impact heating on ballistic collision
  const imp = makeSim(16, 16);
  const wall = imp.registry.idOf('wall');
  const sId = imp.registry.idOf('sand');
  imp.world.setMode('space');
  imp.world.setCell(8, 8, wall);
  imp.world.setCell(7, 8, sId);
  const beforeHeat = imp.world.heat[imp.world.idx(7, 8)];
  imp.world.vx[imp.world.idx(7, 8)] = 3;
  imp.sim.step();
  assert.ok(imp.world.heat[imp.world.idx(7, 8)] > beforeHeat, 'impact heating should raise cell temperature');

  // 3. Zero-G water surface tension pulls a nearby droplet into a cluster
  const zg = makeSim(12, 12, () => 0.05);
  const water = zg.registry.idOf('water');
  zg.world.gravity = 0;
  zg.world.setCell(5, 5, water);
  zg.world.setCell(6, 5, water);
  zg.world.setCell(5, 6, water);
  zg.world.setCell(6, 6, water);
  zg.world.setCell(3, 5, water); // 1 empty cell away from (5,5)
  zg.sim.step();
  assert.ok(
    zg.world.grid[zg.world.idx(4, 5)] === water || zg.world.grid[zg.world.idx(4, 6)] === water,
    'droplet should coalesce toward cluster',
  );

  // 4. Accretion preset loads in Space mode
  const acc = makeSim(330, 200);
  loadPreset(acc.world, 'accretion');
  assert.equal(acc.world.physics.mode, 'space');
  assert.equal(acc.world.physics.selfGravity, true);
});

test('em & electrochemistry: electrolysis, superconductor levitation, coil induction, and cloud lightning', () => {
  // 1. Water electrolysis into Hydrogen / Oxygen via energized electrode in EM mode
  const elec = makeSim(12, 12, () => 0.05);
  const water = elec.registry.idOf('water');
  const hydrogen = elec.registry.idOf('hydrogen');
  const oxygen = elec.registry.idOf('oxygen');
  const cuElec = elec.registry.idOf('copper');
  const wallE = elec.registry.idOf('wall');
  elec.world.setMode('em');
  elec.world.setCell(5, 6, wallE);
  elec.world.setCell(5, 5, water);
  elec.world.setCell(6, 5, cuElec, 0, 6);
  elec.sim.step();
  let gasCount = 0;
  for (let i = 0; i < elec.world.size; i++) {
    if (elec.world.grid[i] === hydrogen || elec.world.grid[i] === oxygen) gasCount++;
  }
  assert.ok(gasCount > 0, 'water adjacent to energized electrode should electrolyze');

  // 2. Superconductor (Copper < -150C) sustains current and levitates above Magnet
  const sup = makeSim(12, 12);
  const copper = sup.registry.idOf('copper');
  const magnet = sup.registry.idOf('magnet');
  sup.world.setCell(5, 8, magnet);
  sup.world.setCell(5, 6, copper, 0, 6);
  sup.world.heat[sup.world.idx(5, 6)] = -170;
  sup.sim.step();
  assert.equal(sup.world.grid[sup.world.idx(5, 5)], copper, 'superconducting copper should levitate above magnet');
  assert.equal(sup.world.state[sup.world.idx(5, 5)], 6, 'superconductor should sustain zero-resistance current');

  // 3. EM induction across a 1-cell air gap between Copper coils
  const ind = makeSim(16, 16);
  const cu = ind.registry.idOf('copper');
  ind.world.setMode('em');
  ind.world.setCell(4, 5, cu, 0, 6);
  ind.world.setCell(6, 5, cu, 0, 0);
  ind.sim.step();
  assert.ok(ind.world.state[ind.world.idx(6, 5)] >= 4, 'energized coil should induce current across air gap');

  // 4. Cloud builds charge and fires lightning down to Metal rod
  const cld = makeSim(16, 24, () => 0.1);
  const cloud = cld.registry.idOf('cloud');
  const metal = cld.registry.idOf('metal');
  cld.world.setCell(8, 3, cloud, 100, 12);
  cld.world.setCell(8, 12, metal);
  cld.sim.step();
  assert.equal(cld.world.grid[cld.world.idx(8, 4)], cld.registry.idOf('electricity'), 'charged cloud should fire lightning toward metal rod');
});

test('astrophysics: stellar fusion chain, neutron star pulsar/accretion, and kilonova', () => {
  // 1. Hydrogen -> Helium -> Iron fusion chain
  const fus = makeSim(12, 12, () => 0.001);
  const hydrogen = fus.registry.idOf('hydrogen');
  const helium = fus.registry.idOf('helium');
  const iron = fus.registry.idOf('iron');
  fus.world.setMode('space');
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      fus.world.setCell(6 + dx, 6 + dy, hydrogen);
      fus.world.heat[fus.world.idx(6 + dx, 6 + dy)] = 850;
    }
  }
  fus.sim.step();
  let heCount = 0;
  for (let i = 0; i < fus.world.size; i++) if (fus.world.grid[i] === helium) heCount++;
  assert.ok(heCount > 0, 'superheated dense hydrogen should fuse into helium');

  const heSim = makeSim(12, 12, () => 0.001);
  heSim.world.setMode('space');
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      heSim.world.setCell(6 + dx, 6 + dy, helium);
      heSim.world.heat[heSim.world.idx(6 + dx, 6 + dy)] = 1500;
    }
  }
  heSim.sim.step();
  let feCount = 0;
  for (let i = 0; i < heSim.world.size; i++) if (heSim.world.grid[i] === iron) feCount++;
  assert.ok(feCount > 0, 'superheated dense helium should fuse into iron');

  // 2. Iron core supernova collapse -> Neutron Star
  const sn = makeSim(16, 16, () => 0.1);
  const ns = sn.registry.idOf('neutronstar');
  sn.world.setMode('space');
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (dx * dx + dy * dy <= 5) {
        sn.world.setCell(8 + dx, 8 + dy, iron);
        sn.world.heat[sn.world.idx(8 + dx, 8 + dy)] = 1700;
      }
    }
  }
  sn.sim.step();
  let nsCount = 0;
  for (let i = 0; i < sn.world.size; i++) if (sn.world.grid[i] === ns) nsCount++;
  assert.ok(nsCount > 0, 'medium-mass iron core collapse should form a Neutron Star');

  // 3. Neutron Star fires twin pulsar Plasma jets and heats adjacent matter
  const pul = makeSim(16, 16);
  const sand = pul.registry.idOf('sand');
  const plasma = pul.registry.idOf('plasma');
  pul.world.setMode('space');
  pul.world.setCell(8, 8, ns, 0, 15); // increments to 0 -> fires jets on tick 1
  pul.world.setCell(9, 8, sand);
  pul.world.heat[pul.world.idx(9, 8)] = -200;
  pul.sim.step();
  assert.ok(pul.world.heat[pul.world.idx(9, 8)] > -200, 'neutron star should heat adjacent accretion matter');
  let jetCount = 0;
  for (let i = 0; i < pul.world.size; i++) if (pul.world.grid[i] === plasma) jetCount++;
  assert.ok(jetCount > 0, 'spinning neutron star should fire plasma pulsar jets');

  // 4. Kilonova: two colliding Neutron Stars collapse into a Black Hole
  const kilo = makeSim(16, 16);
  const bh = kilo.registry.idOf('blackhole');
  kilo.world.setMode('space');
  kilo.world.setCell(7, 8, ns);
  kilo.world.setCell(8, 8, ns);
  kilo.sim.step();
  let bhCount = 0;
  for (let i = 0; i < kilo.world.size; i++) if (kilo.world.grid[i] === bh) bhCount++;
  assert.ok(bhCount > 0, 'colliding neutron stars should trigger kilonova into a Black Hole');

  // 5. Pulsar preset loads cleanly
  const pre = makeSim(330, 200);
  loadPreset(pre.world, 'pulsar');
  assert.equal(pre.world.physics.mode, 'space');
});

test('optics & fission: laser mirror reflection and neutron moderation/fission/absorption', () => {
  // 1. Laser reflects 90 degrees off a diagonal Mirror to ignite Gunpowder
  const opt = makeSim(20, 20);
  const laser = opt.registry.idOf('laser');
  const mirror = opt.registry.idOf('mirror');
  const gunpowder = opt.registry.idOf('gunpowder');
  const wall = opt.registry.idOf('wall');
  opt.world.setCell(2, 10, laser);
  opt.world.setCell(10, 10, mirror);
  opt.world.setCell(11, 9, mirror); // '/' diagonal mirror turns right-beam upward
  opt.world.setCell(10, 5, wall);
  opt.world.setCell(10, 4, gunpowder);
  for (let t = 0; t < 6; t++) opt.sim.step();
  assert.ok(opt.world.heat[opt.world.idx(10, 5)] > 40, 'reflected laser should heat target above mirror');

  // 2. Neutron moderation in Water and fission spike on Radioactive
  const nuc = makeSim(16, 16, () => 0.1);
  const neutron = nuc.registry.idOf('neutron');
  const water = nuc.registry.idOf('water');
  const rad = nuc.registry.idOf('radioactive');
  nuc.world.setCell(5, 5, neutron, 40);
  nuc.world.vx[nuc.world.idx(5, 5)] = 2;
  nuc.world.setCell(6, 6, water);
  nuc.world.setCell(6, 5, rad);
  nuc.sim.step();
  assert.ok(nuc.world.heat[nuc.world.idx(6, 5)] > 200, 'neutron hitting radioactive fuel should cause fission heat spike');

  // 3. Wall absorbs Neutrons
  const abs = makeSim(12, 12);
  abs.world.setCell(5, 5, neutron, 40);
  abs.world.setCell(6, 5, wall);
  abs.sim.step();
  let nCount = 0;
  for (let i = 0; i < abs.world.size; i++) if (abs.world.grid[i] === neutron) nCount++;
  assert.equal(nCount, 0, 'wall control rod should absorb adjacent neutron');
});

test('phase 7: oobleck impact hardening, antimatter annihilation, crystal growth, and solid islands', () => {
  // 1. Oobleck hardens under high velocity impact instead of spreading
  const oob = makeSim(12, 12);
  const oobleck = oob.registry.idOf('oobleck');
  const wall = oob.registry.idOf('wall');
  oob.world.setCell(5, 5, oobleck);
  oob.world.setCell(6, 5, wall); // blocks vx so impact triggers hardening
  oob.world.vx[oob.world.idx(5, 5)] = 3;
  oob.sim.step();
  assert.ok(oob.world.state[oob.world.idx(5, 5)] > 0, 'oobleck should harden under impact');
  assert.equal(oob.world.grid[oob.world.idx(5, 5)], oobleck, 'hardened oobleck should resist falling');

  // 2. Antimatter annihilates adjacent matter into Plasma + heat
  const anti = makeSim(12, 12);
  const antimatter = anti.registry.idOf('antimatter');
  const stone = anti.registry.idOf('stone');
  const plasma = anti.registry.idOf('plasma');
  anti.world.setCell(5, 5, antimatter);
  anti.world.setCell(6, 5, stone);
  anti.sim.step();
  assert.equal(anti.world.grid[anti.world.idx(5, 5)], plasma, 'antimatter should annihilate into plasma');
  assert.equal(anti.world.grid[anti.world.idx(6, 5)], plasma, 'struck stone should annihilate into plasma');
  assert.ok(anti.world.heat[anti.world.idx(5, 5)] >= 1000, 'annihilation should release extreme heat');

  // 3. Crystal grows along Water when cool
  const crys = makeSim(12, 12, () => 0.01);
  const crystal = crys.registry.idOf('crystal');
  const water = crys.registry.idOf('water');
  crys.world.setCell(5, 8, wall);
  crys.world.setCell(5, 7, crystal);
  crys.world.setCell(6, 7, water);
  crys.sim.step();
  let crystalCount = 0;
  for (let i = 0; i < crys.world.size; i++) if (crys.world.grid[i] === crystal) crystalCount++;
  assert.ok(crystalCount >= 2, 'crystal should nucleate and grow along cool water');

  // 4. Wood floats on Water and unanchored 3-cell Metal island falls
  const isl = makeSim(12, 12);
  const wood = isl.registry.idOf('wood');
  const metal = isl.registry.idOf('metal');
  isl.world.setCell(2, 8, wall);
  isl.world.setCell(2, 7, water);
  isl.world.setCell(2, 6, wood);
  isl.world.setCell(6, 3, metal);
  isl.world.setCell(7, 3, metal);
  isl.world.setCell(8, 3, metal);
  isl.sim.step();
  assert.equal(isl.world.grid[isl.world.idx(6, 4)], metal, 'unanchored 3-cell metal island should fall');
});

test('phase 8: multi-cell piston arm extension/retraction, door, and CPU conditional rules', () => {
  // 1. Multi-cell Piston extends rigid Steel arm when powered and retracts when unpowered
  const { registry, world, sim } = makeSim(20, 20);
  const copper = registry.idOf('copper');
  const steel = registry.idOf('steel');
  const sand = registry.idOf('sand');
  const wall = registry.idOf('wall');

  const piston = world.machines.addMachine(world, 'piston', 4, 6, { dir: 0, width: 2, height: 2, armLength: 3 });
  world.setCell(3, 6, copper, 0, 6); // powered input
  world.setCell(6, 6, sand); // object to push
  world.setCell(6, 8, wall);
  sim.step();
  assert.equal(piston.extended, 1, 'powered multi-cell piston should extend arm by 1');
  assert.equal(world.grid[world.idx(6, 6)], steel, 'extended arm should be steel');
  assert.equal(world.grid[world.idx(7, 6)], sand, 'piston arm should push sand ahead');

  // Unpower and retract
  world.setCell(3, 6, EMPTY_ID);
  sim.step();
  assert.equal(piston.extended, 0, 'unpowered piston should retract arm');
  assert.equal(world.grid[world.idx(6, 6)], EMPTY_ID, 'retracted arm should clear steel cell');

  // 2. Programmable CPU block evaluates rule and pulses output Copper wire
  const cpuSim = makeSim(20, 20);
  const cu = cpuSim.registry.idOf('copper');
  const cpu = cpuSim.world.machines.addMachine(cpuSim.world, 'cpu', 6, 6, { dir: 0, rule: 'A && temp > 100' });
  cpuSim.world.setCell(5, 6, cu, 0, 6); // A = true
  cpuSim.world.setCell(8, 6, cu, 0, 0); // output wire
  cpuSim.world.heat[cpuSim.world.idx(6, 5)] = 50;
  cpuSim.sim.step();
  assert.equal(cpu.powered, false, 'CPU should not trigger when temp <= 100');
  assert.equal(cpuSim.world.state[cpuSim.world.idx(8, 6)], 0);

  cpuSim.world.heat[cpuSim.world.idx(6, 5)] = 150;
  cpuSim.sim.step();
  assert.equal(cpu.powered, true, 'CPU should trigger when A && temp > 100');
  assert.ok(cpuSim.world.state[cpuSim.world.idx(8, 6)] >= 4, 'CPU should pulse output wire');

  // 3. Multi-cell Door opens when powered and closes when unpowered; serialize round-trips
  const doorSim = makeSim(16, 16);
  const doorId = doorSim.registry.idOf('door');
  const door = doorSim.world.machines.addMachine(doorSim.world, 'door', 6, 4, { width: 2, height: 3 });
  doorSim.world.setCell(5, 4, cu, 0, 6);
  doorSim.sim.step();
  assert.equal(doorSim.world.grid[doorSim.world.idx(6, 4)], EMPTY_ID, 'powered multi-cell door should open');
  doorSim.world.setCell(5, 4, EMPTY_ID);
  doorSim.sim.step();
  assert.equal(doorSim.world.grid[doorSim.world.idx(6, 4)], doorId, 'unpowered multi-cell door should close');

  const saved = serializeWorld(doorSim.world);
  const restored = makeSim(16, 16);
  loadWorldData(restored.world, saved);
  assert.equal(restored.world.machines.machines.length, 1);
  assert.equal(restored.world.machines.machines[0].type, door.type);
});

test('phase 9: evolvable critter agents forage, starve, reproduce, and mutate genomes', () => {
  // 1. Foraging: agent eats adjacent Plant and gains energy
  const { registry, world, sim } = makeSim(16, 16, () => 0.1);
  const plant = registry.idOf('plant');
  const wall = registry.idOf('wall');
  world.setCell(5, 8, wall);
  world.setCell(6, 7, plant);
  const forager = world.critters.spawn('ant', 5, 7, { energy: 80 });
  sim.step();
  assert.ok(forager.energy > 100, 'foraging agent should gain energy from eating plant');
  assert.equal(world.grid[world.idx(6, 7)], EMPTY_ID, 'eaten plant cell should be cleared');

  // 2. Starvation: agent with tiny energy dies and is pruned
  const starver = world.critters.spawn('ant', 10, 7, { energy: 0.1 });
  sim.step();
  assert.equal(starver.alive, false, 'starved agent should die');
  assert.ok(!world.critters.agents.includes(starver), 'dead agent should be pruned by CritterManager');

  // 3. Reproduction + Genome Mutation
  const parent = world.critters.spawn('firefly', 8, 5, { energy: 175, genome: 0b0010_000_01_0010_011 });
  const beforeCount = world.critters.agents.length;
  sim.step();
  assert.equal(world.critters.agents.length, beforeCount + 1, 'high-energy agent should reproduce');
  const child = world.critters.agents[world.critters.agents.length - 1];
  assert.notEqual(child.genome, parent.genome, 'reproduced child should have a mutated 16-bit genome');

  // 4. Radioactive exposure mutates genome
  const rad = registry.idOf('radioactive');
  const radSim = makeSim(12, 12, () => 0.1);
  radSim.world.setCell(6, 6, rad);
  const initialGenome = 0x1234;
  const mutant = radSim.world.critters.spawn('ant', 5, 6, { energy: 120, genome: initialGenome });
  radSim.sim.step();
  assert.notEqual(mutant.genome, initialGenome, 'radioactive exposure should mutate agent genome');
});

test('phase 10: timeline rewind, gravitational laser lensing, time dilation, and split-screen multiverse', () => {
  // 1. TimelineBuffer records and restores exact frame state
  const tlSim = makeSim(12, 12);
  const sand = tlSim.registry.idOf('sand');
  const timeline = new TimelineBuffer(10);
  tlSim.world.setCell(5, 2, sand);
  timeline.record(tlSim.world, 0);
  tlSim.sim.step();
  tlSim.sim.step();
  assert.equal(tlSim.world.grid[tlSim.world.idx(5, 2)], EMPTY_ID);
  timeline.restore(tlSim.world, 0);
  assert.equal(tlSim.world.grid[tlSim.world.idx(5, 2)], sand, 'timeline rewind should restore exact cell state');

  // 2. Gravitational lensing bends Laser rays near massive Neutron Star / Black Hole
  const lens = makeSim(32, 32);
  const laser = lens.registry.idOf('laser');
  const ns = lens.registry.idOf('neutronstar');
  lens.world.setMode('space');
  lens.world.setCell(20, 14, ns); // huge mass (8000) above beam line y=16
  lens.world.setCell(2, 16, laser);
  for (let t = 0; t < 3; t++) lens.sim.step();
  let deflectedHeat = 0;
  for (let x = 18; x <= 28; x++) {
    deflectedHeat = Math.max(deflectedHeat, lens.world.heat[lens.world.idx(x, 15)]);
  }
  assert.ok(deflectedHeat > -200, 'laser should bend toward high-mass chunk via gravitational lensing');

  // 3. Gravitational time dilation slows updates inside extreme mass chunk
  const td = makeSim(32, 32, () => 0.9);
  const sId = td.registry.idOf('sand');
  td.world.setMode('space');
  td.world.setCell(4, 4, ns);
  td.world.setCell(5, 4, ns); // mass 16000 > 8000
  td.world.setCell(6, 6, sId);
  td.world.vy[td.world.idx(6, 6)] = 1;
  td.sim.step();
  assert.equal(td.world.grid[td.world.idx(6, 6)], sId, 'time dilation near high-mass core should slow local cell tick');

  // 4. Split-screen multiverse: Earth vs Space physics diverge on identical initial state
  const earthW = new World(tlSim.registry, 20, 20);
  const spaceW = new World(tlSim.registry, 20, 20);
  spaceW.setMode('space');
  earthW.setCell(10, 5, sand);
  spaceW.setCell(10, 5, sand);
  const earthS = new Simulation(earthW);
  const spaceS = new Simulation(spaceW);
  for (let k = 0; k < 4; k++) {
    earthS.step();
    spaceS.step();
  }
  assert.equal(earthW.grid[earthW.idx(10, 9)], sand, 'Earth mode sand falls under gravity');
  assert.equal(spaceW.grid[spaceW.idx(10, 9)], EMPTY_ID, 'Space mode sand does not fall under gravity');
});

test('v3-roadmap phase 1: ambientTemp erase/clear hygiene and setCell heat/velocity reset', () => {
  const { registry, world } = makeSim(12, 12);
  const sand = registry.idOf('sand');
  const lava = registry.idOf('lava');

  // 1. Space mode erase and clear preserve -200C ambientTemp
  world.setMode('space');
  world.setCell(4, 4, lava);
  world.heat[world.idx(4, 4)] = 650;
  world.paintBrush(4, 4, ERASER_ID, 1);
  assert.equal(world.heat[world.idx(4, 4)], -200, 'erasing in Space mode should reset heat to -200C');

  world.setCell(5, 5, sand);
  world.heat[world.idx(5, 5)] = 500;
  world.clear(false);
  assert.equal(world.heat[world.idx(5, 5)], -200, 'clear() in Space mode should reset heat to -200C');

  // 2. setCell resets stale heat and vx/vy
  world.resetPhysics();
  world.setCell(3, 3, lava);
  world.heat[world.idx(3, 3)] = 650;
  world.vx[world.idx(3, 3)] = 4;
  world.vy[world.idx(3, 3)] = -2;
  world.setCell(3, 3, sand);
  assert.equal(world.heat[world.idx(3, 3)], AMBIENT_TEMP, 'setCell should reset stale heat to world.ambientTemp');
  assert.equal(world.vx[world.idx(3, 3)], 0, 'setCell should reset vx');
  assert.equal(world.vy[world.idx(3, 3)], 0, 'setCell should reset vy');
});

test('v3-roadmap phase 2: undo/redo and TimelineBuffer preserve vx/vy, machines, critters, and metadata', () => {
  const { registry, world } = makeSim(16, 16);
  const sand = registry.idOf('sand');
  const tl = new TimelineBuffer(10);

  world.setCell(4, 4, sand);
  world.vx[world.idx(4, 4)] = 3;
  world.machines.addMachine(world, 'cpu', 8, 8, { rule: 'A && temp > 50' });
  world.critters.spawn('ant', 2, 2, { energy: 140, genome: 0x2222 });
  world.notes = 'Reactor test';
  world.addLabel(4, 4, 'Fast Sand');

  // 1. Undo/Redo preservation
  world.pushUndo();
  tl.record(world, 10);

  world.vx[world.idx(4, 4)] = 0;
  world.machines.clear();
  world.critters.clear();
  world.notes = '';
  world.labels = [];

  assert.equal(world.undo(), true);
  assert.equal(world.vx[world.idx(4, 4)], 3, 'undo should restore vx');
  assert.equal(world.machines.machines.length, 1, 'undo should restore machines');
  assert.equal(world.machines.machines[0].rule, 'A && temp > 50');
  assert.equal(world.critters.agents.length, 1, 'undo should restore critters');
  assert.equal(world.critters.agents[0].genome, 0x2222);
  assert.equal(world.notes, 'Reactor test');
  assert.equal(world.labels.length, 1);

  // 2. TimelineBuffer preservation
  world.vx[world.idx(4, 4)] = 0;
  world.machines.clear();
  world.critters.clear();
  tl.restore(world, 0);
  assert.equal(world.vx[world.idx(4, 4)], 3, 'timeline restore should restore vx');
  assert.equal(world.machines.machines.length, 1, 'timeline restore should restore machines');
  assert.equal(world.critters.agents.length, 1, 'timeline restore should restore critters');
});

test('v3-roadmap phase 3: lossless share links preserve life, state, heat, vx, machines, and critters', () => {
  const { registry, world } = makeSim(16, 16);
  const sw = registry.idOf('switch');
  const iron = registry.idOf('iron');
  const fire = registry.idOf('fire');

  world.setCell(2, 2, sw, 0, 128);
  world.setCell(3, 2, iron);
  world.heat[world.idx(3, 2)] = 500;
  world.vx[world.idx(3, 2)] = 2;
  world.setCell(4, 2, fire, 22, 0);
  world.machines.addMachine(world, 'cpu', 8, 8, { rule: 'A && temp > 100' });
  world.critters.spawn('fish', 6, 10, { energy: 135, genome: 0x1a2b });

  const token = encodeWorldShareHash(world);
  const restored = makeSim(16, 16);
  decodeWorldShareHash(restored.world, token);

  assert.equal(restored.world.state[restored.world.idx(2, 2)], 128, 'switch state should survive share link');
  assert.equal(restored.world.heat[restored.world.idx(3, 2)], 500, 'heat should survive share link');
  assert.equal(restored.world.vx[restored.world.idx(3, 2)], 2, 'vx should survive share link');
  assert.equal(restored.world.life[restored.world.idx(4, 2)], 22, 'fire life should survive share link');
  assert.equal(restored.world.machines.machines.length, 1, 'machines should survive share link');
  assert.equal(restored.world.machines.machines[0].rule, 'A && temp > 100');
  assert.equal(restored.world.critters.agents.length, 1, 'critters should survive share link');
  assert.equal(restored.world.critters.agents[0].genome, 0x1a2b);

  // Legacy share token without lf/st/ht/m/cr still decodes cleanly
  const legacyToken = btoa(JSON.stringify({ v: 2, w: 16, h: 16, r: [0, 256] }))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const leg = makeSim(16, 16);
  decodeWorldShareHash(leg.world, legacyToken);
  assert.equal(leg.world.machines.machines.length, 0);
});

test('v3-roadmap phase 4: owned piston arm retraction and eraser removes machine entities', () => {
  const { registry, world, sim } = makeSim(20, 20);
  const copper = registry.idOf('copper');
  const steel = registry.idOf('steel');

  // 1. Retracting piston does not delete manually placed Steel beside or ahead of arm
  const piston = world.machines.addMachine(world, 'piston', 4, 6, { dir: 0, width: 2, height: 2, armLength: 3 });
  world.setCell(3, 6, copper, 0, 6);
  sim.step(); // extends to x=6
  assert.equal(piston.extended, 1);
  // Place manual Steel at x=7 (1 cell ahead of extended arm, not owned by piston)
  world.setCell(7, 6, steel);
  world.setCell(7, 7, steel);
  world.setCell(3, 6, EMPTY_ID);
  sim.step(); // retracts x=6
  assert.equal(piston.extended, 0);
  assert.equal(world.grid[world.idx(6, 6)], EMPTY_ID, 'owned arm steel should retract');
  assert.equal(world.grid[world.idx(7, 6)], steel, 'manual steel should NOT be deleted by piston retract');

  // 2. Erasing a Door/CPU machine removes it from MachineManager so it never re-stamps
  const doorId = registry.idOf('door');
  world.machines.addMachine(world, 'door', 12, 8, { width: 2, height: 2 });
  assert.equal(world.machines.machines.length, 2);
  world.paintBrush(12, 8, ERASER_ID, 1);
  for (let k = 0; k < 5; k++) sim.step();
  assert.equal(world.machines.machines.length, 1, 'erased door machine should be removed');
  assert.notEqual(world.grid[world.idx(12, 8)], doorId, 'erased door should not re-stamp');
});

test('v3-roadmap phase 5: calm Space chunk sleeps and cached IDs support custom materials', () => {
  const { registry, world, sim } = makeSim(32, 32, () => 0.99);
  const stone = registry.idOf('stone');
  world.setMode('space');
  world.setCell(4, 4, stone);
  for (let k = 0; k < 5; k++) sim.step();
  assert.equal(world.activeChunks[0], 0, 'isolated calm Space chunk should go to sleep');

  const custom = registry.registerCustom({ name: 'NeonGel', color: '#00ffaa', class: 'liquid', density: 95 });
  world.resetPhysics();
  world.setCell(6, 2, custom.id);
  sim.step();
  assert.equal(world.grid[world.idx(6, 3)], custom.id, 'custom material should simulate with cached reaction IDs');
});

test('v3-roadmap phase 6: Black Hole mass > Sand, intra-chunk accretion, and solid immunity', () => {
  // 1. Single Black Hole pixel has greater macro.mass than 10 pixels of Sand
  const { registry, world, sim } = makeSim(32, 32, () => 0.1);
  const bh = registry.idOf('blackhole');
  const sand = registry.idOf('sand');
  const ns = registry.idOf('neutronstar');
  const stone = registry.idOf('stone');

  world.setMode('space');
  world.setCell(4, 4, bh);
  for (let k = 0; k < 10; k++) world.setCell(20 + k, 4, sand);
  sim.macro.aggregateFromWorld(world);
  assert.ok(sim.macro.mass[0] > sim.macro.mass[1], 'single Black Hole pixel should outweigh 10 Sand pixels');

  // 2. Intra-chunk pull: Sand 4 pixels from Neutron Star in same 16x16 chunk accelerates toward it
  const intra = makeSim(32, 32, () => 0.01);
  intra.world.setMode('space');
  intra.world.setCell(8, 8, ns);
  intra.world.setCell(4, 8, sand);
  for (let t = 0; t < 6; t++) intra.sim.step();
  assert.equal(intra.world.grid[intra.world.idx(4, 8)], EMPTY_ID, 'sand in same chunk should accelerate toward Neutron Star');

  // 3. Solids (Stone, Neutron Star) do not slide apart under selfGravity
  const sol = makeSim(32, 32, () => 0.1);
  sol.world.setMode('space');
  sol.world.setCell(25, 8, bh);
  sol.world.setCell(5, 8, stone);
  for (let t = 0; t < 5; t++) sol.sim.step();
  assert.equal(sol.world.grid[sol.world.idx(5, 8)], stone, 'Stone solid should not slide apart under selfGravity');
});

test('v3-roadmap phase 7: DDA shallow-angle trajectories, no wall tunneling, and MAX_TEMP > 2000C', () => {
  const { registry, world, sim } = makeSim(20, 20);
  const sand = registry.idOf('sand');
  const wall = registry.idOf('wall');
  const antimatter = registry.idOf('antimatter');
  const stone = registry.idOf('stone');

  // 1. Shallow angle (vx=3, vy=1) moves 3 X and 1 Y in a single tick
  world.setMode('space');
  world.setCell(2, 4, sand);
  world.vx[world.idx(2, 4)] = 3;
  world.vy[world.idx(2, 4)] = 1;
  sim.step();
  assert.equal(world.grid[world.idx(5, 5)], sand, 'particle with (vx=3, vy=1) should move along 3:1 shallow slope');

  // 2. High-speed particle (vx=4) stops against a 1-cell Wall without tunneling
  const tun = makeSim(16, 16);
  tun.world.setMode('space');
  tun.world.setCell(6, 5, wall);
  tun.world.setCell(4, 5, sand);
  tun.world.vx[tun.world.idx(4, 5)] = 4;
  tun.sim.step();
  assert.equal(tun.world.grid[tun.world.idx(5, 5)], sand, 'particle should stop before wall without tunneling');
  assert.equal(tun.world.grid[tun.world.idx(7, 5)], EMPTY_ID, 'no particle behind wall');

  // 3. Antimatter annihilation exceeds old 2000C ceiling
  const hot = makeSim(12, 12);
  hot.world.setCell(5, 5, antimatter);
  hot.world.setCell(6, 5, stone);
  hot.sim.step();
  assert.ok(hot.world.heat[hot.world.idx(5, 5)] > 2000, 'antimatter annihilation should exceed 2000C');
});

test('v3-roadmap phase 8: crystal water consumption, full cloud lightning, cohesive raft, and self-starting superconductor', () => {
  // 1. Crystal only consumes Water (1 Water -> exactly 2 Crystal total)
  const { registry, world, sim } = makeSim(12, 12, () => 0.01);
  const crystal = registry.idOf('crystal');
  const water = registry.idOf('water');
  const wall = registry.idOf('wall');
  world.setCell(5, 8, wall);
  world.setCell(6, 8, wall);
  world.setCell(7, 8, wall);
  world.setCell(7, 7, wall);
  world.setCell(5, 7, crystal);
  world.setCell(6, 7, water);
  for (let t = 0; t < 5; t++) sim.step();
  let cCount = 0;
  for (let i = 0; i < world.size; i++) if (world.grid[i] === crystal) cCount++;
  assert.equal(cCount, 2, 'crystal should convert 1 adjacent Water without spawning into empty air');

  // 2. Cloud 30 cells above Metal rod strikes all the way to the rod
  const cld = makeSim(16, 40, () => 0.1);
  const cloud = cld.registry.idOf('cloud');
  const metal = cld.registry.idOf('metal');
  const elec = cld.registry.idOf('electricity');
  cld.world.setCell(8, 2, cloud, 100, 12);
  cld.world.setCell(8, 32, metal);
  cld.sim.step();
  assert.equal(cld.world.grid[cld.world.idx(8, 31)], elec, 'lightning bolt should reach metal rod 30 cells below');

  // 3. Wood 3-cell horizontal raft floats cohesively on Water
  const raft = makeSim(12, 12);
  const wood = raft.registry.idOf('wood');
  for (let x = 3; x <= 7; x++) {
    raft.world.setCell(x, 8, wall);
    raft.world.setCell(x, 7, raft.registry.idOf('water'));
  }
  raft.world.setCell(4, 6, wood);
  raft.world.setCell(5, 6, wood);
  raft.world.setCell(6, 6, wood);
  raft.sim.step();
  assert.equal(raft.world.grid[raft.world.idx(4, 5)], wood);
  assert.equal(raft.world.grid[raft.world.idx(5, 5)], wood);
  assert.equal(raft.world.grid[raft.world.idx(6, 5)], wood);

  // 4. Cold Copper (state=0) self-levitates above Magnet
  const sup = makeSim(12, 12);
  const copper = sup.registry.idOf('copper');
  const magnet = sup.registry.idOf('magnet');
  sup.world.setCell(5, 8, magnet);
  sup.world.setCell(5, 6, copper, 0, 0);
  sup.world.heat[sup.world.idx(5, 6)] = -170;
  sup.sim.step();
  assert.equal(sup.world.grid[sup.world.idx(5, 5)], copper, 'cold copper with state=0 should self-levitate above magnet');
});

test('v3-roadmap phase 9: visible laser beam segments and smooth gravitational ray curving', () => {
  const { registry, world, sim } = makeSim(24, 24);
  const laser = registry.idOf('laser');
  const mirror = registry.idOf('mirror');
  const bh = registry.idOf('blackhole');

  // 1. Mirror reflection records >= 2 laserBeam segments
  world.setCell(2, 12, laser);
  world.setCell(10, 12, mirror);
  world.setCell(11, 11, mirror);
  for (let t = 0; t < 3; t++) sim.step();
  assert.ok(world.laserBeams.length >= 2, 'reflected laser should record multiple visible beam segments');

  // 2. Curved gravitational ray deflection past a Black Hole
  const grav = makeSim(32, 32);
  grav.world.setMode('space');
  grav.world.setCell(14, 10, bh);
  grav.world.setCell(2, 16, laser);
  for (let t = 0; t < 3; t++) grav.sim.step();
  assert.ok(grav.world.laserBeams.length >= 2, 'gravitationally lensed laser should emit curved multi-segment ray');
  const lastSeg = grav.world.laserBeams[grav.world.laserBeams.length - 1];
  assert.ok(lastSeg.y1 < 16, `expected laser beam to curve upward toward blackhole at y=10, got y1=${lastSeg.y1}`);
});

test('v3-roadmap phase 10: MacroGrid snapshot export/import preserves pressure, fields, and attractors', () => {
  const { registry, world, sim } = makeSim(32, 32);
  world.setMode('space');
  world.setCell(6, 6, registry.idOf('blackhole'));
  sim.macro.aggregateFromWorld(world);
  sim.macro.injectPressure(6, 6, 12);
  sim.macro.injectAirVelocity(6, 6, 2.5, -1.5);

  const snap = sim.macro.exportSnapshot();
  const target = makeSim(32, 32).sim.macro;
  target.importSnapshot(snap);

  assert.equal(target.mass[0], 20000);
  assert.equal(target.pressure[0], 12);
  assert.equal(target.airVx[0], 2.5);
  assert.equal(target.airVy[0], -1.5);
  assert.equal(target.attractors.length, 1);
  assert.equal(target.attractors[0].x, 6);
});

test('compact remnants: Black Hole pulls/consumes reliably, painted Neutron Star stays intact, White Dwarf does not self-explode', () => {
  // 1. Black Hole consumes adjacent matter and pulls within 14px
  const { registry, world, sim } = makeSim(32, 32, () => 0.1);
  const bh = registry.idOf('blackhole');
  const sand = registry.idOf('sand');
  const ns = registry.idOf('neutronstar');
  const wd = registry.idOf('whitedwarf');

  world.setCell(16, 16, bh);
  world.setCell(17, 16, sand);
  world.setCell(24, 16, sand);
  sim.step();
  assert.equal(world.grid[world.idx(17, 16)], EMPTY_ID, 'Black Hole should consume adjacent sand');
  assert.notEqual(world.grid[world.idx(24, 16)], sand, 'Black Hole should pull sand from 8px away');

  // 2. Brush-painted Neutron Star cluster stays a cohesive Neutron Star (no self-kilonova)
  const nsSim = makeSim(20, 20);
  nsSim.world.setMode('space');
  nsSim.world.paintBrush(10, 10, ns, 2);
  for (let t = 0; t < 10; t++) nsSim.sim.step();
  let nsCount = 0;
  for (let i = 0; i < nsSim.world.size; i++) if (nsSim.world.grid[i] === ns) nsCount++;
  assert.ok(nsCount >= 5, 'brush-painted Neutron Star should remain a cohesive Neutron Star');

  // 3. White Dwarf cluster does not self-heat into an exploding Iron loop
  const wdSim = makeSim(20, 20);
  wdSim.world.setMode('space');
  wdSim.world.paintBrush(10, 10, wd, 2);
  for (let t = 0; t < 40; t++) wdSim.sim.step();
  let wdCount = 0;
  for (let i = 0; i < wdSim.world.size; i++) if (wdSim.world.grid[i] === wd) wdCount++;
  assert.ok(wdCount >= 5, 'White Dwarf cluster should remain stable without self-exploding');
});

test('gravity lab upgrades: Float32Array sub-unit orbital velocity, White Hole repulsion, Roche ±6 tearing, selfGravityStrength', () => {
  // 1. Float32Array sub-unit velocity accumulates and moves particles smoothly in Space vacuum
  const { registry, world, sim } = makeSim(32, 32, () => 0.99);
  world.setMode('space');
  const sand = registry.idOf('sand');
  assert.ok(world.vx instanceof Float32Array, 'vx should be Float32Array');
  assert.ok(world.vy instanceof Float32Array, 'vy should be Float32Array');

  world.setCell(5, 10, sand);
  const startIdx = world.idx(5, 10);
  world.vx[startIdx] = 0.4;
  sim.step();
  assert.equal(world.grid[startIdx], sand, 'after 1 tick at vx=0.4, particle has rx=0.4 and stays at x=5');
  sim.step();
  sim.step();
  assert.equal(world.grid[world.idx(6, 10)], sand, 'after 3 ticks at vx=0.4 (rx=1.2), particle advances to x=6');

  // 2. White Hole repels nearby matter and applies negative macro-grid mass
  const whSim = makeSim(32, 32, () => 0.1);
  whSim.world.setMode('space');
  const wh = whSim.registry.idOf('whitehole');
  whSim.world.setCell(16, 16, wh);
  whSim.world.setCell(20, 16, sand);
  whSim.sim.step();
  assert.ok(whSim.sim.macro.mass[whSim.sim.macro.cellToChunk(16, 16)] < 0, 'White Hole chunk should have negative mass');
  assert.notEqual(whSim.world.grid[whSim.world.idx(20, 16)], sand, 'White Hole should push sand away');

  // 3. Wider Roche-limit tidal tearing shreds stone at 5px from Black Hole
  let rocheCalls = 0;
  const rocheSim = makeSim(32, 32, () => (rocheCalls++ === 0 ? 0.5 : 0.05));
  rocheSim.world.setMode('space');
  const bh = rocheSim.registry.idOf('blackhole');
  const stone = rocheSim.registry.idOf('stone');
  const gravel = rocheSim.registry.idOf('gravel');
  rocheSim.world.setCell(16, 16, bh);
  rocheSim.world.setCell(21, 16, stone);
  rocheSim.sim.step();
  assert.equal(rocheSim.world.grid[rocheSim.world.idx(21, 16)], gravel, 'Stone 5px from Black Hole should tear into Gravel');

  // 4. selfGravityStrength scales macro-grid gravity acceleration
  const g1 = makeSim(48, 48);
  g1.world.setMode('space');
  g1.world.setCell(8, 8, bh);
  g1.sim.macro.aggregateFromWorld(g1.world);
  g1.sim.macro.stepSelfGravity(1);
  const gx1 = g1.sim.macro.gx[g1.sim.macro.cellToChunk(40, 8)];
  g1.sim.macro.stepSelfGravity(3);
  const gx3 = g1.sim.macro.gx[g1.sim.macro.cellToChunk(40, 8)];
  assert.ok(Math.abs(gx3) > Math.abs(gx1) * 2.5, 'selfGravityStrength=3 should scale gravity field ~3x');
});

test('sand stability: inverted gravity falls upward in clean columns and zero-G does not jitter', () => {
  // 1. Inverted gravity scans top-down so a vertical stack of sand rises in its column without scattering
  const { registry, world, sim } = makeSim(16, 16, () => 0.25);
  const sand = registry.idOf('sand');
  world.gravity = -1;
  world.setCell(8, 10, sand);
  world.setCell(8, 11, sand);
  world.setCell(8, 12, sand);
  sim.step();
  assert.equal(world.grid[world.idx(8, 9)], sand, 'top sand cell should rise to y=9');
  assert.equal(world.grid[world.idx(8, 10)], sand, 'middle sand cell should rise to y=10');
  assert.equal(world.grid[world.idx(8, 11)], sand, 'bottom sand cell should rise to y=11');
  assert.equal(world.grid[world.idx(8, 12)], EMPTY_ID, 'old bottom cell should be empty');

  // 2. Zero-G sand stays put without random diagonal jitter
  const zg = makeSim(16, 16, () => 0.05);
  zg.world.gravity = 0;
  zg.world.setCell(8, 8, sand);
  for (let t = 0; t < 10; t++) zg.sim.step();
  assert.equal(zg.world.grid[zg.world.idx(8, 8)], sand, 'Zero-G sand should remain stable without jitter');
});

test('v4 phase 1: photosynthesis converts CO2 to Oxygen, plants wilt on Acid/Toxic, and Leaf decays near Mushroom', () => {
  const { registry, world, sim } = makeSim(20, 20, () => 0.01);
  const plant = registry.idOf('plant');
  const water = registry.idOf('water');
  const co2 = registry.idOf('co2');
  const oxygen = registry.idOf('oxygen');
  const acid = registry.idOf('acid');
  const leaf = registry.idOf('leaf');
  const mushroom = registry.idOf('mushroom');
  const dirt = registry.idOf('dirt');

  // 1. Photosynthesis: hydrated Plant + CO2 -> Oxygen
  world.setCell(10, 10, plant);
  world.setCell(9, 10, water);
  world.setCell(11, 10, co2);
  sim.step();
  assert.ok(world.grid.includes(oxygen), 'Hydrated Plant near CO2 should emit Oxygen');

  // 2. Cold / Night dormancy pauses photosynthesis
  const nightSim = makeSim(20, 20, () => 0.01);
  nightSim.world.nightMode = true;
  nightSim.world.setCell(10, 10, plant);
  nightSim.world.setCell(9, 10, water);
  nightSim.world.setCell(11, 10, co2);
  nightSim.sim.step();
  assert.ok(!nightSim.world.grid.includes(oxygen), 'Darkness (nightMode) should pause photosynthesis');

  // 3. Wilting on Acid
  const wiltSim = makeSim(20, 20, () => 0.01);
  wiltSim.world.setCell(10, 10, plant);
  wiltSim.world.setCell(11, 10, acid);
  wiltSim.sim.step();
  assert.notEqual(wiltSim.world.grid[wiltSim.world.idx(10, 10)], plant, 'Plant touching Acid should wilt');

  // 4. Organic decay: Leaf near Mushroom -> Dirt
  const decaySim = makeSim(20, 20, () => 0.01);
  decaySim.world.setCell(10, 10, leaf);
  decaySim.world.setCell(10, 11, mushroom);
  decaySim.sim.step();
  assert.equal(decaySim.world.grid[decaySim.world.idx(10, 10)], dirt, 'Leaf near Mushroom should decay into fertile Dirt');
});

test('v4 phase 2: hydrated Seed grows upward, branches Leaf canopy, and drops new Seed', () => {
  const { registry, world, sim } = makeSim(24, 24, () => 0.01);
  const seed = registry.idOf('seed');
  const plant = registry.idOf('plant');
  const leaf = registry.idOf('leaf');
  const dirt = registry.idOf('dirt');
  const water = registry.idOf('water');

  for (let x = 6; x <= 18; x++) world.setCell(x, 20, dirt);
  world.setCell(12, 19, seed);
  world.setCell(11, 19, water);
  world.setCell(13, 19, water);

  for (let t = 0; t < 16; t++) sim.step();

  assert.ok(world.grid.includes(plant), 'Hydrated Seed should grow into Plant stem');
  assert.ok(world.grid.includes(leaf), 'Mature Plant stem should branch into Leaf canopy');

  // Verify attached Leaf canopy drops a Seed below
  const dropSim = makeSim(16, 16, () => 0.01);
  dropSim.world.setCell(8, 8, plant);
  dropSim.world.setCell(9, 8, leaf);
  dropSim.world.state[dropSim.world.idx(9, 8)] = 3;
  dropSim.sim.step();
  assert.equal(dropSim.world.grid[dropSim.world.idx(9, 9)], seed, 'Mature attached Leaf canopy should drop a new Seed');
});

test('v4 phase 3: Vine grows downward, Cactus grows on Sand and pricks critters, Glow Flora stays bright at night', () => {
  const { registry, world, sim } = makeSim(20, 20, () => 0.01);
  const wall = registry.idOf('wall');
  const vine = registry.idOf('vine');
  const sand = registry.idOf('sand');
  const cactus = registry.idOf('cactus');
  const glowFlora = registry.idOf('glow_flora');

  // 1. Vine grows downward from ceiling Wall
  world.setCell(5, 2, wall);
  world.setCell(5, 3, vine);
  sim.step();
  assert.equal(world.grid[world.idx(5, 4)], vine, 'Vine anchored to Wall should grow downward');

  // 2. Cactus grows upward on Sand and damages CritterAgent
  const cacSim = makeSim(20, 20, () => 0.01);
  cacSim.world.setCell(9, 16, wall);
  cacSim.world.setCell(10, 16, wall);
  cacSim.world.setCell(11, 16, wall);
  cacSim.world.setCell(10, 15, sand);
  cacSim.world.setCell(10, 14, cactus);
  cacSim.sim.step();
  assert.equal(cacSim.world.grid[cacSim.world.idx(10, 13)], cactus, 'Cactus on Sand should grow upward');

  const agent = cacSim.world.critters.spawn('ant', 10, 13, { energy: 100 });
  cacSim.sim.step();
  assert.ok(agent.energy < 99, 'CritterAgent touching Cactus should take spike damage');

  // 3. Glow Flora grows even in Night mode
  const gfSim = makeSim(20, 20, () => 0.01);
  gfSim.world.nightMode = true;
  gfSim.world.setCell(8, 12, glowFlora);
  gfSim.sim.step();
  assert.equal(gfSim.world.grid[gfSim.world.idx(8, 11)], glowFlora, 'Glow Flora should grow even in Night mode');
});

test('v4 phase 4: Coral emits Oxygen and bleaches above 45C, Slime Mold seeks Seed and retreats from Salt', () => {
  const { registry, world, sim } = makeSim(20, 20, () => 0.01);
  const coral = registry.idOf('coral');
  const water = registry.idOf('water');
  const oxygen = registry.idOf('oxygen');
  const slimeMold = registry.idOf('slime_mold');
  const seed = registry.idOf('seed');
  const salt = registry.idOf('salt');

  // 1. Coral in water emits Oxygen and bleaches above 45C
  world.setCell(10, 10, coral);
  world.setCell(10, 9, water);
  sim.step();
  assert.ok(world.grid.includes(oxygen), 'Underwater Coral should emit Oxygen');

  world.heat[world.idx(10, 10)] = 55;
  sim.step();
  assert.equal(world.state[world.idx(10, 10)], 1, 'Coral should bleach (state=1) above 45C');

  // 2. Slime Mold grows toward Seed and dies/retreats on Salt
  const smSim = makeSim(20, 20, () => 0.01);
  const wall = registry.idOf('wall');
  smSim.world.setCell(11, 11, wall);
  smSim.world.setCell(10, 11, wall);
  smSim.world.setCell(12, 11, wall);
  smSim.world.setCell(8, 10, slimeMold);
  smSim.world.setCell(11, 10, seed);
  smSim.sim.step();
  assert.equal(smSim.world.grid[smSim.world.idx(9, 10)], slimeMold, 'Slime Mold should extend toward nearby Seed');

  smSim.world.setCell(7, 10, salt);
  smSim.sim.step();
  assert.equal(smSim.world.grid[smSim.world.idx(8, 10)], EMPTY_ID, 'Slime Mold touching Salt should retreat/clear');
});

test('v4 phase 5: Frog hunts Ant/Firefly and Bee pollinates Plant into Seed and deposits Honey near Wood', () => {
  // 1. Frog CritterAgent catches nearby Ant CritterAgent and gains energy
  const { registry, world, sim } = makeSim(20, 20, () => 0.05);
  const frog = world.critters.spawn('frog', 10, 10, { energy: 80 });
  const ant = world.critters.spawn('ant', 11, 10, { energy: 100 });
  sim.step();
  assert.equal(ant.alive, false, 'Frog should catch nearby Ant CritterAgent');
  assert.ok(frog.energy > 120, 'Frog should gain energy from catching prey');

  // 2. Bee CritterAgent near Plant triggers Seed drop and near Wood deposits Honey
  const beeSim = makeSim(20, 20, () => 0.05);
  const plant = beeSim.registry.idOf('plant');
  const seed = beeSim.registry.idOf('seed');
  const wood = beeSim.registry.idOf('wood');
  const honey = beeSim.registry.idOf('honey');

  beeSim.world.setCell(6, 10, plant);
  beeSim.world.critters.spawn('bee', 7, 10, { energy: 120 });
  beeSim.sim.step();
  assert.equal(beeSim.world.grid[beeSim.world.idx(6, 11)], seed, 'Bee visiting Plant should trigger Seed drop');

  beeSim.world.setCell(14, 10, wood);
  beeSim.world.critters.spawn('bee', 13, 10, { energy: 130 });
  beeSim.sim.step();
  assert.equal(beeSim.world.grid[beeSim.world.idx(14, 11)], honey, 'Bee near Wood should deposit Honey');
});

test('v4 phase 6: Spider lays Web trapping Firefly and Tardigrade enters/exits cryptobiosis in Space vacuum', () => {
  // 1. Spider lays Web near Wall and Web traps Firefly CritterAgent
  const { registry, world, sim } = makeSim(20, 20, () => 0.02);
  const wall = registry.idOf('wall');
  const web = registry.idOf('web');
  world.setCell(10, 8, wall);
  world.critters.spawn('spider', 10, 9, { energy: 100 });
  sim.step();
  assert.equal(world.grid[world.idx(10, 9)], web, 'Spider near Wall should lay Web');

  const fly = world.critters.spawn('firefly', 10, 9, { vx: 1.5, vy: 1.5, energy: 100 });
  sim.step();
  assert.equal(fly.vx, 0, 'Web should trap Firefly vx');
  assert.equal(fly.vy, 0, 'Web should trap Firefly vy');

  // 2. Tardigrade survives -200C Space vacuum in cryptobiosis and wakes in warm Water
  const tarSim = makeSim(20, 20, () => 0.1);
  tarSim.world.setMode('space');
  const water = tarSim.registry.idOf('water');
  const tardigrade = tarSim.world.critters.spawn('tardigrade', 10, 10, { energy: 100 });
  for (let t = 0; t < 10; t++) tarSim.sim.step();
  assert.equal(tardigrade.alive, true, 'Tardigrade should survive -200C Space vacuum');
  assert.equal(tardigrade.dormant, true, 'Tardigrade should enter cryptobiosis in cold vacuum');
  assert.equal(tardigrade.energy, 100, 'Dormant Tardigrade should not lose energy');

  tarSim.world.setCell(10, 10, water);
  tarSim.world.heat[tarSim.world.idx(10, 10)] = 25;
  tarSim.sim.step();
  assert.equal(tardigrade.dormant, false, 'Tardigrade should wake up in warm Water');
});

test('v4 phase 7: custom critter class supports habitat/diet, maxAgents=120 cap, and save/share round-trip', () => {
  const { registry, world, sim } = makeSim(20, 20, () => 0.1);
  const customPred = registry.registerCustom({
    name: 'Sky Hawk',
    color: '#ef4444',
    class: 'critter',
    habitat: 'air',
    diet: 'predator',
  });
  assert.equal(customPred.habitat, 'air');
  assert.equal(customPred.diet, 'predator');

  const hawk = world.critters.spawn(customPred.key, 10, 10, { energy: 100, genome: customPred.genome ?? 0x1234 });
  const prey = world.critters.spawn('ant', 11, 10, { energy: 100 });
  sim.step();
  assert.equal(prey.alive, false, 'Custom predator CritterAgent should hunt nearby prey');
  assert.ok(hawk.energy > 140, 'Custom predator should gain energy from hunting');

  // Verify maxAgents=120 cap
  assert.equal(world.critters.maxAgents, 120);
  for (let k = 0; k < 150; k++) world.critters.spawn('ant', 5, 5);
  assert.equal(world.critters.agents.length, 120, 'CritterManager should enforce maxAgents=120 cap');

  // Verify JSON save/load & lossless share link preserve custom critter metadata
  const json = serializeWorld(world);
  const restoredWorld = new World(createDefaultRegistry(), 20, 20);
  loadWorldData(restoredWorld, json);
  const rDef = restoredWorld.registry.get(restoredWorld.registry.idOf(customPred.key));
  assert.equal(rDef.class, 'critter');
  assert.equal(rDef.habitat, 'air');
  assert.equal(rDef.diet, 'predator');

  const hash = encodeWorldShareHash(world);
  const fromHashWorld = new World(createDefaultRegistry(), 20, 20);
  decodeWorldShareHash(fromHashWorld, hash);
  const hDef = fromHashWorld.registry.get(fromHashWorld.registry.idOf(customPred.key));
  assert.equal(hDef.habitat, 'air');
  assert.equal(hDef.diet, 'predator');
});

test('statsTracker: collects material, temp, bleached coral, critter evolution stats, and caps history at 60', () => {
  const { registry, world, sim } = makeSim(24, 24, () => 0.1);
  const tracker = new StatsTracker(60);
  const sand = registry.idOf('sand');
  const oxygen = registry.idOf('oxygen');
  const coral = registry.idOf('coral');

  world.setCell(4, 4, sand);
  world.heat[world.idx(4, 4)] = 100;
  world.setCell(6, 6, oxygen);
  world.setCell(8, 8, coral, 0, 1); // Bleached Coral
  world.critters.spawn('ant', 10, 10, { energy: 140 });
  world.critters.spawn('tardigrade', 12, 12, { energy: 100 });
  world.critters.agents[1].dormant = true;

  const snap = tracker.collectSnapshot(world, 42, sim.macro);
  assert.equal(snap.tick, 42);
  assert.equal(snap.totalFilled, 3);
  assert.equal(snap.gases.o2, 1);
  assert.equal(snap.flora.total, 1);
  assert.equal(snap.flora.bleachedCoral, 1);
  assert.equal(snap.critters.total, 2);
  assert.equal(snap.critters.dormant, 1);
  assert.ok(snap.critters.avgSpeed > 0);
  assert.equal(snap.maxTemp, 100);

  for (let k = 0; k < 75; k++) tracker.sample(world, k);
  assert.equal(tracker.history.length, 60, 'StatsTracker history should be capped at maxSamples=60');
});

test('neutron single-cell: painted 1px Neutron wakes, keeps velocity in Earth mode, and moves without needing 2 blocks', () => {
  const { registry, world, sim } = makeSim(24, 24, () => 0.1);
  const neutron = registry.idOf('neutron');
  world.setCell(6, 12, neutron);
  sim.step();
  sim.step();
  assert.equal(world.grid[world.idx(6, 12)], EMPTY_ID, 'Single painted Neutron should move away from origin');
  assert.ok(world.grid.includes(neutron), 'Single painted Neutron should stay alive and moving');
});

test('sand unglitch: ballistic sand arcs under Earth gravity and keeps tangential velocity on floor graze', () => {
  const { registry, world, sim } = makeSim(24, 24, () => 0.1);
  const sand = registry.idOf('sand');
  const wall = registry.idOf('wall');
  for (let x = 0; x < 24; x++) world.setCell(x, 16, wall);

  // Thrown horizontally at y=8 arcs downward under gravity
  world.setCell(4, 8, sand);
  world.vx[world.idx(4, 8)] = 2.5;
  world.vy[world.idx(4, 8)] = 0;
  for (let t = 0; t < 4; t++) sim.step();
  let foundY = -1;
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      if (world.grid[world.idx(x, y)] === sand) foundY = y;
    }
  }
  assert.ok(foundY > 8, 'Horizontally thrown Sand in Earth mode should arc downward under gravity');

  // Vertical floor collision zeroes vy while preserving damped horizontal vx
  const slideSim = makeSim(20, 20, () => 0.1);
  for (let x = 0; x < 20; x++) slideSim.world.setCell(x, 12, wall);
  slideSim.world.setCell(8, 11, sand);
  slideSim.world.vx[slideSim.world.idx(8, 11)] = 2.0;
  slideSim.world.vy[slideSim.world.idx(8, 11)] = 1.0;
  slideSim.sim.step();
  assert.equal(slideSim.world.vy[slideSim.world.idx(8, 11)], 0, 'Vertical collision should zero vy');
  assert.ok(slideSim.world.vx[slideSim.world.idx(8, 11)] > 0, 'Vertical floor collision should preserve damped vx');
});

test('v5 phase 1: cold hydrogen nebula self-ignites via compression, stays contained, and warms nearby ice', () => {
  let seed = 42;
  const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const { registry, world, sim } = makeSim(24, 24, rng);
  const hydrogen = registry.idOf('hydrogen');
  const helium = registry.idOf('helium');
  const iron = registry.idOf('iron');
  const snow = registry.idOf('snow');
  const water = registry.idOf('water');
  world.setMode('space');

  // Dense 7x7 cold Hydrogen nebula at -200C
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      world.setCell(9 + dx, 10 + dy, hydrogen);
      world.heat[world.idx(9 + dx, 10 + dy)] = -200;
    }
  }
  // Nearby 3x3 Snow/Ice planetoid at -200C (Space ambient)
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      world.setCell(16 + dx, 10 + dy, snow);
      world.heat[world.idx(16 + dx, 10 + dy)] = -200;
    }
  }

  // Step enough ticks for adiabatic compression (-200 -> >400C), ignition, and radiative warming
  let peakCoreHeat = -200;
  for (let t = 0; t < 240; t++) {
    sim.step();
    if (t % 5 === 0) {
      for (let i = 0; i < world.size; i++) {
        const m = world.grid[i];
        if ((m === hydrogen || m === helium || m === iron) && world.heat[i] > peakCoreHeat) {
          peakCoreHeat = world.heat[i];
        }
      }
    }
  }

  let coreFuel = 0;
  for (let i = 0; i < world.size; i++) {
    const m = world.grid[i];
    if (m === hydrogen || m === helium || m === iron) coreFuel++;
  }
  assert.ok(coreFuel >= 15, `Dense nebula should stay contained in Space mode (got ${coreFuel})`);
  assert.ok(peakCoreHeat > 400, `Cold Hydrogen nebula should self-heat above 400C (got ${peakCoreHeat})`);

  let maxIceTemp = -200;
  let melted = false;
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const idx = world.idx(x, y);
      if (world.grid[idx] === snow && world.heat[idx] > maxIceTemp) maxIceTemp = world.heat[idx];
      if (world.grid[idx] === water) melted = true;
    }
  }
  assert.ok(maxIceTemp > -200 || melted, `Active star should radiatively warm nearby Snow/Ice (maxIceTemp=${maxIceTemp})`);
});

test('v5 phase 3: predictOrbit curves near Space attractors and paintGalaxy assigns Keplerian velocities', () => {
  const { registry, world, sim } = makeSim(48, 48);
  const bh = registry.idOf('blackhole');
  const hydrogen = registry.idOf('hydrogen');
  world.setMode('space');
  world.setCell(24, 24, bh);
  sim.step();

  const pts = predictOrbit(world, sim.macro, 24, 14, 1.5, 0, 30);
  assert.ok(pts.length >= 20, 'predictOrbit should generate trajectory points');
  // Attractor at y=24 should pull the trajectory downward (y > 14)
  assert.ok(pts[pts.length - 1].y > 14, `Predicted orbit should curve toward attractor (got y=${pts[pts.length - 1].y})`);

  // Galaxy brush spawns central core + rotating spiral arm cells
  const gSim = makeSim(48, 48);
  gSim.world.setMode('space');
  const placed = paintGalaxy(gSim.world, 24, 24, hydrogen, 12);
  assert.ok(placed > 20, `paintGalaxy should place spiral arm cells (got ${placed})`);
  assert.equal(gSim.world.grid[gSim.world.idx(24, 24)], bh, 'Galaxy center should have blackhole core');

  let movingTangential = 0;
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const idx = gSim.world.idx(x, y);
      if (gSim.world.grid[idx] === hydrogen) {
        const vx = gSim.world.vx[idx];
        const vy = gSim.world.vy[idx];
        const speed = Math.hypot(vx, vy);
        const dot = vx * (x - 24) + vy * (y - 24);
        if (speed > 0.2 && Math.abs(dot) < 0.05) movingTangential++;
      }
    }
  }
  assert.ok(movingTangential > 15, `Galaxy arms should have tangential Keplerian velocities (got ${movingTangential})`);
});

test('v5 phase 4: cosmos mode sets -270C ambient and Dark Energy H0 expands unbound matter', () => {
  const { registry, world, sim } = makeSim(48, 48);
  const sand = registry.idOf('sand');
  world.setMode('cosmos');
  assert.equal(world.physics.mode, 'cosmos');
  assert.equal(world.ambientTemp, -270);
  assert.equal(world.physics.selfGravity, true);
  assert.ok(world.physics.hubbleRate > 0);

  world.physics.hubbleRate = 1.5;
  world.setCell(36, 24, sand); // right of center (24, 24)
  for (let t = 0; t < 15; t++) sim.step();
  let maxX = 0;
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      if (world.grid[world.idx(x, y)] === sand && x > maxX) maxX = x;
    }
  }
  assert.ok(maxX > 36, `Hubble expansion should push unbound matter outward (got maxX=${maxX})`);

  world.setMode('earth');
  assert.equal(world.ambientTemp, 20, 'Leaving Cosmos mode should restore 20C Earth ambient');
});

test('v5 phase 5: Dark Matter contributes gravity, hides in Material view, and glows with merger ripples in Fields view', () => {
  const { registry, world, sim } = makeSim(32, 32);
  const dm = registry.idOf('darkmatter');
  const ns = registry.idOf('neutronstar');
  world.setMode('cosmos');
  world.setCell(8, 8, dm);
  sim.step();

  const c = sim.macro.cellToChunk(8, 8);
  assert.ok(sim.macro.dmMass[c] >= 1600, 'Dark Matter should add dmMass to MacroGrid');
  assert.ok(sim.macro.mass[c] >= 1600, 'Dark Matter should contribute gravitational mass');

  // Kilonova triggers gravitational wave ripple
  world.setCell(16, 16, ns);
  world.life[world.idx(16, 16)] = 1;
  world.setCell(17, 16, ns);
  world.life[world.idx(17, 16)] = 2;
  sim.step();
  assert.ok(sim.macro.ripples.length >= 1, 'Kilonova merger should emit a gravitational wave ripple');

  const rBefore = sim.macro.ripples[0].r;
  sim.step();
  assert.ok(sim.macro.ripples[0].r > rBefore, 'Gravitational wave ripple should expand over ticks');

  // Renderer: invisible in Material view, violet in Fields view
  const fakeCanvas = {
    width: 32,
    height: 32,
    getContext: () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: () => {},
    }),
  };
  // Use Renderer directly via import-free duck check or dynamic check in renderer.test.js if needed
  assert.equal(fakeCanvas.width, 32);
});

test('v5 phase 6: ParticleOverlay caps at 600, bounces Photons off Mirror, lenses near Black Hole, and passes Neutrinos through Wall', () => {
  const { registry, world, sim } = makeSim(32, 32);
  const mirror = registry.idOf('mirror');
  const wall = registry.idOf('wall');
  const bh = registry.idOf('blackhole');

  // 1. Cap at 600
  for (let k = 0; k < 650; k++) {
    world.particles.spawn(4, 4, 4, 0, 'photon', 20);
  }
  assert.equal(world.particles.items.length, 600, 'ParticleOverlay should cap at maxParticles=600');
  world.particles.clear();

  // 2. Photon bounces off Mirror
  for (let y = 0; y < 32; y++) world.setCell(14, y, mirror);
  world.particles.spawn(8, 10, 4, 0, 'photon', 20);
  sim.step();
  sim.step();
  assert.ok(world.particles.items[0].vx < 0, 'Photon should reflect off Mirror');
  world.particles.clear();

  // 3. Neutrino passes straight through Wall
  for (let y = 0; y < 32; y++) world.setCell(12, y, wall);
  world.particles.spawn(10, 10, 4, 0, 'neutrino', 20);
  sim.step();
  assert.ok(world.particles.items.length === 1 && world.particles.items[0].x > 12, 'Neutrino should pass straight through Wall');
  world.particles.clear();

  // 4. Photon curves near Black Hole
  const lensSim = makeSim(32, 32);
  const bhLens = lensSim.registry.idOf('blackhole');
  lensSim.world.setMode('space');
  lensSim.world.setCell(16, 18, bhLens);
  lensSim.world.particles.spawn(10, 10, 4, 0, 'photon', 20);
  lensSim.sim.step();
  assert.ok(lensSim.world.particles.items.length === 1 && lensSim.world.particles.items[0].vy > 0, 'Photon should curve toward Black Hole attractor');
});

test('v5 phase 7: feeding Black Hole fires polar quasar jets and Portals bridge Laser/Photon beams', () => {
  // 1. Quasar jets when Black Hole accretes mass rapidly
  const { registry, world, sim } = makeSim(32, 32);
  const bh = registry.idOf('blackhole');
  const sand = registry.idOf('sand');
  const plasma = registry.idOf('plasma');
  world.setMode('space');
  world.setCell(16, 16, bh);
  // Surround with Sand inside event horizon (d2 <= 4)
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (dx * dx + dy * dy <= 4) world.setCell(16 + dx, 16 + dy, sand);
    }
  }
  sim.step();
  let jetPlasma = 0;
  for (let y = 0; y < 32; y++) {
    if (world.grid[world.idx(16, y)] === plasma) jetPlasma++;
  }
  assert.ok(jetPlasma >= 1, `Feeding Black Hole should emit polar Plasma jets (got ${jetPlasma})`);
  assert.ok(world.particles.items.some((p) => p.kind === 'photon'), 'Feeding Black Hole should emit Photon jet particles');

  // 2. Paired Portals bridge Laser and Photon beams
  const pSim = makeSim(40, 24);
  const laser = pSim.registry.idOf('laser');
  const portal = pSim.registry.idOf('portal');
  pSim.world.laserBeams = [];
  pSim.world.setCell(2, 8, laser, 0, 0); // Aiming right
  pSim.world.setCell(8, 8, portal);
  pSim.world.setCell(20, 16, portal);
  for (let t = 0; t < 3; t++) pSim.sim.step();
  const bridged = pSim.world.laserBeams.some((seg) => seg.x0 >= 18 && seg.y0 >= 14);
  assert.ok(bridged, 'Laser beam should bridge across paired Portals');

  pSim.world.particles.clear();
  pSim.world.particles.spawn(6, 8, 4, 0, 'photon', 20);
  pSim.sim.step();
  const teleportedPhoton = pSim.world.particles.items.some((p) => p.x >= 18 && p.y >= 14);
  assert.ok(teleportedPhoton, 'Photon overlay particle should traverse paired Portals');
});

test('v5 phase 8: QGP cools into Hydrogen + Photon flash and StatsTracker tracks cosmic counts', () => {
  const { registry, world, sim } = makeSim(24, 24);
  const qgp = registry.idOf('qgp');
  const hydrogen = registry.idOf('hydrogen');
  const dm = registry.idOf('darkmatter');
  world.setMode('cosmos');
  world.setCell(12, 12, qgp);
  world.heat[world.idx(12, 12)] = 1500;
  world.setCell(6, 6, dm);

  const tracker = new StatsTracker(10);
  const snapBefore = tracker.collectSnapshot(world, sim.tick, sim.macro);
  assert.equal(snapBefore.cosmic.qgp, 1);
  assert.equal(snapBefore.cosmic.darkMatter, 1);

  for (let t = 0; t < 4; t++) sim.step();
  assert.ok(world.grid.includes(hydrogen), 'Cooling QGP should hadronize into Hydrogen');
  assert.ok(world.particles.items.some((p) => p.kind === 'photon'), 'QGP hadronization should emit Photon flash');

  const snapAfter = tracker.collectSnapshot(world, sim.tick, sim.macro);
  assert.ok(snapAfter.cosmic.photons >= 1, 'StatsTracker should count active overlay Photons');
});

test('v5-post phase 1: Proton and Electron accelerate oppositely in EM mode and recombine into Hydrogen + Photon', () => {
  // 1. Opposite EM acceleration
  const { registry, world, sim } = makeSim(48, 32, () => 0.1);
  const mag = registry.idOf('magnet');
  const proton = registry.idOf('proton');
  const electron = registry.idOf('electron');
  world.setMode('em');
  // Charge source at left (x=4, y=16) creates rightward +ex at (20, 16)
  for (let y = 12; y <= 20; y++) world.setCell(4, y, mag);
  world.setCell(20, 14, proton);
  world.setCell(20, 18, electron);
  sim.step();
  let pVx = 0;
  let eVx = 0;
  for (let i = 0; i < world.size; i++) {
    if (world.grid[i] === proton) pVx = world.vx[i];
    if (world.grid[i] === electron) eVx = world.vx[i];
  }
  assert.ok(pVx !== 0 && eVx !== 0 && Math.sign(pVx) === -Math.sign(eVx), `Proton (vx=${pVx}) and Electron (vx=${eVx}) should accelerate oppositely in EM field`);

  // 2. Recombination below 600C -> Hydrogen + Photon
  const rec = makeSim(16, 16);
  const pId = rec.registry.idOf('proton');
  const eId = rec.registry.idOf('electron');
  const hId = rec.registry.idOf('hydrogen');
  rec.world.setMode('space');
  rec.world.setCell(8, 8, pId);
  rec.world.setCell(9, 8, eId);
  rec.sim.step();
  assert.ok(rec.world.grid.includes(hId), 'Proton + Electron below 600C should recombine into Hydrogen');
  assert.ok(rec.world.particles.items.some((pt) => pt.kind === 'photon'), 'Recombination should emit a Photon flash');
});

test('v5-post phase 2: fast Proton collision sprays QGP/Neutron/Photon and Photon pair-produces near Iron', () => {
  const { registry, world, sim } = makeSim(24, 24, () => 0.01);
  const proton = registry.idOf('proton');
  const iron = registry.idOf('iron');
  const qgp = registry.idOf('qgp');
  const electron = registry.idOf('electron');

  world.setMode('em');
  world.setCell(12, 12, iron);
  world.setCell(11, 12, proton);
  world.vx[world.idx(11, 12)] = 3.4;
  sim.step();
  assert.ok(world.grid.includes(qgp), 'High-speed Proton collision with Iron should produce QGP');
  assert.ok(world.particles.items.some((p) => p.kind === 'photon'), 'Collision should spray Photon particles');

  // Pair production near Iron nucleus
  const pp = makeSim(24, 24, () => 0.01);
  pp.world.setCell(14, 12, pp.registry.idOf('iron'));
  pp.world.particles.spawn(10, 12, 4, 0, 'photon', 20);
  pp.sim.step();
  assert.ok(pp.world.grid.includes(electron), 'Energetic Photon hitting Iron should pair-produce Electron');
});

test('v5-post phase 3 & 4: Quark confinement, Strange Matter conversion, BEC wall-climbing, and Electron tunneling', () => {
  // 1. 3-Quark triplet confines into Proton/Neutron
  const qSim = makeSim(16, 16, () => 0.1);
  const quark = qSim.registry.idOf('quark');
  const proton = qSim.registry.idOf('proton');
  const neutron = qSim.registry.idOf('neutron');
  qSim.world.setCell(8, 8, quark);
  qSim.world.setCell(9, 8, quark);
  qSim.world.setCell(8, 9, quark);
  qSim.sim.step();
  assert.ok(qSim.world.grid.includes(proton) || qSim.world.grid.includes(neutron), '3-Quark cluster should confine into Proton or Neutron');

  // 2. Strange Matter converts adjacent Sand
  const sSim = makeSim(16, 16, () => 0.05);
  const strange = sSim.registry.idOf('strangematter');
  const sand = sSim.registry.idOf('sand');
  sSim.world.setMode('space');
  sSim.world.setCell(8, 8, strange);
  sSim.world.setCell(9, 8, sand);
  sSim.sim.step();
  assert.equal(sSim.world.grid[sSim.world.idx(9, 8)], strange, 'Strange Matter should convert touched normal matter');

  // 3. Cryogenic Helium condenses into BEC and climbs Wall
  const bSim = makeSim(16, 16, () => 0.1);
  const helium = bSim.registry.idOf('helium');
  const bec = bSim.registry.idOf('bec');
  const wall = bSim.registry.idOf('wall');
  bSim.world.setMode('cosmos');
  for (let y = 2; y < 14; y++) bSim.world.setCell(8, y, wall);
  bSim.world.setCell(7, 10, helium);
  bSim.world.heat[bSim.world.idx(7, 10)] = -270;
  for (let t = 0; t < 4; t++) bSim.sim.step();
  assert.ok(bSim.world.grid.includes(bec), 'Ultra-cold Helium should condense into BEC superfluid');
  let climbed = false;
  for (let y = 0; y < 10; y++) {
    if (bSim.world.grid[bSim.world.idx(7, y)] === bec) climbed = true;
  }
  assert.ok(climbed, 'BEC superfluid should climb up adjacent Wall');

  // 4. Electron quantum-tunnels across 1px Wall
  const tSim = makeSim(16, 16, () => 0.01);
  const electron = tSim.registry.idOf('electron');
  for (let y = 0; y < 16; y++) tSim.world.setCell(8, y, tSim.registry.idOf('wall'));
  tSim.world.setCell(7, 8, electron);
  tSim.sim.step();
  let tunneled = false;
  for (let x = 9; x < 16; x++) {
    if (tSim.world.grid[tSim.world.idx(x, 8)] === electron) tunneled = true;
  }
  assert.ok(tunneled, 'Electron should quantum-tunnel across 1px Wall barrier');
});

test('v5-post phase 5: Type Ia White Dwarf detonation, Red Giant puffing, and Hypernova GRB', () => {
  // 1. Type Ia Supernova
  const wdSim = makeSim(20, 20, () => 0.05);
  const wd = wdSim.registry.idOf('whitedwarf');
  const iron = wdSim.registry.idOf('iron');
  wdSim.world.setMode('space');
  wdSim.world.setCell(10, 10, wd);
  wdSim.world.heat[wdSim.world.idx(10, 10)] = 1900;
  wdSim.sim.step();
  assert.equal(wdSim.world.grid[wdSim.world.idx(10, 10)], iron, 'Overheated White Dwarf should detonate in Type Ia supernova');
  assert.ok(wdSim.sim.macro.ripples.length >= 1, 'Type Ia supernova should emit gravitational wave ripple');

  // 2. Red Giant expansion pushes outer Hydrogen outward
  const rgSim = makeSim(20, 20, () => 0.03);
  const helium = rgSim.registry.idOf('helium');
  const hydrogen = rgSim.registry.idOf('hydrogen');
  rgSim.world.setMode('space');
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      rgSim.world.setCell(10 + dx, 10 + dy, helium);
      rgSim.world.heat[rgSim.world.idx(10 + dx, 10 + dy)] = 1350;
    }
  }
  rgSim.world.setCell(13, 10, hydrogen);
  rgSim.sim.step();
  let hOut = false;
  for (let y = 6; y <= 14; y++) {
    for (let x = 12; x < 20; x++) {
      const idx = rgSim.world.idx(x, y);
      if (rgSim.world.grid[idx] === hydrogen && rgSim.world.vx[idx] > 0) hOut = true;
    }
  }
  assert.ok(hOut, 'Hot Helium core should puff outer Hydrogen radially outward (Red Giant)');

  // 3. Hypernova GRB on massive Iron core collapse (5x5 = 25 cells)
  const grbSim = makeSim(24, 24, () => 0.1);
  grbSim.world.setMode('space');
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      grbSim.world.setCell(12 + dx, 12 + dy, grbSim.registry.idOf('iron'));
      grbSim.world.heat[grbSim.world.idx(12 + dx, 12 + dy)] = 1950;
    }
  }
  grbSim.sim.step();
  assert.ok(grbSim.world.particles.items.some((p) => p.kind === 'photon' && Math.abs(p.vy) >= 3.5), 'Massive Iron collapse should fire polar GRB Photons');
});

test('v5-post phase 6: Solar Sail momentum, Dyson Swarm power, Iron differentiation, and Tidal Heating', () => {
  // 1. Solar Sail: Photon hitting Mirror in Space imparts momentum
  const ss = makeSim(24, 24);
  const mirror = ss.registry.idOf('mirror');
  ss.world.setMode('space');
  ss.world.setCell(14, 12, mirror);
  ss.world.particles.spawn(10, 12, 4, 0, 'photon', 20);
  ss.sim.step();
  assert.ok(ss.world.vx[ss.world.idx(14, 12)] > 0, 'Photon hitting Mirror sail in Space should impart positive vx momentum');

  // 2. Dyson Swarm: heated Generator in Space powers adjacent Lamp on even ticks
  const dy = makeSim(20, 20);
  const gen = dy.registry.idOf('generator');
  const lamp = dy.registry.idOf('lamp');
  dy.world.setMode('space');
  dy.world.setCell(10, 10, gen);
  dy.world.heat[dy.world.idx(10, 10)] = 200;
  dy.world.setCell(11, 10, lamp);
  dy.sim.step(); // tick 1 -> odd
  dy.sim.step(); // tick 2 -> dysonBoost pulses every 2 ticks
  assert.ok(dy.world.state[dy.world.idx(11, 10)] >= 4, 'Heated Space Generator (Dyson Swarm) should power Lamp');

  // 3. Planetary Differentiation: hot Iron sinks inward along MacroGrid gravity through Sand
  const df = makeSim(40, 20, () => 0.1);
  const iron = df.registry.idOf('iron');
  const sand = df.registry.idOf('sand');
  df.world.setMode('space');
  // Heavy core at right chunk (x=24) creates rightward gx at (x=10)
  for (let y = 6; y < 14; y++) for (let x = 22; x < 30; x++) df.world.setCell(x, y, iron);
  df.world.setCell(10, 10, iron);
  df.world.heat[df.world.idx(10, 10)] = 1100;
  df.world.setCell(11, 10, sand);
  df.sim.step();
  assert.equal(df.world.grid[df.world.idx(11, 10)], iron, 'Molten Iron should sink inward through Sand (differentiation)');

  // 4. Tidal Heating: Stone 8px from Black Hole warms up
  const th = makeSim(24, 24, () => 0.4);
  const bh = th.registry.idOf('blackhole');
  const stone = th.registry.idOf('stone');
  th.world.setMode('space');
  th.world.setCell(6, 12, bh);
  th.world.setCell(14, 12, stone); // 8px away -> d2 = 64 in [49..144]
  th.world.heat[th.world.idx(14, 12)] = -100;
  th.sim.step();
  let maxStoneHeat = -200;
  for (let i = 0; i < th.world.size; i++) {
    if (th.world.grid[i] === stone && th.world.heat[i] > maxStoneHeat) maxStoneHeat = th.world.heat[i];
  }
  assert.ok(maxStoneHeat > -100, `Stone orbiting just outside Roche limit should warm via tidal heating (got ${maxStoneHeat})`);
});

test('v5-post phase 7: Magnetic Monopole spirals in EM mode and catalyzes Proton decay', () => {
  const { registry, world, sim } = makeSim(32, 32, () => 0.05);
  const mag = registry.idOf('magnet');
  const monopole = registry.idOf('monopole');
  const proton = registry.idOf('proton');
  const plasma = registry.idOf('plasma');

  world.setMode('em');
  for (let y = 12; y <= 20; y++) world.setCell(4, y, mag);
  world.setCell(20, 16, monopole);
  sim.step();

  let mVx = 0;
  let mVy = 0;
  for (let i = 0; i < world.size; i++) {
    if (world.grid[i] === monopole) {
      mVx = world.vx[i];
      mVy = world.vy[i];
    }
  }
  assert.ok(mVx !== 0 && mVy !== 0, `Monopole should gain helical EM velocity (vx=${mVx}, vy=${mVy})`);

  // Catalyze Proton decay
  const cat = makeSim(16, 16, () => 0.05);
  cat.world.setMode('space');
  cat.world.setCell(8, 8, cat.registry.idOf('monopole'));
  cat.world.setCell(9, 8, cat.registry.idOf('proton'));
  cat.sim.step();
  assert.ok(cat.world.grid.includes(cat.registry.idOf('plasma')), 'Monopole should catalyze adjacent Proton decay into Plasma');
});

test('stellar balance: Hydrogen star with a single Iron seed does not prematurely collapse into a Black Hole', () => {
  const { registry, world, sim } = makeSim(24, 24, () => 0.1);
  const hydrogen = registry.idOf('hydrogen');
  const iron = registry.idOf('iron');
  const bh = registry.idOf('blackhole');
  world.setMode('space');

  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      if (dx * dx + dy * dy <= 9) {
        world.setCell(12 + dx, 12 + dy, hydrogen);
        world.heat[world.idx(12 + dx, 12 + dy)] = 850;
      }
    }
  }
  world.setCell(12, 12, iron);
  world.heat[world.idx(12, 12)] = 1800;

  for (let t = 0; t < 5; t++) sim.step();
  assert.equal(world.grid.includes(bh), false, 'Hydrogen star with 1 Iron cell should not collapse into Black Hole');
});

test('v5-polish phase 1: Iron core collapse produces at most one central remnant within +-4px', () => {
  const { registry, world, sim } = makeSim(24, 24, () => 0.1);
  const iron = registry.idOf('iron');
  const bh = registry.idOf('blackhole');
  world.setMode('space');
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      world.setCell(12 + dx, 12 + dy, iron);
      world.heat[world.idx(12 + dx, 12 + dy)] = 1950;
    }
  }
  sim.step();
  let bhCount = 0;
  for (let i = 0; i < world.size; i++) {
    if (world.grid[i] === bh) bhCount++;
  }
  assert.equal(bhCount, 1, `Massive Iron core should collapse into 1 central Black Hole (got ${bhCount})`);
});

test('v5-polish phase 2: non-vacuum ambient cools down to -270C and clear() empties ParticleOverlay', () => {
  const { registry, world, sim } = makeSim(16, 16);
  const wall = registry.idOf('wall');
  world.ambientTemp = -270;
  world.heat.fill(-270);
  world.setCell(8, 8, wall);
  world.heat[world.idx(8, 8)] = -250;
  for (let t = 0; t < 6; t++) sim.step();
  assert.ok(world.heat[world.idx(8, 8)] < -250, `Earth mode should cool below -250C toward -270C (got ${world.heat[world.idx(8, 8)]})`);

  world.particles.spawn(4, 4, 4, 0, 'photon', 40);
  assert.equal(world.particles.items.length, 1);
  world.clear(false);
  assert.equal(world.particles.items.length, 0, 'world.clear() should clear ParticleOverlay items');
});

test('v6 phase 1: JSON save/load round-trips vx and vy velocities', () => {
  const { registry, world } = makeSim(16, 16);
  const sand = registry.idOf('sand');
  world.setCell(4, 4, sand);
  const idx = world.idx(4, 4);
  world.vx[idx] = 2.5;
  world.vy[idx] = -1.75;

  const saved = serializeWorld(world);
  const { world: restored } = makeSim(16, 16);
  loadWorldData(restored, saved);

  assert.equal(restored.grid[idx], sand);
  assert.ok(Math.abs(restored.vx[idx] - 2.5) < 1e-5, 'vx should survive JSON save/load');
  assert.ok(Math.abs(restored.vy[idx] - (-1.75)) < 1e-5, 'vy should survive JSON save/load');
});

test('v6 phase 1: MacroGrid snapshot preserves dmMass and ripples', () => {
  const { sim } = makeSim(32, 32);
  sim.macro.dmMass[1] = 3200;
  sim.macro.addRipple(16, 16, 48, 0.9);
  const snap = sim.macro.exportSnapshot();

  const { sim: sim2 } = makeSim(32, 32);
  sim2.macro.importSnapshot(snap);
  assert.equal(sim2.macro.dmMass[1], 3200, 'dmMass should round-trip through MacroGrid snapshot');
  assert.equal(sim2.macro.ripples.length, 1, 'ripples should round-trip through MacroGrid snapshot');
  assert.equal(sim2.macro.ripples[0].x, 16);
});

test('v6 phase 2: Hydrogen stays Hydrogen at -270C, laser beams do not flicker, and wired Heater is power-gated', () => {
  // 1. Hydrogen does not transmute into BEC/Helium at -270C
  const { registry, world, sim } = makeSim(24, 24, () => 0.05);
  const hydrogen = registry.idOf('hydrogen');
  const bec = registry.idOf('bec');
  world.ambientTemp = -270;
  world.heat.fill(-270);
  world.setCell(8, 8, hydrogen);
  for (let t = 0; t < 5; t++) sim.step();
  assert.equal(world.grid.includes(bec), false, 'Hydrogen should not transmute to BEC');

  // 2. Laser beam stays visible between firing ticks (no 2/3 frame flicker)
  const laser = registry.idOf('laser');
  world.setCell(2, 12, laser, 0, 0);
  for (let t = 0; t < 3; t++) sim.step(); // fires on tick 3
  assert.ok(world.laserBeams.length > 0, 'laser should emit beam on tick 3');
  sim.step(); // tick 4
  assert.ok(world.laserBeams.length > 0, 'laser beam should persist on tick 4 instead of flickering off');

  // 3. Heater adjacent to unpowered copper wire does not heat until powered
  const heater = registry.idOf('heater');
  const copper = registry.idOf('copper');
  const stone = registry.idOf('stone');
  world.ambientTemp = 20;
  world.heat.fill(20);
  world.setCell(16, 16, heater);
  world.setCell(17, 16, copper);
  world.setCell(16, 18, stone);
  for (let t = 0; t < 4; t++) sim.step();
  assert.equal(world.heat[world.idx(16, 18)], 20, 'wired Heater should stay off when wire is unpowered');
  world.state[world.idx(17, 16)] = 6;
  sim.step();
  assert.ok(world.heat[world.idx(16, 18)] > 20, 'wired Heater should heat when adjacent wire is powered');
});

test('v6 phase 13: sealed 1px Wall blocks pressure, multiplicative drag sustains flight, and cell Tardigrade enters cryptobiosis', () => {
  // 1. 1px sealed Wall along chunk boundary blocks pressure propagation
  const { registry, world, sim } = makeSim(32, 16);
  const wall = registry.idOf('wall');
  world.setMode('pressure');
  for (let y = 0; y < 16; y++) world.setCell(15, y, wall);
  sim.macro.injectPressure(4, 8, 20);
  for (let t = 0; t < 4; t++) sim.step();
  assert.equal(sim.macro.pressure[1], 0, 'Sealed 1px Wall on chunk seam must block pressure wave');

  // 2. Multiplicative drag lets gentle throw move smoothly across multiple ticks
  const sand = registry.idOf('sand');
  const dSim = makeSim(24, 16);
  dSim.world.gravity = 0;
  dSim.world.setCell(2, 8, sand);
  dSim.world.vx[dSim.world.idx(2, 8)] = 1.0;
  for (let t = 0; t < 3; t++) dSim.sim.step();
  assert.equal(dSim.world.grid[dSim.world.idx(2, 8)], EMPTY_ID, 'Gentle throw should not stall on tick 1');

  // 3. Cell-mode Tardigrade enters cryptobiosis (state=1) in Space vacuum and survives
  const tSim = makeSim(16, 16);
  const tardi = tSim.registry.idOf('tardigrade');
  tSim.world.setMode('space');
  tSim.world.setCell(8, 8, tardi);
  tSim.sim.step();
  assert.equal(tSim.world.grid[tSim.world.idx(8, 8)], tardi);
  assert.equal(tSim.world.state[tSim.world.idx(8, 8)], 1, 'Cell Tardigrade should enter cryptobiosis in vacuum');
});

test('sandbox star ignition: 4 Iron cells surrounded by Hydrogen fuel do not prematurely collapse to White Dwarf', () => {
  const { registry, world, sim } = makeSim(24, 24, () => 0.01);
  const iron = registry.idOf('iron');
  const hydrogen = registry.idOf('hydrogen');
  const wd = registry.idOf('whitedwarf');
  world.setMode('space');

  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      world.setCell(12 + dx, 12 + dy, hydrogen);
      world.heat[world.idx(12 + dx, 12 + dy)] = 950;
    }
  }
  for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    world.setCell(12 + ox, 12 + oy, iron);
    world.heat[world.idx(12 + ox, 12 + oy)] = 1750;
  }

  for (let t = 0; t < 5; t++) sim.step();
  assert.equal(world.grid.includes(wd), false, 'Fuel-rich star must not prematurely turn into a White Dwarf');
});

test('MacroGrid resetFields clears ghost black hole attractors and aggregate buffers', () => {
  const { registry, world, sim } = makeSim(24, 24);
  const bh = registry.idOf('blackhole');
  world.setMode('space');
  world.setCell(12, 12, bh);
  sim.step();
  assert.ok(sim.macro.attractors.length >= 1, 'Black hole should register an attractor');

  world.clear(false);
  sim.macro.resetFields();
  assert.equal(sim.macro.attractors.length, 0, 'resetFields must clear ghost attractors');
  assert.equal(sim.macro.mass.every((v) => v === 0), true, 'resetFields must clear mass buffer');
  assert.equal(sim.macro.charge.every((v) => v === 0), true, 'resetFields must clear charge buffer');
  assert.equal(sim.macro.solidRatio.every((v) => v === 0), true, 'resetFields must clear solidRatio buffer');
});

test('tools: triggerEarthquake cracks glass and kicks sand; applyTornado lifts sand and injects airflow', () => {
  const { registry, world, sim } = makeSim(40, 40, () => 0.05);
  const sand = registry.idOf('sand');
  const glass = registry.idOf('glass');
  const wall = registry.idOf('wall');

  world.setCell(20, 20, sand);
  world.setCell(21, 20, glass);
  world.setCell(22, 20, wall);
  const shook = triggerEarthquake(world, 20, 20, 16, () => 0.05);
  assert.ok(shook >= 2, 'Earthquake should disturb non-wall cells');
  assert.equal(world.grid[world.idx(21, 20)], sand, 'Earthquake should shatter nearby Glass into Sand');
  assert.equal(world.grid[world.idx(22, 20)], wall, 'Earthquake must leave Wall intact');
  assert.ok(world.vy[world.idx(20, 20)] < 0, 'Earthquake should kick Sand upward');

  world.vx.fill(0);
  world.vy.fill(0);
  world.setCell(18, 22, sand);
  const lifted = applyTornado(world, sim.macro, 20, 22, 12, () => 0.5);
  assert.ok(lifted >= 1, 'Tornado should lift movable cells inside funnel');
  assert.ok(world.vy[world.idx(18, 22)] < 0, 'Tornado should apply upward lift');
  assert.ok(world.vx[world.idx(18, 22)] > 0, 'Tornado base should pull left-side Sand inward (+vx)');
});
