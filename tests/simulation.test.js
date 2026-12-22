import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultRegistry } from '../src/materials/definitions.js';
import { AMBIENT_TEMP, EMPTY_ID } from '../src/materials/registry.js';
import { World } from '../src/core/World.js';
import { Simulation } from '../src/core/Simulation.js';
import { loadWorldData, serializeWorld } from '../src/persistence/worldStorage.js';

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
