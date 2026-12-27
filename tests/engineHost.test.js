import test from 'node:test';
import assert from 'node:assert/strict';
import { EngineHost, assertEngineContract } from '../src/engines/EngineHost.js';
import { SandboxEngine } from '../src/engines/sandbox/SandboxEngine.js';
import { CosmosEngine } from '../src/engines/cosmos/CosmosEngine.js';
import { QuantumEngine } from '../src/engines/quantum/QuantumEngine.js';

test('v6 phase 3: SandboxEngine satisfies EngineHost contract, steps, clears, and round-trips serialize', () => {
  const host = new EngineHost();
  const sandbox = new SandboxEngine({ width: 32, height: 32, rng: () => 0.5 });

  assert.equal(assertEngineContract(sandbox), true);
  host.registerEngine(sandbox);
  assert.equal(host.active, sandbox);
  assert.deepEqual(host.listEngines(), [{ id: 'sandbox', label: 'Sandbox (Grid CA)' }]);

  const sandId = sandbox.registry.idOf('sand');
  assert.equal(sandbox.handlePointer('down', { x: 8, y: 4 }, { materialId: sandId, brush: 1 }), true);
  const beforeY = sandbox.world.grid[sandbox.world.idx(8, 4)];
  assert.equal(beforeY, sandId);

  const tickAfter = sandbox.step();
  assert.equal(tickAfter, 1);
  assert.equal(sandbox.world.grid[sandbox.world.idx(8, 5)], sandId, 'Sand should fall 1 cell after step()');

  const stats = sandbox.getStats();
  assert.ok(stats.totalFilled >= 1);
  assert.ok(sandbox.getPresets().length >= 40);

  const saved = sandbox.serialize();
  sandbox.clear(false);
  assert.equal(sandbox.world.countActiveCells(), 0, 'clear() should empty the world');

  sandbox.deserialize(saved);
  assert.equal(sandbox.world.grid[sandbox.world.idx(8, 5)], sandId, 'deserialize() should restore cell positions');
});

test('v6 phase 9: CosmosEngine satisfies EngineHost contract, loads all 6 presets, and round-trips serialize', () => {
  const host = new EngineHost();
  const cosmos = new CosmosEngine();
  assert.equal(assertEngineContract(cosmos), true);
  host.registerEngine(cosmos);

  const presets = cosmos.getPresets();
  assert.equal(presets.length, 6);
  for (const p of presets) {
    assert.equal(cosmos.loadPreset(p.id), true, `Preset ${p.id} should load`);
    cosmos.step(2);
    assert.ok(cosmos.getStats().bodyCount > 0, `Preset ${p.id} should have active bodies`);
  }

  cosmos.loadPreset('solar_system');
  const beforeCount = cosmos.getStats().bodyCount;
  const saved = cosmos.serialize();
  cosmos.clear();
  assert.equal(cosmos.getStats().bodyCount, 0);
  cosmos.deserialize(saved);
  assert.equal(cosmos.getStats().bodyCount, beforeCount);
});

test('v6 phase 12: QuantumEngine satisfies EngineHost contract, loads all 5 presets, and round-trips serialize', () => {
  const host = new EngineHost();
  const quantum = new QuantumEngine();
  assert.equal(assertEngineContract(quantum), true);
  host.registerEngine(quantum);

  const presets = quantum.getPresets();
  assert.equal(presets.length, 5);
  for (const p of presets) {
    assert.equal(quantum.loadPreset(p.id), true, `Quantum preset ${p.id} should load`);
    quantum.step(2);
    assert.ok(quantum.getStats().particleCount > 0, `Quantum preset ${p.id} should have active particles`);
  }

  quantum.loadPreset('cyclotron');
  const beforeCount = quantum.getStats().particleCount;
  const saved = quantum.serialize();
  quantum.clear();
  assert.equal(quantum.getStats().particleCount, 0);
  quantum.deserialize(saved);
  assert.equal(quantum.getStats().particleCount, beforeCount);
});
