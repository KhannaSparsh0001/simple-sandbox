import { fillBox } from './helpers.js';

export function loadBiospherePreset(world, presetId, id) {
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

    for (let x = 45; x <= 115; x += 14) world.setCell(x, 158, ant, 180);
    for (let x = 60; x <= 120; x += 20) world.setCell(x, 176, worm, 180);
    for (let x = 185; x <= 255; x += 14) world.setCell(x, 175, fish, 180);
    for (let x = 40; x <= 240; x += 25) world.setCell(x, 110, firefly, 180);
    return true;
  }

  if (presetId === 'antcolony') {
    const stone = id('stone');
    const dirt = id('dirt');
    const clay = id('clay');
    const water = id('water');
    const seed = id('seed');
    const leaf = id('leaf');
    const mushroom = id('mushroom');
    const ant = id('ant');
    const worm = id('worm');

    fillBox(world, 0, 192, 329, 199, stone);
    fillBox(world, 0, 95, 329, 191, dirt);
    fillBox(world, 40, 150, 280, 188, clay);
    fillBox(world, 50, 110, 260, 118, 0);
    fillBox(world, 120, 118, 130, 150, 0);
    fillBox(world, 90, 148, 220, 156, 0);
    fillBox(world, 250, 82, 310, 94, water);
    fillBox(world, 20, 91, 90, 94, seed);
    fillBox(world, 100, 90, 150, 94, leaf);
    fillBox(world, 160, 144, 185, 147, mushroom);
    for (let x = 60; x <= 240; x += 12) world.setCell(x, 114, ant, 180);
    for (let x = 40; x <= 240; x += 25) world.setCell(x, 170, worm, 180);
    return true;
  }

  if (presetId === 'evolution') {
    const wall = id('wall');
    const dirt = id('dirt');
    const water = id('water');
    const plant = id('plant');
    const algae = id('algae');
    const rad = id('radioactive');
    const copper = id('copper');

    fillBox(world, 20, 170, 310, 178, wall);
    fillBox(world, 20, 150, 195, 169, dirt);
    fillBox(world, 196, 140, 310, 169, water);
    fillBox(world, 30, 135, 34, 149, plant);
    fillBox(world, 85, 130, 90, 149, plant);
    fillBox(world, 140, 135, 144, 149, plant);
    fillBox(world, 220, 158, 280, 168, algae);
    fillBox(world, 155, 146, 162, 149, rad);

    for (let k = 0; k < 5; k++) {
      world.critters.spawn('ant', 45 + k * 25, 145, { energy: 130 });
      world.critters.spawn('fish', 215 + k * 15, 150, { energy: 130 });
      world.critters.spawn('firefly', 70 + k * 35, 95, { energy: 140 });
      world.critters.spawn('worm', 60 + k * 25, 160, { energy: 130 });
    }

    world.machines.addMachine(world, 'cpu', 170, 120, { dir: 0, rule: 'temp > 25' });
    fillBox(world, 172, 120, 182, 120, copper);
    world.machines.addMachine(world, 'piston', 183, 119, { dir: 0, width: 2, height: 2 });

    world.addLabel(105, 80, 'Evolvable CritterAgents + Radiation');
    world.addLabel(250, 128, 'Fish & Algae Pond');
    return true;
  }

  if (presetId === 'terrarium_v4') {
    const glass = id('glass');
    const dirt = id('dirt');
    const water = id('water');
    const co2 = id('co2');
    const plant = id('plant');
    const mushroom = id('mushroom');
    const wood = id('wood');
    const seed = id('seed');

    fillBox(world, 40, 35, 290, 37, glass);
    fillBox(world, 40, 35, 42, 175, glass);
    fillBox(world, 288, 35, 290, 175, glass);
    fillBox(world, 40, 173, 290, 175, glass);

    fillBox(world, 43, 152, 287, 172, dirt);
    fillBox(world, 130, 152, 195, 168, water);
    fillBox(world, 75, 120, 115, 145, co2);
    fillBox(world, 215, 120, 255, 145, co2);

    for (let x = 65; x <= 110; x += 15) {
      world.setCell(x, 151, plant);
      world.state[world.idx(x, 151)] = 7;
    }
    for (let x = 210; x <= 265; x += 18) {
      world.setCell(x, 151, plant);
      world.state[world.idx(x, 151)] = 7;
    }
    fillBox(world, 230, 146, 240, 151, wood);
    world.setCell(85, 151, mushroom);
    world.setCell(245, 151, mushroom);
    world.setCell(100, 150, seed);

    for (let k = 0; k < 5; k++) world.critters.spawn('ant', 70 + k * 10, 148, { energy: 130 });
    for (let k = 0; k < 4; k++) world.critters.spawn('bee', 90 + k * 35, 95, { energy: 130 });
    world.critters.spawn('frog', 145, 146, { energy: 140 });
    world.critters.spawn('frog', 180, 146, { energy: 140 });

    world.addLabel(165, 48, 'Closed-Loop Biosphere (O2 / CO2)');
    return true;
  }

  if (presetId === 'oasis') {
    const sand = id('sand');
    const stone = id('stone');
    const water = id('water');
    const cactus = id('cactus');

    fillBox(world, 20, 168, 310, 178, stone);
    fillBox(world, 20, 138, 310, 167, sand);
    fillBox(world, 125, 142, 205, 160, water);

    for (const cx of [55, 85, 235, 265, 285]) {
      for (let h = 0; h < 10; h++) world.setCell(cx, 137 - h, cactus);
    }
    for (let k = 0; k < 4; k++) world.critters.spawn('ant', 65 + k * 12, 134, { energy: 120 });
    for (let k = 0; k < 3; k++) world.critters.spawn('worm', 140 + k * 25, 162, { energy: 120 });

    world.addLabel(165, 128, 'Desert Oasis');
    world.addLabel(70, 118, 'Spiky Cactus');
    return true;
  }

  if (presetId === 'reef') {
    const glass = id('glass');
    const stone = id('stone');
    const sand = id('sand');
    const water = id('water');
    const coral = id('coral');
    const algae = id('algae');
    const co2 = id('co2');
    const heater = id('heater');

    fillBox(world, 45, 50, 285, 52, glass);
    fillBox(world, 45, 50, 47, 175, glass);
    fillBox(world, 283, 50, 285, 175, glass);
    fillBox(world, 45, 173, 285, 175, glass);

    fillBox(world, 48, 162, 282, 172, sand);
    fillBox(world, 48, 70, 282, 161, water);
    fillBox(world, 80, 158, 120, 162, stone);
    fillBox(world, 180, 158, 230, 162, stone);

    for (let x = 85; x <= 115; x += 6) {
      for (let h = 0; h < 8; h++) world.setCell(x, 157 - h, coral);
    }
    for (let x = 185; x <= 225; x += 8) {
      for (let h = 0; h < 10; h++) world.setCell(x, 157 - h, coral);
    }
    for (let x = 135; x <= 165; x += 5) world.setCell(x, 160, algae);
    fillBox(world, 140, 140, 155, 148, co2);
    fillBox(world, 52, 154, 58, 160, heater);

    for (let k = 0; k < 5; k++) world.critters.spawn('fish', 100 + k * 25, 110, { energy: 130 });
    world.addLabel(165, 62, 'Coral Bleaches >45C');
    world.addLabel(72, 144, 'Heater');
    return true;
  }

  if (presetId === 'evolution_lab') {
    const wall = id('wall');
    const dirt = id('dirt');
    const water = id('water');
    const plant = id('plant');
    const rad = id('radioactive');
    const wire = id('copper');
    const sw = id('switch');
    const door = id('door');

    fillBox(world, 40, 165, 290, 175, wall);
    fillBox(world, 40, 50, 44, 175, wall);
    fillBox(world, 286, 50, 290, 175, wall);
    fillBox(world, 40, 50, 290, 54, wall);

    fillBox(world, 185, 54, 188, 125, wall);
    fillBox(world, 185, 126, 188, 164, door);
    world.setCell(186, 48, sw);
    for (let y = 49; y <= 55; y++) world.setCell(186, y, wire);

    fillBox(world, 45, 148, 184, 164, dirt);
    fillBox(world, 95, 148, 135, 160, water);
    for (let x = 60; x <= 170; x += 18) {
      world.setCell(x, 147, plant);
      world.state[world.idx(x, 147)] = 6;
    }
    fillBox(world, 225, 145, 265, 164, rad);

    for (let k = 0; k < 6; k++) world.critters.spawn('ant', 65 + k * 15, 144, { energy: 140 });
    for (let k = 0; k < 4; k++) world.critters.spawn('firefly', 80 + k * 20, 100, { energy: 140 });

    world.addLabel(115, 65, 'Habitat (Click Switch to open Door)');
    world.addLabel(240, 130, 'Radioactive Mutator');
    return true;
  }

  if (presetId === 'junglecave') {
    const wall = id('wall');
    const dirt = id('dirt');
    const water = id('water');
    const vine = id('vine');
    const glowFlora = id('glow_flora');
    const slimeMold = id('slime_mold');
    const mushroom = id('mushroom');
    const wood = id('wood');

    fillBox(world, 10, 20, 320, 32, wall);
    fillBox(world, 10, 20, 22, 185, wall);
    fillBox(world, 308, 20, 320, 185, wall);
    fillBox(world, 10, 172, 320, 185, wall);
    fillBox(world, 23, 158, 307, 171, dirt);
    fillBox(world, 135, 158, 195, 168, water);

    for (const vx of [55, 95, 145, 205, 255, 285]) {
      for (let h = 0; h < 14; h++) world.setCell(vx, 33 + h, vine);
    }
    for (const gx of [45, 80, 115, 220, 265, 290]) {
      world.setCell(gx, 157, glowFlora);
    }
    fillBox(world, 165, 152, 175, 157, wood);
    world.setCell(170, 151, mushroom);
    world.setCell(158, 157, slimeMold);

    world.critters.spawn('spider', 55, 42, { energy: 130 });
    world.critters.spawn('spider', 255, 42, { energy: 130 });
    for (let k = 0; k < 5; k++) world.critters.spawn('firefly', 75 + k * 40, 105, { energy: 140 });

    world.addLabel(165, 42, 'Try Night Mode (Moon Icon)');
    return true;
  }

  if (presetId === 'beehive') {
    const dirt = id('dirt');
    const water = id('water');
    const wood = id('wood');
    const plant = id('plant');
    const leaf = id('leaf');
    const wall = id('wall');

    fillBox(world, 10, 165, 320, 178, wall);
    fillBox(world, 10, 148, 320, 164, dirt);
    fillBox(world, 195, 148, 275, 161, water);

    fillBox(world, 65, 65, 95, 85, wood);
    fillBox(world, 72, 70, 88, 79, id('honey'));

    for (const px of [125, 155, 290]) {
      for (let h = 0; h < 12; h++) world.setCell(px, 147 - h, plant);
      world.setCell(px - 1, 136, leaf);
      world.setCell(px + 1, 136, leaf);
      world.state[world.idx(px, 147)] = 6;
    }

    for (let k = 0; k < 6; k++) world.critters.spawn('bee', 75 + k * 25, 100, { energy: 130 });
    world.critters.spawn('frog', 220, 145, { energy: 140 });
    world.critters.spawn('ant', 140, 145, { energy: 130 });

    world.addLabel(80, 54, 'Beehive & Honey');
    world.addLabel(235, 136, 'Meadow Pond');
    return true;
  }

  return false;
}
