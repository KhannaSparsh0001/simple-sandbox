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
