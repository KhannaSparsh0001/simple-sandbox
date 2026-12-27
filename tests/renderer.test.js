import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultRegistry } from '../src/materials/definitions.js';
import { EMPTY_ID } from '../src/materials/registry.js';
import { World } from '../src/core/World.js';
import { MacroGrid } from '../src/core/MacroGrid.js';
import { Renderer } from '../src/rendering/Renderer.js';
import { BODY_KINDS, BodyStore } from '../src/engines/cosmos/BodyStore.js';
import { CosmosRenderer } from '../src/engines/cosmos/CosmosRenderer.js';

function createMockCanvas(width, height) {
  let lastImageData = null;
  const ctx = {
    createImageData(w, h) {
      return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    },
    putImageData(img) {
      lastImageData = img;
    },
  };
  return {
    width,
    height,
    getContext() {
      return ctx;
    },
    getLastImageData() {
      return lastImageData;
    },
  };
}

function pixelAt(img, w, x, y) {
  const o = (y * w + x) * 4;
  return [img.data[o], img.data[o + 1], img.data[o + 2], img.data[o + 3]];
}

test('renderer: renders material, temperature, density, and electric views cleanly', () => {
  const registry = createDefaultRegistry();
  const world = new World(registry, 16, 16);
  const canvas = createMockCanvas(16, 16);
  const renderer = new Renderer(canvas, world);

  const lamp = registry.idOf('lamp');
  const copper = registry.idOf('copper');
  world.setCell(4, 4, lamp, 0, 0);
  world.setCell(8, 8, copper, 0, 6);
  world.heat[world.idx(8, 8)] = 350;

  // Material mode: unlit lamp is dim, energized copper is electric yellow
  renderer.overlayMode = 'material';
  renderer.render(1);
  const unlitLamp = pixelAt(canvas.getLastImageData(), 16, 4, 4);
  const poweredCopper = pixelAt(canvas.getLastImageData(), 16, 8, 8);
  assert.deepEqual(unlitLamp, [72, 66, 45, 255]);
  assert.deepEqual(poweredCopper, [248, 232, 108, 255]);

  // Lit lamp renders bright warm yellow
  world.state[world.idx(4, 4)] = 6;
  renderer.render(2);
  const litLamp = pixelAt(canvas.getLastImageData(), 16, 4, 4);
  assert.deepEqual(litLamp, [255, 245, 165, 255]);

  // Temperature mode: hot copper has high red channel
  renderer.overlayMode = 'temperature';
  renderer.render(2);
  const hotPx = pixelAt(canvas.getLastImageData(), 16, 8, 8);
  assert.ok(hotPx[0] > 200);

  // Density & Electric modes run without error and color cells distinctly
  renderer.overlayMode = 'density';
  renderer.render(2);
  const densPx = pixelAt(canvas.getLastImageData(), 16, 8, 8);
  assert.ok(densPx[0] > 200);

  renderer.overlayMode = 'electric';
  renderer.render(2);
  const elecPx = pixelAt(canvas.getLastImageData(), 16, 8, 8);
  assert.deepEqual(elecPx, [250, 235, 95, 255]);
});

test('custom materials: updateCustom and removeCustom + purgeMaterial work cleanly', () => {
  const registry = createDefaultRegistry();
  const world = new World(registry, 10, 10);

  const cm = registry.registerCustom({ name: 'Gel', color: '#112233', class: 'liquid', density: 90 });
  world.setCell(3, 3, cm.id);

  const updated = registry.updateCustom(cm.id, { name: 'SuperGel', color: '#ff00aa', density: 140 });
  assert.equal(updated.name, 'SuperGel');
  assert.equal(updated.density, 140);
  assert.equal(registry.colorRGB[cm.id * 3], 255);

  const purged = world.purgeMaterial(cm.id);
  assert.equal(purged, 1);
  assert.equal(world.grid[world.idx(3, 3)], EMPTY_ID);

  assert.equal(registry.removeCustom(cm.id), true);
  assert.equal(registry.get(cm.id), undefined);
});

test('renderer: nightMode dims non-emissive cells while keeping lit lamps bright', () => {
  const registry = createDefaultRegistry();
  const world = new World(registry, 16, 16);
  const canvas = createMockCanvas(16, 16);
  const renderer = new Renderer(canvas, world);

  const wall = registry.idOf('wall');
  const lamp = registry.idOf('lamp');
  world.setCell(2, 2, wall);
  world.setCell(6, 6, lamp, 0, 6);

  renderer.nightMode = false;
  renderer.render(1);
  const dayWall = pixelAt(canvas.getLastImageData(), 16, 2, 2);

  renderer.nightMode = true;
  renderer.render(1);
  const nightWall = pixelAt(canvas.getLastImageData(), 16, 2, 2);
  const nightLamp = pixelAt(canvas.getLastImageData(), 16, 6, 6);

  assert.ok(nightWall[0] < dayWall[0]);
  assert.deepEqual(nightLamp, [255, 245, 165, 255]);
});

test('renderer: pressure and fields views render macro-grid data cleanly', () => {
  const registry = createDefaultRegistry();
  const world = new World(registry, 32, 32);
  const macro = new MacroGrid(world.chunksX, world.chunksY, world.chunkSize);
  const canvas = createMockCanvas(32, 32);
  const renderer = new Renderer(canvas, world);

  macro.pressure[0] = 8;
  macro.mass[0] = 15000;
  macro.charge[0] = 10;

  renderer.overlayMode = 'pressure';
  renderer.render(1, macro);
  const pPx = pixelAt(canvas.getLastImageData(), 32, 2, 2);
  assert.ok(pPx[0] > 150);

  renderer.overlayMode = 'fields';
  renderer.render(1, macro);
  const fPx = pixelAt(canvas.getLastImageData(), 32, 2, 2);
  assert.ok(fPx[0] > 120 && fPx[2] > 80);
});

test('renderer: blackbody radiation shifts hot solids from red to white-hot', () => {
  const registry = createDefaultRegistry();
  const world = new World(registry, 16, 16);
  const canvas = createMockCanvas(16, 16);
  const renderer = new Renderer(canvas, world);
  const iron = registry.idOf('iron');

  world.setCell(2, 2, iron);
  world.setCell(4, 2, iron);
  world.setCell(6, 2, iron);
  world.heat[world.idx(2, 2)] = 20;
  world.heat[world.idx(4, 2)] = 900;
  world.heat[world.idx(6, 2)] = 1700;

  renderer.overlayMode = 'material';
  renderer.render(1);
  const coolPx = pixelAt(canvas.getLastImageData(), 16, 2, 2);
  const redHotPx = pixelAt(canvas.getLastImageData(), 16, 4, 2);
  const whiteHotPx = pixelAt(canvas.getLastImageData(), 16, 6, 2);

  assert.ok(redHotPx[0] > coolPx[0] + 60, '900C iron should glow red/orange');
  assert.ok(whiteHotPx[2] > redHotPx[2] + 80, '1700C iron should glow white-hot');
});

test('renderer: v4 Glow Flora stays bright at night, bleached Coral turns pale, and custom CritterAgent renders', () => {
  const registry = createDefaultRegistry();
  const world = new World(registry, 20, 20);
  const canvas = createMockCanvas(20, 20);
  const renderer = new Renderer(canvas, world);

  const glowFlora = registry.idOf('glow_flora');
  const coral = registry.idOf('coral');
  const customCritter = registry.registerCustom({
    name: 'Neon Bug',
    color: '#ff2288',
    class: 'critter',
    habitat: 'air',
    diet: 'herbivore',
  });

  world.setCell(4, 4, glowFlora);
  world.setCell(8, 8, coral, 0, 1); // Bleached Coral (state = 1)
  world.critters.spawn(customCritter.key, 12, 12, { genome: 0 });

  renderer.nightMode = false;
  renderer.render(1);
  const dayGlow = pixelAt(canvas.getLastImageData(), 20, 4, 4);
  const bleachedCoral = pixelAt(canvas.getLastImageData(), 20, 8, 8);
  const critterPx = pixelAt(canvas.getLastImageData(), 20, 12, 12);

  assert.deepEqual(bleachedCoral, [228, 226, 220, 255], 'Bleached Coral should render pale white');
  assert.deepEqual(critterPx, [255, 34, 136, 255], 'Custom CritterAgent should render in its custom color');

  renderer.nightMode = true;
  renderer.render(1);
  const nightGlow = pixelAt(canvas.getLastImageData(), 20, 4, 4);
  assert.deepEqual(nightGlow, dayGlow, 'Glow Flora should remain bright in Night mode');
});

test('renderer: v5 Dark Matter is invisible in Material view and glows violet with ripples in Fields view', () => {
  const registry = createDefaultRegistry();
  const world = new World(registry, 32, 32);
  const macro = new MacroGrid(world.chunksX, world.chunksY, world.chunkSize);
  const canvas = createMockCanvas(32, 32);
  const renderer = new Renderer(canvas, world);

  const dm = registry.idOf('darkmatter');
  world.setCell(4, 4, dm);
  macro.aggregateFromWorld(world);
  macro.addRipple(16, 16, 40, 1);
  macro.stepRipples(); // r = 3.5

  renderer.overlayMode = 'material';
  renderer.render(1, macro);
  const emptyPx = pixelAt(canvas.getLastImageData(), 32, 0, 0);
  const dmMatPx = pixelAt(canvas.getLastImageData(), 32, 4, 4);
  assert.deepEqual(dmMatPx, emptyPx, 'Dark Matter should be invisible in Material view');

  renderer.overlayMode = 'fields';
  renderer.render(1, macro);
  const dmFieldsPx = pixelAt(canvas.getLastImageData(), 32, 4, 4);
  assert.deepEqual(dmFieldsPx, [168, 85, 247, 255], 'Dark Matter should glow violet in Fields view');

  const ripplePx = pixelAt(canvas.getLastImageData(), 32, 20, 16); // dist = 4 vs r = 3.5 (within 1.1)
  assert.ok(ripplePx[2] > 50, 'Gravitational wave ripple should brighten Fields view ring');
});

test('renderer: v5 ParticleOverlay renders Photon in Material view and Neutrino only in Fields view', () => {
  const registry = createDefaultRegistry();
  const world = new World(registry, 24, 24);
  const macro = new MacroGrid(world.chunksX, world.chunksY, world.chunkSize);
  const canvas = createMockCanvas(24, 24);
  const renderer = new Renderer(canvas, world);

  world.particles.spawn(6, 6, 4, 0, 'photon', 20);
  world.particles.spawn(12, 12, 4, 0, 'neutrino', 20);

  renderer.overlayMode = 'material';
  renderer.render(1, macro);
  const phMat = pixelAt(canvas.getLastImageData(), 24, 6, 6);
  const nuMat = pixelAt(canvas.getLastImageData(), 24, 12, 12);
  const emptyPx = pixelAt(canvas.getLastImageData(), 24, 0, 0);
  assert.deepEqual(phMat, [255, 245, 175, 255], 'Photon should render bright in Material view');
  assert.deepEqual(nuMat, emptyPx, 'Neutrino should be hidden in Material view');

  renderer.overlayMode = 'fields';
  renderer.render(1, macro);
  const nuFields = pixelAt(canvas.getLastImageData(), 24, 12, 12);
  assert.deepEqual(nuFields, [90, 240, 210, 255], 'Neutrino should render cyan-mint in Fields view');
});

test('renderer: v6 CosmosRenderer draws bodies, starfield, trails, and picks bodies accurately', () => {
  const store = new BodyStore(32);
  const star = store.addBody({ x: 0, y: 0, mass: 300, radius: 3, temp: 5800, lum: 1, kind: BODY_KINDS.STAR });
  const dm = store.addBody({ x: 20, y: 0, mass: 50, radius: 2, kind: BODY_KINDS.DARK_MATTER });
  store.recordTrail(star);

  const draws = [];
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    fillRect(x, y, w, h) { draws.push(['rect', x, y, w, h]); },
    beginPath() {},
    arc() {},
    moveTo() {},
    lineTo() {},
    fill() { draws.push(['fill', this.fillStyle]); },
    stroke() { draws.push(['stroke', this.strokeStyle]); },
    save() {},
    restore() {},
    setLineDash() {},
    createRadialGradient() {
      return { addColorStop() {} };
    },
  };

  const cRenderer = new CosmosRenderer();
  cRenderer.selectedBody = star;
  cRenderer.render(mockCtx, store, 330, 200, { showDarkMatter: false, showHabitableZones: true });
  assert.ok(draws.length > 100, 'CosmosRenderer should render background, starfield, star, and inspector');

  assert.equal(cRenderer.pickBodyAt(store, 0.5, 0.5, 6), star, 'pickBodyAt should find Star near origin');
  assert.equal(cRenderer.pickBodyAt(store, 20, 0, 6), dm, 'pickBodyAt should find Dark Matter body');
});
