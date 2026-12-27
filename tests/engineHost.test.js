import test from 'node:test';
import assert from 'node:assert/strict';
import { EngineHost, assertEngineContract } from '../src/engines/EngineHost.js';
import { SandboxEngine } from '../src/engines/sandbox/SandboxEngine.js';
import { CosmosEngine, buildBridgeTarget } from '../src/engines/cosmos/CosmosEngine.js';
import { QuantumEngine } from '../src/engines/quantum/QuantumEngine.js';
import { loadWorldData, parseEnvelope, serializeEnvelope, serializeWorld } from '../src/persistence/worldStorage.js';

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

test('v7 phase 7: Cosmos eraser deletes bodies and Quantum places/removes collider elements', () => {
  const cosmos = new CosmosEngine();
  cosmos.loadPreset('solar_system');
  const beforeBodies = cosmos.getStats().bodyCount;
  // Sun is at world (0,0) -> screen (165, 100)
  const erased = cosmos.handlePointer('down', { x: 165, y: 100 }, { cosmosItem: 'eraser', width: 330, height: 200 });
  assert.equal(erased, true);
  assert.equal(cosmos.getStats().bodyCount, beforeBodies - 1, 'Cosmos eraser should remove nearest body');

  const quantum = new QuantumEngine();
  quantum.clear();
  assert.equal(quantum.handlePointer('down', { x: 165, y: 100 }, { quantumItem: 'dipole_magnet' }), true);
  assert.equal(quantum.field.elements.length, 1);
  assert.ok(quantum.field.sampleAt(165, 100).bz > 0.5, 'dipole_magnet should inject Bz field');
  assert.equal(quantum.handlePointer('down', { x: 165, y: 100 }, { quantumItem: 'eraser' }), true);
  assert.equal(quantum.field.elements.length, 0, 'Quantum eraser should remove static collider element');
});

test('v7 phase 8: v4 save envelope round-trips sandbox/cosmos/quantum and parses v3 legacy saves', () => {
  const sandbox = new SandboxEngine({ width: 16, height: 16 });
  const sandId = sandbox.registry.idOf('sand');
  sandbox.world.setCell(3, 3, sandId);
  const sEnv = parseEnvelope(serializeEnvelope(sandbox));
  assert.equal(sEnv.engine, 'sandbox');
  const sandbox2 = new SandboxEngine({ width: 16, height: 16 });
  loadWorldData(sandbox2.world, sEnv.state);
  assert.equal(sandbox2.world.grid[sandbox2.world.idx(3, 3)], sandId);

  // Legacy v3 JSON save normalizes cleanly to engine: 'sandbox'
  const legacyV3 = serializeWorld(sandbox.world);
  const parsedV3 = parseEnvelope(legacyV3);
  assert.equal(parsedV3.engine, 'sandbox');

  // Cosmos v4 envelope
  const cosmos = new CosmosEngine();
  cosmos.loadPreset('solar_system');
  const cEnv = parseEnvelope(serializeEnvelope(cosmos));
  assert.equal(cEnv.engine, 'cosmos');
  const cosmos2 = new CosmosEngine();
  cosmos2.clear();
  cosmos2.deserialize(cEnv.state);
  assert.equal(cosmos2.getStats().bodyCount, cosmos.getStats().bodyCount);

  // Quantum v4 envelope
  const quantum = new QuantumEngine();
  quantum.loadPreset('cyclotron');
  const qEnv = parseEnvelope(serializeEnvelope(quantum));
  assert.equal(qEnv.engine, 'quantum');
  const quantum2 = new QuantumEngine();
  quantum2.clear();
  quantum2.deserialize(qEnv.state);
  assert.equal(quantum2.getStats().particleCount, quantum.getStats().particleCount);
});

test('v7 phase 9: cross-scale buildBridgeTarget maps Planet->Sandbox and Star->Quantum', () => {
  const cosmos = new CosmosEngine();
  cosmos.loadPreset('solar_system');

  // Index 2 is temperate Planet (290K -> ~17C)
  cosmos.renderer.selectedBody = 2;
  const planetBridge = buildBridgeTarget(cosmos.getSelectedBodyInfo());
  assert.equal(planetBridge.engine, 'sandbox');
  assert.equal(planetBridge.ambientTemp, 17);
  assert.equal(planetBridge.presetHint, 'temperate');

  // Index 0 is Star (5800K -> >= 1.2 MeV in Quantum)
  cosmos.renderer.selectedBody = 0;
  const starBridge = buildBridgeTarget(cosmos.getSelectedBodyInfo());
  assert.equal(starBridge.engine, 'quantum');
  assert.ok(starBridge.energyMeV >= 1.2);
});
