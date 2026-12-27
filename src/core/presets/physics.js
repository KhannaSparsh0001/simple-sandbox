import { fillBox } from './helpers.js';

export function loadPhysicsPreset(world, presetId, id) {
  if (presetId === 'volcano') {
    const stone = id('stone');
    const lava = id('lava');
    const sand = id('sand');
    const water = id('water');
    const snow = id('snow');
    const heater = id('heater');
    const cooler = id('cooler');

    fillBox(world, 0, 195, 329, 199, stone);
    for (let y = 125; y < 195; y++) {
      const half = Math.floor((y - 115) * 0.65);
      fillBox(world, 85 - half, y, 85 + half, y, stone);
    }
    for (let y = 125; y < 165; y++) {
      fillBox(world, 73, y, 97, y, 0);
      fillBox(world, 75, y, 95, y, lava);
    }
    fillBox(world, 80, 166, 90, 168, heater);
    fillBox(world, 145, 175, 190, 194, sand);
    fillBox(world, 200, 155, 315, 194, water);
    fillBox(world, 230, 30, 290, 50, snow);
    fillBox(world, 255, 15, 265, 18, cooler);
    world.addLabel(85, 120, 'Lava Volcano');
    world.addLabel(165, 170, 'Sand -> Glass');
    world.addLabel(260, 150, 'Ocean Basin');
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

    fillBox(world, 100, 50, 103, 192, glass);
    fillBox(world, 226, 50, 229, 192, glass);
    fillBox(world, 100, 190, 229, 193, glass);
    fillBox(world, 105, 165, 224, 188, mercury);
    fillBox(world, 105, 135, 224, 164, water);
    fillBox(world, 105, 110, 224, 134, oil);
    fillBox(world, 105, 90, 224, 109, alcohol);
    fillBox(world, 120, 20, 145, 40, sand);
    fillBox(world, 155, 20, 175, 38, salt);
    fillBox(world, 185, 20, 210, 42, leaf);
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

    fillBox(world, 80, 40, 82, 175, glass);
    fillBox(world, 240, 40, 242, 175, glass);
    fillBox(world, 80, 175, 242, 178, wall);
    fillBox(world, 83, 105, 239, 108, metal);
    fillBox(world, 95, 60, 225, 98, acid, 6);
    fillBox(world, 90, 150, 230, 173, oil);
    fillBox(world, 100, 120, 220, 142, hydrogen);
    world.setCell(70, 130, timer);
    fillBox(world, 71, 130, 85, 130, copper);
    world.setCell(86, 130, elec, 3);
    return true;
  }

  if (presetId === 'watercycle') {
    const wall = id('wall');
    const glass = id('glass');
    const heater = id('heater');
    const cooler = id('cooler');
    const water = id('water');
    const pump = id('pump');
    const sponge = id('sponge');

    fillBox(world, 60, 20, 270, 23, wall);
    fillBox(world, 60, 180, 270, 184, wall);
    fillBox(world, 60, 20, 63, 184, glass);
    fillBox(world, 267, 20, 270, 184, glass);
    fillBox(world, 110, 24, 220, 28, cooler);
    fillBox(world, 110, 174, 220, 179, heater);
    fillBox(world, 90, 148, 240, 173, water);
    fillBox(world, 75, 160, 78, 160, pump);
    fillBox(world, 250, 155, 256, 162, sponge);
    world.addLabel(165, 18, 'Condenser (Cooler)');
    world.addLabel(165, 168, 'Boiler (Heater)');
    return true;
  }

  if (presetId === 'maglev') {
    world.setMode('em');
    const wall = id('wall');
    const magnet = id('magnet');
    const copper = id('copper');
    const cooler = id('cooler');
    const gen = id('generator');
    const lamp = id('lamp');
    const water = id('water');
    const glass = id('glass');

    fillBox(world, 30, 150, 90, 154, wall);
    fillBox(world, 45, 145, 75, 149, magnet);
    fillBox(world, 50, 142, 70, 143, copper);
    for (let x = 50; x <= 70; x++) {
      for (let y = 142; y <= 143; y++) {
        world.heat[world.idx(x, y)] = -175;
        world.state[world.idx(x, y)] = 6;
      }
    }
    world.setCell(48, 142, cooler);

    world.setCell(120, 80, gen);
    fillBox(world, 121, 80, 150, 80, copper);
    fillBox(world, 152, 80, 185, 80, copper);
    fillBox(world, 186, 78, 190, 82, lamp);

    fillBox(world, 220, 120, 222, 160, glass);
    fillBox(world, 280, 120, 282, 160, glass);
    fillBox(world, 220, 160, 282, 163, wall);
    fillBox(world, 223, 132, 279, 159, water);
    world.setCell(250, 145, gen);
    fillBox(world, 250, 146, 250, 156, copper);

    world.addLabel(60, 128, 'Superconductor Maglev');
    world.addLabel(152, 68, 'Air-Gap EM Induction');
    world.addLabel(251, 112, 'Water Electrolysis');
    return true;
  }

  if (presetId === 'exotic') {
    world.setMode('pressure');
    const wall = id('wall');
    const crystal = id('crystal');
    const water = id('water');
    const oobleck = id('oobleck');
    const sand = id('sand');
    const wood = id('wood');
    const antimatter = id('antimatter');
    const stone = id('stone');

    fillBox(world, 20, 120, 22, 175, wall);
    fillBox(world, 100, 120, 102, 175, wall);
    fillBox(world, 20, 175, 102, 178, wall);
    fillBox(world, 23, 142, 99, 174, water);
    fillBox(world, 23, 165, 32, 174, crystal);
    fillBox(world, 55, 138, 72, 141, wood);

    fillBox(world, 125, 135, 127, 175, wall);
    fillBox(world, 195, 135, 197, 175, wall);
    fillBox(world, 125, 175, 197, 178, wall);
    fillBox(world, 128, 152, 194, 174, oobleck);
    fillBox(world, 152, 55, 168, 70, sand);

    fillBox(world, 235, 110, 237, 155, wall);
    fillBox(world, 295, 110, 297, 155, wall);
    fillBox(world, 235, 155, 297, 158, wall);
    fillBox(world, 255, 142, 275, 154, stone);
    fillBox(world, 263, 125, 267, 128, antimatter);

    world.addLabel(61, 112, 'Crystal & Wood Raft');
    world.addLabel(161, 126, 'Oobleck Impact');
    world.addLabel(266, 100, 'Antimatter Chamber');
    return true;
  }

  return false;
}
