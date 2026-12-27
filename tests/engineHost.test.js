import test from 'node:test';
import assert from 'node:assert/strict';
import { EngineHost, assertEngineContract } from '../src/engines/EngineHost.js';
import { SandboxEngine } from '../src/engines/sandbox/SandboxEngine.js';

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
