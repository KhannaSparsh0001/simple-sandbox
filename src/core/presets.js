/**
 * Curated preset scenes showcasing thermal, fluid, organic, electrical, and mechanical systems.
 */

export const PRESETS = [
  { id: 'volcano', label: 'Volcano & Ocean' },
  { id: 'density', label: 'Density Tower' },
  { id: 'factory', label: 'Factory & Logic Door' },
  { id: 'acidlab', label: 'Acid & Spark Lab' },
  { id: 'terrarium', label: 'Living Terrarium' },
  { id: 'portals', label: 'Portal & Magnet Chaos' },
];

function fillBox(world, x0, y0, x1, y1, id, life = 0) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      world.setCell(x, y, id, life);
    }
  }
}

export function loadPreset(world, presetId) {
  const reg = world.registry;
  const id = (k) => reg.idOf(k);
  world.clear(true);

  if (presetId === 'volcano') {
    const stone = id('stone');
    const lava = id('lava');
    const sand = id('sand');
    const water = id('water');
    const snow = id('snow');
    const heater = id('heater');
    const cooler = id('cooler');

    fillBox(world, 0, 195, 329, 199, stone);
    // Volcano cone on the left
    for (let y = 125; y < 195; y++) {
      const half = Math.floor((y - 115) * 0.65);
      fillBox(world, 85 - half, y, 85 + half, y, stone);
    }
    // Carve crater & fill with lava
    for (let y = 125; y < 165; y++) {
      fillBox(world, 73, y, 97, y, 0);
      fillBox(world, 75, y, 95, y, lava);
    }
    fillBox(world, 80, 166, 90, 168, heater);
    // Sand dune & ocean basin on the right
    fillBox(world, 145, 175, 190, 194, sand);
    fillBox(world, 200, 155, 315, 194, water);
    fillBox(world, 230, 30, 290, 50, snow);
    fillBox(world, 255, 15, 265, 18, cooler);
    return true;
  }

  if (presetId === 'density') {
    const glass = id('glass');
    const mercury = id('mercury');
    const water = id('water');
    const oil = id('oil');
    const alcohol = id('alcohol');
    const sand = id('sand');
    const salt = id('salt');
    const leaf = id('leaf');

    // Tall glass tank
    fillBox(world, 100, 50, 103, 192, glass);
    fillBox(world, 226, 50, 229, 192, glass);
    fillBox(world, 100, 190, 229, 193, glass);
    // Layered liquids (inverted/mixed slightly to watch separation + settling)
    fillBox(world, 105, 165, 224, 188, mercury);
    fillBox(world, 105, 135, 224, 164, water);
    fillBox(world, 105, 110, 224, 134, oil);
    fillBox(world, 105, 90, 224, 109, alcohol);
    // Drop sand, salt, and leaves from above
    fillBox(world, 120, 20, 145, 40, sand);
    fillBox(world, 155, 20, 175, 38, salt);
    fillBox(world, 185, 20, 210, 42, leaf);
    return true;
  }

  if (presetId === 'factory') {
    const wall = id('wall');
    const sand = id('sand');
    const conveyor = id('conveyor');
    const plate = id('pressure_plate');
    const copper = id('copper');
    const door = id('door');
    const portal = id('portal');

    // Sand hopper
    fillBox(world, 45, 25, 47, 75, wall);
    fillBox(world, 75, 25, 77, 75, wall);
    fillBox(world, 49, 25, 73, 62, sand);
    // Conveyor belt carrying sand to pressure plate
    fillBox(world, 45, 92, 135, 94, conveyor);
    world.setCell(140, 93, plate);
    fillBox(world, 141, 93, 199, 93, copper);
    // Door holding a second sand reservoir
    fillBox(world, 185, 50, 187, 92, wall);
    fillBox(world, 215, 50, 217, 92, wall);
    fillBox(world, 188, 92, 214, 94, door);
    fillBox(world, 190, 48, 212, 85, sand);
    // Portal loop from bottom to top
    fillBox(world, 195, 165, 205, 168, portal);
    fillBox(world, 56, 15, 66, 18, portal);
    fillBox(world, 180, 175, 225, 178, wall);
    return true;
  }

  if (presetId === 'acidlab') {
    const wall = id('wall');
    const glass = id('glass');
    const metal = id('metal');
    const acid = id('acid');
    const oil = id('oil');
    const hydrogen = id('hydrogen');
    const timer = id('timer');
    const copper = id('copper');
    const elec = id('electricity');

    // Acid chamber over metal barrier
    fillBox(world, 80, 40, 82, 175, glass);
    fillBox(world, 240, 40, 242, 175, glass);
    fillBox(world, 80, 175, 242, 178, wall);
    fillBox(world, 83, 105, 239, 108, metal);
    fillBox(world, 95, 60, 225, 98, acid, 6);
    // Oil + hydrogen below barrier
    fillBox(world, 90, 150, 230, 173, oil);
    fillBox(world, 100, 120, 220, 142, hydrogen);
    // Timer + copper sparker
    world.setCell(70, 130, timer);
    fillBox(world, 71, 130, 85, 130, copper);
    world.setCell(86, 130, elec, 3);
    return true;
  }

  if (presetId === 'terrarium') {
    const stone = id('stone');
    const dirt = id('dirt');
    const water = id('water');
    const seed = id('seed');
    const plant = id('plant');
    const algae = id('algae');
    const wood = id('wood');
    const mushroom = id('mushroom');
    const pump = id('pump');
    const ant = id('ant');
    const fish = id('fish');
    const firefly = id('firefly');
    const worm = id('worm');

    fillBox(world, 0, 192, 329, 199, stone);
    fillBox(world, 20, 165, 150, 191, dirt);
    fillBox(world, 151, 170, 290, 191, water);
    fillBox(world, 35, 160, 135, 162, seed);
    fillBox(world, 55, 152, 65, 164, plant);
    fillBox(world, 175, 178, 220, 186, algae);
    fillBox(world, 295, 165, 320, 191, wood);
    fillBox(world, 300, 162, 314, 164, mushroom);
    world.setCell(160, 180, pump);

    // Living critters
    for (let x = 45; x <= 115; x += 14) world.setCell(x, 158, ant, 180);
    for (let x = 60; x <= 120; x += 20) world.setCell(x, 176, worm, 180);
    for (let x = 185; x <= 255; x += 14) world.setCell(x, 175, fish, 180);
    for (let x = 40; x <= 240; x += 25) world.setCell(x, 110, firefly, 180);
    return true;
  }

  if (presetId === 'portals') {
    const wall = id('wall');
    const portal = id('portal');
    const magnet = id('magnet');
    const iron = id('iron');
    const fan = id('fan');
    const leaf = id('leaf');
    const blackhole = id('blackhole');

    fillBox(world, 0, 195, 329, 199, wall);
    fillBox(world, 50, 140, 58, 144, portal);
    fillBox(world, 260, 50, 268, 54, portal);
    fillBox(world, 160, 95, 166, 101, blackhole);
    fillBox(world, 105, 45, 110, 50, magnet);
    fillBox(world, 95, 110, 125, 130, iron);
    fillBox(world, 20, 65, 23, 85, fan);
    fillBox(world, 35, 55, 65, 95, leaf);
    return true;
  }

  return false;
}
