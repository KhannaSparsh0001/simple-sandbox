import { mulberry32 } from './helpers.js';

export function generateProceduralTerrain(world, seed = Date.now()) {
  const reg = world.registry;
  const id = (k) => reg.idOf(k);
  const rng = mulberry32(seed);
  world.clear(true);

  const stone = id('stone');
  const dirt = id('dirt');
  const sand = id('sand');
  const water = id('water');
  const lava = id('lava');
  const iron = id('iron');
  const copper = id('copper');
  const plant = id('plant');
  const wood = id('wood');
  const leaf = id('leaf');
  const algae = id('algae');
  const fish = id('fish');
  const firefly = id('firefly');

  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const waterLevel = 148;

  for (let x = 0; x < world.width; x++) {
    const surfaceY = Math.round(
      138 +
      Math.sin(x * 0.032 + p1) * 18 +
      Math.sin(x * 0.085 + p2) * 8
    );

    for (let y = surfaceY; y < world.height; y++) {
      const cave = Math.sin(x * 0.09 + p2) * Math.cos(y * 0.14 + p1);
      if (y > surfaceY + 18 && y < world.height - 6 && cave > 0.58) {
        if (y > world.height - 14) world.setCell(x, y, lava);
        continue;
      }
      if (y < surfaceY + 12) {
        world.setCell(x, y, surfaceY > waterLevel - 2 ? sand : dirt);
      } else {
        const oreRoll = rng();
        if (oreRoll < 0.035) world.setCell(x, y, iron);
        else if (oreRoll < 0.065) world.setCell(x, y, copper);
        else world.setCell(x, y, stone);
      }
    }

    if (surfaceY > waterLevel) {
      for (let y = waterLevel; y < surfaceY; y++) {
        if (y === waterLevel + 6 && rng() < 0.08) world.setCell(x, y, fish, 180);
        else if (y === surfaceY - 1 && rng() < 0.18) world.setCell(x, y, algae);
        else world.setCell(x, y, water);
      }
    } else if (x > 8 && x < world.width - 8) {
      const r = rng();
      if (r < 0.035) {
        const h = 8 + Math.floor(rng() * 7);
        for (let ty = surfaceY - h; ty < surfaceY; ty++) world.setCell(x, ty, wood);
        for (let dy = -3; dy <= 1; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (dx * dx + dy * dy <= 10 && world.inside(x + dx, surfaceY - h + dy)) {
              world.setCell(x + dx, surfaceY - h + dy, leaf);
            }
          }
        }
      } else if (r < 0.22) {
        world.setCell(x, surfaceY - 1, plant);
      } else if (r < 0.24) {
        world.setCell(x, surfaceY - 14, firefly, 180);
      }
    }
  }
  return true;
}
