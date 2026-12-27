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

  if (presetId === 'swamp_web') {
    const stone = id('stone');
    const dirt = id('dirt');
    const water = id('water');
    const algae = id('algae');
    const wood = id('wood');
    const leaf = id('leaf');
    const vine = id('vine');
    const glowFlora = id('glow_flora');
    const mushroom = id('mushroom');
    const plant = id('plant');

    fillBox(world, 0, 188, 329, 199, stone);
    fillBox(world, 0, 162, 72, 187, dirt);
    fillBox(world, 128, 166, 196, 187, dirt);
    fillBox(world, 252, 160, 329, 187, dirt);
    fillBox(world, 73, 170, 127, 187, water);
    fillBox(world, 197, 170, 251, 187, water);
    fillBox(world, 82, 176, 118, 184, algae);
    fillBox(world, 206, 176, 242, 184, algae);

    // Dead logs & mushrooms
    fillBox(world, 24, 156, 52, 161, wood);
    world.setCell(32, 155, mushroom);
    world.setCell(44, 155, mushroom);

    // Canopy arches with hanging vines
    fillBox(world, 14, 48, 90, 54, wood);
    fillBox(world, 220, 44, 316, 50, wood);
    for (const vx of [28, 56, 78, 240, 272, 300]) {
      for (let h = 0; h < 18; h++) world.setCell(vx, 55 + h, vine);
    }
    for (let x = 16; x <= 88; x += 6) world.setCell(x, 47, leaf);
    for (let x = 224; x <= 312; x += 6) world.setCell(x, 43, leaf);

    for (const gx of [18, 62, 146, 178, 266, 304]) {
      world.setCell(gx, 159, glowFlora);
    }
    for (let h = 0; h < 10; h++) world.setCell(162, 165 - h, plant);

    world.critters.spawn('frog', 142, 162, { energy: 145 });
    world.critters.spawn('frog', 268, 156, { energy: 145 });
    world.critters.spawn('spider', 56, 62, { energy: 135 });
    world.critters.spawn('spider', 272, 60, { energy: 135 });
    for (let k = 0; k < 6; k++) world.critters.spawn('firefly', 80 + k * 34, 118, { energy: 140 });
    for (let k = 0; k < 4; k++) world.critters.spawn('fish', 90 + k * 42, 179, { energy: 130 });
    world.critters.spawn('bee', 162, 140, { energy: 130 });

    world.addLabel(162, 30, 'Midnight Swamp & Food Web');
    return true;
  }

  if (presetId === 'tardigrade_tundra') {
    const stone = id('stone');
    const ice = id('ice');
    const snow = id('snow');
    const water = id('water');
    const dirt = id('dirt');
    const coral = id('coral');
    const algae = id('algae');
    const heater = id('heater');
    const glowFlora = id('glow_flora');

    world.ambientTemp = -40;
    world.heat.fill(-40);
    fillBox(world, 0, 186, 329, 199, stone);
    fillBox(world, 0, 138, 115, 185, ice);
    fillBox(world, 215, 138, 329, 185, ice);
    fillBox(world, 0, 128, 115, 137, snow);
    fillBox(world, 215, 128, 329, 137, snow);

    // Geothermal spring basin
    fillBox(world, 116, 166, 214, 185, dirt);
    fillBox(world, 116, 142, 214, 165, water);
    for (let y = 142; y <= 165; y++) {
      for (let x = 116; x <= 214; x++) {
        world.heat[world.idx(x, y)] = 22;
      }
    }
    world.setCell(165, 167, heater);
    for (let x = 132; x <= 198; x += 12) {
      world.setCell(x, 164, coral);
      world.setCell(x + 4, 163, algae);
    }
    for (const gx of [128, 202]) world.setCell(gx, 141, glowFlora);

    for (let k = 0; k < 5; k++) world.critters.spawn('tardigrade', 28 + k * 18, 122, { energy: 120 });
    for (let k = 0; k < 5; k++) world.critters.spawn('tardigrade', 230 + k * 18, 122, { energy: 120 });
    for (let k = 0; k < 4; k++) world.critters.spawn('tardigrade', 135 + k * 20, 152, { energy: 140 });
    for (let k = 0; k < 3; k++) world.critters.spawn('fish', 142 + k * 24, 155, { energy: 130 });

    world.addLabel(56, 110, 'Dormant (-40°C)');
    world.addLabel(165, 126, 'Geothermal Spring');
    return true;
  }

  if (presetId === 'slime_labyrinth') {
    const wall = id('wall');
    const dirt = id('dirt');
    const seed = id('seed');
    const salt = id('salt');
    const slimeMold = id('slime_mold');
    const glowFlora = id('glow_flora');

    fillBox(world, 30, 30, 300, 38, wall);
    fillBox(world, 30, 162, 300, 170, wall);
    fillBox(world, 30, 30, 38, 170, wall);
    fillBox(world, 292, 30, 300, 170, wall);
    fillBox(world, 39, 154, 291, 161, dirt);

    // Internal maze walls
    fillBox(world, 88, 39, 96, 126, wall);
    fillBox(world, 158, 72, 166, 153, wall);
    fillBox(world, 228, 39, 236, 126, wall);

    // Salt deterrent strips
    fillBox(world, 124, 149, 138, 153, salt);
    fillBox(world, 192, 149, 206, 153, salt);

    // Nutrient Seed clusters & Slime colonies
    fillBox(world, 56, 148, 70, 153, seed);
    fillBox(world, 116, 56, 132, 62, seed);
    fillBox(world, 256, 148, 272, 153, seed);

    for (let x = 110; x <= 146; x += 6) world.setCell(x, 153, slimeMold);
    for (let x = 180; x <= 216; x += 6) world.setCell(x, 153, slimeMold);
    world.setCell(62, 46, glowFlora);
    world.setCell(264, 46, glowFlora);

    world.critters.spawn('ant', 60, 144, { energy: 130 });
    world.critters.spawn('ant', 265, 144, { energy: 130 });
    world.addLabel(165, 20, 'Slime Mold vs Salt Barriers');
    return true;
  }

  if (presetId === 'rainforest_canopy') {
    const stone = id('stone');
    const dirt = id('dirt');
    const water = id('water');
    const wood = id('wood');
    const leaf = id('leaf');
    const vine = id('vine');
    const honey = id('honey');
    const plant = id('plant');
    const mushroom = id('mushroom');
    const glowFlora = id('glow_flora');

    fillBox(world, 0, 190, 329, 199, stone);
    fillBox(world, 0, 162, 118, 189, dirt);
    fillBox(world, 119, 174, 212, 189, water);
    fillBox(world, 213, 162, 329, 189, dirt);

    // Tall rainforest trunks & layered canopies
    for (const tx of [54, 272]) {
      fillBox(world, tx - 5, 58, tx + 5, 161, wood);
      fillBox(world, tx - 38, 42, tx + 38, 57, leaf);
      fillBox(world, tx - 26, 28, tx + 26, 41, leaf);
      for (const ox of [-30, -14, 14, 30]) {
        for (let h = 0; h < 20; h++) world.setCell(tx + ox, 58 + h, vine);
      }
    }
    fillBox(world, 76, 62, 92, 74, wood);
    fillBox(world, 80, 66, 88, 70, honey);

    for (const px of [24, 96, 232, 302]) {
      for (let h = 0; h < 12; h++) world.setCell(px, 161 - h, plant);
      world.state[world.idx(px, 161)] = 6;
    }
    world.setCell(42, 161, mushroom);
    world.setCell(288, 161, mushroom);
    world.setCell(110, 161, glowFlora);
    world.setCell(218, 161, glowFlora);

    for (let k = 0; k < 5; k++) world.critters.spawn('bee', 75 + k * 42, 90, { energy: 135 });
    for (let k = 0; k < 4; k++) world.critters.spawn('firefly', 120 + k * 30, 118, { energy: 135 });
    for (let k = 0; k < 4; k++) world.critters.spawn('fish', 132 + k * 20, 180, { energy: 130 });
    world.critters.spawn('spider', 40, 70, { energy: 135 });
    world.critters.spawn('spider', 286, 70, { energy: 135 });
    world.critters.spawn('frog', 112, 158, { energy: 145 });
    world.critters.spawn('ant', 32, 158, { energy: 130 });
    world.critters.spawn('worm', 240, 174, { energy: 130 });

    world.addLabel(165, 22, 'Layered Rainforest Canopy');
    return true;
  }

  return false;
}
