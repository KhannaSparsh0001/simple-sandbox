import test from 'node:test';
import assert from 'node:assert/strict';
import { MusicEngine, resolveMusicScene } from '../src/audio/musicEngine.js';

test('audio: resolveMusicScene maps engines and sandbox modes to soundscapes', () => {
  assert.equal(resolveMusicScene('sandbox', 'earth'), 'earth');
  assert.equal(resolveMusicScene('sandbox', 'space'), 'cosmos');
  assert.equal(resolveMusicScene('sandbox', 'em'), 'quantum');
  assert.equal(resolveMusicScene('cosmos', 'earth'), 'cosmos');
  assert.equal(resolveMusicScene('quantum', 'earth'), 'quantum');
});

test('audio: MusicEngine toggles, switches scenes, pauses, and disposes safely without AudioContext', () => {
  const m = new MusicEngine();
  assert.equal(m.enabled, false);
  assert.equal(m.toggle(), true);
  m.setScene('cosmos', 'earth', false);
  assert.equal(m.scene, 'cosmos');
  m.setPaused(true);
  assert.equal(m.paused, true);
  m.setScene('quantum', 'earth', false);
  assert.equal(m.scene, 'quantum');
  assert.equal(m.toggle(), false);
  m.dispose();
  assert.equal(m.enabled, false);
});
