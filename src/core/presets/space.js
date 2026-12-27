import { fillBox, mulberry32 } from './helpers.js';
import { paintGalaxy } from '../../behaviours/tools.js';

export function loadSpacePreset(world, presetId, id) {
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

  if (presetId === 'space') {
    world.gravity = 0;
    const wall = id('wall');
    const water = id('water');
    const plasma = id('plasma');
    const hydrogen = id('hydrogen');
    const firefly = id('firefly');
    const portal = id('portal');
    const blackhole = id('blackhole');

    fillBox(world, 0, 0, 329, 2, wall);
    fillBox(world, 0, 197, 329, 199, wall);
    fillBox(world, 60, 60, 85, 85, water);
    fillBox(world, 230, 110, 255, 135, water);
    fillBox(world, 120, 40, 140, 55, hydrogen);
    fillBox(world, 190, 140, 210, 155, plasma, 40);
    fillBox(world, 160, 95, 165, 100, blackhole);
    fillBox(world, 35, 95, 40, 102, portal);
    fillBox(world, 285, 95, 290, 102, portal);
    for (let x = 50; x <= 270; x += 22) world.setCell(x, 30, firefly, 180);
    return true;
  }

  if (presetId === 'accretion') {
    world.setMode('space');
    const sand = id('sand');
    const iron = id('iron');
    const snow = id('snow');
    const hydrogen = id('hydrogen');
    const rng = mulberry32(4242);
    const cx = 165;
    const cy = 100;

    for (let k = 0; k < 950; k++) {
      const angle = rng() * Math.PI * 2;
      const radius = 14 + Math.sqrt(rng()) * 64;
      const x = Math.round(cx + Math.cos(angle) * radius);
      const y = Math.round(cy + Math.sin(angle) * (radius * 0.75));
      if (!world.inside(x, y)) continue;
      const r = rng();
      const mat = r < 0.5 ? sand : r < 0.72 ? iron : r < 0.88 ? snow : hydrogen;
      world.setCell(x, y, mat);
      const idx = world.idx(x, y);
      world.heat[idx] = -20;
      world.vx[idx] = Math.round(-Math.sin(angle) * 2);
      world.vy[idx] = Math.round(Math.cos(angle) * 2);
    }

    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy <= 9) {
          world.setCell(cx + dx, cy + dy, hydrogen);
          world.heat[world.idx(cx + dx, cy + dy)] = 650;
        }
      }
    }
    world.addLabel(165, 22, 'Space Mode: Self-Gravity Accretion');
    return true;
  }

  if (presetId === 'pulsar') {
    world.setMode('space');
    const ns = id('neutronstar');
    const wd = id('whitedwarf');
    const sand = id('sand');
    const iron = id('iron');
    const hydrogen = id('hydrogen');
    const rng = mulberry32(9001);
    const cx = 165;
    const cy = 100;

    world.setCell(cx, cy, ns);
    world.heat[world.idx(cx, cy)] = 1900;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        world.setCell(cx + 55 + dx, cy - 22 + dy, wd);
      }
    }

    for (let k = 0; k < 520; k++) {
      const angle = rng() * Math.PI * 2;
      const radius = 16 + rng() * 34;
      const x = Math.round(cx + Math.cos(angle) * radius);
      const y = Math.round(cy + Math.sin(angle) * (radius * 0.72));
      if (!world.inside(x, y) || (x === cx && y === cy)) continue;
      const r = rng();
      const mat = r < 0.45 ? hydrogen : r < 0.78 ? sand : iron;
      world.setCell(x, y, mat);
      const idx = world.idx(x, y);
      world.vx[idx] = Math.round(-Math.sin(angle) * 2);
      world.vy[idx] = Math.round(Math.cos(angle) * 2);
    }

    world.addLabel(cx, 22, 'Pulsar (Neutron Star) & Accretion Disk');
    world.addLabel(cx + 55, cy - 32, 'White Dwarf');
    return true;
  }

  if (presetId === 'kilonova') {
    world.setMode('space');
    const ns = id('neutronstar');
    const laser = id('laser');
    const hydrogen = id('hydrogen');
    world.setCell(163, 100, ns);
    world.setCell(164, 100, ns);
    world.heat[world.idx(163, 100)] = 1900;
    world.heat[world.idx(164, 100)] = 1900;
    fillBox(world, 154, 92, 174, 94, hydrogen);
    world.setCell(40, 104, laser);
    world.addLabel(164, 78, 'Binary Neutron Stars -> Kilonova');
    world.addLabel(80, 114, 'Gravitationally Lensed Laser');
    return true;
  }

  if (presetId === 'tidal') {
    world.setMode('space');
    const bh = id('blackhole');
    const stone = id('stone');
    const sand = id('sand');
    const snow = id('snow');
    const cx = 165;
    const cy = 100;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        world.setCell(cx + dx, cy + dy, bh);
      }
    }

    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > 10) continue;
        const mx = cx + 22 + dx;
        const my = cy - 4 + dy;
        world.setCell(mx, my, d2 <= 4 ? stone : dx > 0 ? snow : sand);
        const idx = world.idx(mx, my);
        world.vy[idx] = 2;
      }
    }

    const rng = mulberry32(777);
    for (let k = 0; k < 300; k++) {
      const angle = rng() * Math.PI * 2;
      const r = 24 + rng() * 32;
      const px = Math.round(cx + Math.cos(angle) * r);
      const py = Math.round(cy + Math.sin(angle) * (r * 0.75));
      if (!world.inside(px, py)) continue;
      world.setCell(px, py, rng() < 0.7 ? sand : snow);
      const idx = world.idx(px, py);
      world.vx[idx] = Math.round(-Math.sin(angle) * 2);
      world.vy[idx] = Math.round(Math.cos(angle) * 2);
    }
    world.addLabel(cx, 68, 'Black Hole Event Horizon');
    world.addLabel(cx + 26, cy - 14, 'Tidal Moon');
    return true;
  }

  if (presetId === 'stellarlife') {
    world.setMode('space');
    const hydrogen = id('hydrogen');
    const helium = id('helium');
    const iron = id('iron');
    const sand = id('sand');
    const snow = id('snow');
    const cx = 165;
    const cy = 100;

    for (let dy = -10; dy <= 10; dy++) {
      for (let dx = -10; dx <= 10; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > 100) continue;
        const x = cx + dx;
        const y = cy + dy;
        const mat = d2 <= 9 ? iron : d2 <= 36 ? helium : hydrogen;
        world.setCell(x, y, mat);
        world.heat[world.idx(x, y)] = d2 <= 9 ? 1680 : d2 <= 36 ? 1480 : 950;
      }
    }

    const rng = mulberry32(3141);
    for (let k = 0; k < 240; k++) {
      const angle = rng() * Math.PI * 2;
      const r = 34 + rng() * 28;
      const px = Math.round(cx + Math.cos(angle) * r);
      const py = Math.round(cy + Math.sin(angle) * (r * 0.75));
      if (!world.inside(px, py)) continue;
      world.setCell(px, py, rng() < 0.65 ? sand : snow);
    }
    world.addLabel(cx, 65, 'Iron/Helium Core -> Supernova');
    return true;
  }

  if (presetId === 'binary') {
    world.setMode('space');
    const ns = id('neutronstar');
    const wd = id('whitedwarf');
    const hydrogen = id('hydrogen');
    const sand = id('sand');
    const iron = id('iron');

    world.setCell(135, 100, ns);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        world.setCell(195 + dx, 100 + dy, wd);
      }
    }

    fillBox(world, 152, 97, 180, 103, hydrogen);

    for (let k = 0; k < 18; k++) {
      const y = 55 + k * 5;
      world.setCell(45, y, k % 3 === 0 ? iron : sand);
      world.vx[world.idx(45, y)] = 3;
      world.vy[world.idx(45, y)] = y < 100 ? 1 : -1;
    }

    world.addLabel(135, 80, 'Pulsar');
    world.addLabel(195, 80, 'White Dwarf');
    world.addLabel(65, 42, 'Gravity Slingshot Comets');
    return true;
  }

  if (presetId === 'biodome') {
    world.setMode('space');
    const glass = id('glass');
    const dirt = id('dirt');
    const water = id('water');
    const plant = id('plant');
    const glowFlora = id('glow_flora');
    const heater = id('heater');
    const wire = id('copper');

    fillBox(world, 80, 55, 250, 57, glass);
    fillBox(world, 80, 55, 82, 155, glass);
    fillBox(world, 248, 55, 250, 155, glass);
    fillBox(world, 80, 153, 250, 155, glass);

    fillBox(world, 83, 138, 247, 152, dirt);
    fillBox(world, 145, 138, 185, 148, water);
    fillBox(world, 86, 132, 92, 136, heater);
    fillBox(world, 238, 132, 244, 136, heater);
    for (let x = 93; x <= 105; x++) world.setCell(x, 134, wire);
    world.machines.addMachine(world, 'cpu', 106, 133, { rule: 'temp < 20', dir: 2 });

    for (let y = 58; y < 153; y++) {
      for (let x = 83; x < 248; x++) {
        world.heat[world.idx(x, y)] = 22;
      }
    }

    for (let x = 105; x <= 135; x += 10) {
      world.setCell(x, 137, plant);
      world.state[world.idx(x, 137)] = 6;
    }
    for (let x = 195; x <= 225; x += 10) {
      world.setCell(x, 137, glowFlora);
    }
    world.critters.spawn('bee', 165, 95, { energy: 130 });
    world.critters.spawn('ant', 120, 135, { energy: 130 });

    world.critters.spawn('tardigrade', 50, 100, { energy: 120 });
    world.critters.spawn('tardigrade', 280, 100, { energy: 120 });

    world.addLabel(165, 44, 'Orbital Bio-Dome (-200C Vacuum)');
    world.addLabel(45, 86, 'Tardigrade');
    return true;
  }

  if (presetId === 'slingshotring') {
    world.setMode('space');
    const bh = id('blackhole');
    const wh = id('whitehole');
    const sand = id('sand');
    const iron = id('iron');
    const water = id('water');

    world.setCell(165, 100, bh);
    world.setCell(95, 100, wh);
    world.setCell(235, 100, wh);

    for (let k = 0; k < 24; k++) {
      const x = 135 + k * 3;
      world.setCell(x, 45, k % 4 === 0 ? iron : k % 3 === 0 ? water : sand);
      world.vx[world.idx(x, 45)] = 2.4;
      world.vy[world.idx(x, 45)] = 0.2;
      world.setCell(x, 155, k % 4 === 0 ? iron : sand);
      world.vx[world.idx(x, 155)] = -2.4;
      world.vy[world.idx(x, 155)] = -0.2;
    }

    world.addLabel(165, 84, 'Black Hole');
    world.addLabel(95, 84, 'White Hole');
    world.addLabel(235, 84, 'White Hole');
    return true;
  }

  if (presetId === 'terraformer') {
    world.setMode('space');
    world.gravity = 1;
    const wall = id('wall');
    const glass = id('glass');
    const dirt = id('dirt');
    const water = id('water');
    const co2 = id('co2');
    const plant = id('plant');
    const heater = id('heater');
    const wire = id('copper');
    const sw = id('switch');
    const door = id('door');

    fillBox(world, 50, 40, 280, 42, glass);
    fillBox(world, 50, 40, 52, 170, glass);
    fillBox(world, 278, 40, 280, 170, glass);
    fillBox(world, 50, 168, 280, 170, wall);

    fillBox(world, 53, 150, 277, 167, dirt);
    fillBox(world, 135, 50, 195, 72, glass);
    fillBox(world, 138, 53, 192, 68, water);
    fillBox(world, 158, 70, 172, 72, door);
    fillBox(world, 124, 59, 125, 61, sw);
    for (let x = 126; x <= 157; x++) world.setCell(x, 60, wire);

    fillBox(world, 60, 142, 68, 148, heater);
    fillBox(world, 262, 142, 270, 148, heater);
    fillBox(world, 100, 130, 135, 145, co2);
    for (let x = 90; x <= 240; x += 25) {
      world.setCell(x, 149, plant);
      world.state[world.idx(x, 149)] = 5;
    }

    world.critters.spawn('tardigrade', 150, 145, { energy: 120 });
    world.critters.spawn('tardigrade', 180, 145, { energy: 120 });
    world.addLabel(165, 30, 'Click Switch to Flood & Grow');
    return true;
  }

  if (presetId === 'cosmos_nebula') {
    world.setMode('cosmos');
    const hydrogen = id('hydrogen');
    const snow = id('snow');
    for (let dy = -12; dy <= 12; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        if (dx * dx + dy * dy <= 144) {
          world.setCell(145 + dx, 100 + dy, hydrogen);
          world.heat[world.idx(145 + dx, 100 + dy)] = -250;
        }
      }
    }
    fillBox(world, 182, 97, 188, 103, snow);
    world.addLabel(145, 76, 'Cold Nebula (-250C)');
    world.addLabel(185, 88, 'Ice Comet');
    return true;
  }

  if (presetId === 'cosmos_galaxy') {
    world.setMode('cosmos');
    const hydrogen = id('hydrogen');
    const dm = id('darkmatter');
    paintGalaxy(world, 165, 100, hydrogen, 28);
    for (let a = 0; a < 36; a++) {
      const ang = (a / 36) * Math.PI * 2;
      const r = 18 + (a % 3) * 8;
      const gx = Math.round(165 + Math.cos(ang) * r);
      const gy = Math.round(100 + Math.sin(ang) * r);
      if (world.inside(gx, gy) && world.grid[world.idx(gx, gy)] === 0) {
        world.setCell(gx, gy, dm);
      }
    }
    world.addLabel(165, 58, 'Spiral Galaxy + Dark Matter (toggle Fields view)');
    return true;
  }

  if (presetId === 'cosmos_big_bang') {
    world.setMode('cosmos');
    const qgp = id('qgp');
    const dm = id('darkmatter');
    for (let dy = -9; dy <= 9; dy++) {
      for (let dx = -9; dx <= 9; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > 9) continue;
        const x = 165 + dx;
        const y = 100 + dy;
        const mat = ((dx + dy) & 3) === 0 && d > 3 ? dm : qgp;
        world.setCell(x, y, mat);
        const idx = world.idx(x, y);
        world.heat[idx] = 4200;
        if (d > 0.5) {
          world.vx[idx] = (dx / d) * 1.8;
          world.vy[idx] = (dy / d) * 1.8;
        }
      }
    }
    world.addLabel(165, 76, 'Big Bang Singularity (QGP → H₂)');
    return true;
  }

  if (presetId === 'cosmos_hubble_race') {
    world.setMode('cosmos');
    world.physics.hubbleRate = 0.8;
    const hydrogen = id('hydrogen');
    const dm = id('darkmatter');
    paintGalaxy(world, 105, 100, hydrogen, 18);
    paintGalaxy(world, 225, 100, dm, 18);
    world.addLabel(105, 68, 'Baryonic Galaxy');
    world.addLabel(225, 68, 'Dark Matter Halo');
    return true;
  }

  if (presetId === 'collider') {
    world.setMode('em');
    const wall = id('wall');
    const mag = id('magnet');
    const iron = id('iron');
    const proton = id('proton');
    const electron = id('electron');

    fillBox(world, 40, 75, 290, 77, wall);
    fillBox(world, 40, 123, 290, 125, wall);
    for (let x = 55; x <= 215; x += 25) {
      fillBox(world, x, 79, x + 5, 83, mag);
      fillBox(world, x, 117, x + 5, 121, mag);
    }
    fillBox(world, 255, 92, 260, 108, iron);
    for (let k = 0; k < 12; k++) {
      const px = 55 + k * 4;
      world.setCell(px, 100, proton);
      world.vx[world.idx(px, 100)] = 3.2;
      world.setCell(px, 95, electron);
      world.vx[world.idx(px, 95)] = 2.4;
    }
    world.addLabel(130, 66, 'Synchrotron Collider (EM Mode)');
    world.addLabel(258, 84, 'Iron Target');
    return true;
  }

  if (presetId === 'type_ia_binary') {
    world.setMode('space');
    const helium = id('helium');
    const hydrogen = id('hydrogen');
    const wd = id('whitedwarf');
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > 36) continue;
        const x = 115 + dx;
        const y = 100 + dy;
        world.setCell(x, y, d2 <= 9 ? helium : hydrogen);
        world.heat[world.idx(x, y)] = d2 <= 9 ? 1320 : 650;
      }
    }
    fillBox(world, 200, 98, 204, 102, wd);
    world.addLabel(115, 80, 'Red Giant');
    world.addLabel(202, 86, 'White Dwarf (Type Ia)');
    return true;
  }

  if (presetId === 'dyson_swarm') {
    world.setMode('space');
    const hydrogen = id('hydrogen');
    const gen = id('generator');
    const wire = id('copper');
    const lamp = id('lamp');
    const mirror = id('mirror');
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        if (dx * dx + dy * dy <= 36) {
          world.setCell(165 + dx, 100 + dy, hydrogen);
          world.heat[world.idx(165 + dx, 100 + dy)] = 650;
        }
      }
    }
    for (const [gx, gy] of [[150, 100], [180, 100], [165, 85], [165, 115]]) {
      world.setCell(gx, gy, gen);
      world.heat[world.idx(gx, gy)] = 220;
      world.setCell(gx + (gx < 165 ? -1 : 1), gy, wire);
      world.setCell(gx + (gx < 165 ? -2 : 2), gy, lamp);
    }
    fillBox(world, 225, 92, 226, 108, mirror);
    world.addLabel(165, 72, 'Dyson Swarm Collectors');
    world.addLabel(226, 84, 'Solar Sail');
    return true;
  }

  if (presetId === 'bec_tunneling') {
    world.setMode('cosmos');
    const wall = id('wall');
    const helium = id('helium');
    const electron = id('electron');
    fillBox(world, 70, 70, 130, 72, wall);
    fillBox(world, 70, 70, 72, 135, wall);
    fillBox(world, 128, 70, 130, 135, wall);
    fillBox(world, 70, 133, 130, 135, wall);
    fillBox(world, 76, 118, 124, 131, helium);
    for (let y = 118; y <= 131; y++) {
      for (let x = 76; x <= 124; x++) {
        world.heat[world.idx(x, y)] = -270;
      }
    }
    for (let y = 70; y <= 135; y++) world.setCell(210, y, wall);
    for (let k = 0; k < 16; k++) {
      world.setCell(208, 84 + k * 2, electron);
    }
    world.addLabel(100, 60, 'Cryo BEC Superfluid (-270C)');
    world.addLabel(210, 60, '1px Quantum Tunneling Wall');
    return true;
  }

  if (presetId === 'quasar_wormhole') {
    world.setMode('space');
    const bh = id('blackhole');
    const sand = id('sand');
    const portal = id('portal');
    const laser = id('laser');
    const mirror = id('mirror');

    world.setCell(110, 100, bh);
    for (let dy = -8; dy <= 8; dy++) {
      for (let dx = -8; dx <= 8; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 >= 9 && d2 <= 64 && ((dx + dy) & 1) === 0) {
          world.setCell(110 + dx, 100 + dy, sand);
        }
      }
    }
    world.setCell(175, 100, laser, 0, 0);
    world.setCell(210, 100, portal);
    world.setCell(250, 65, portal);
    fillBox(world, 285, 62, 286, 72, mirror);
    world.addLabel(110, 74, 'Feeding Quasar');
    world.addLabel(230, 52, 'Wormhole Laser Bridge');
    return true;
  }

  if (presetId === 'planet_core') {
    world.setMode('space');
    const iron = id('iron');
    const sand = id('sand');
    const stone = id('stone');
    const snow = id('snow');
    const bh = id('blackhole');

    // Molten proto-planet differentiating Iron inward
    for (let dy = -9; dy <= 9; dy++) {
      for (let dx = -9; dx <= 9; dx++) {
        if (dx * dx + dy * dy > 81) continue;
        const x = 115 + dx;
        const y = 100 + dy;
        const isIron = ((dx * 3 + dy * 5) & 3) === 0;
        world.setCell(x, y, isIron ? iron : (dx & 1 ? sand : stone));
        world.heat[world.idx(x, y)] = 1100;
      }
    }
    // Tidal-heated Snow moon orbiting 9px from Black Hole
    world.setCell(225, 100, bh);
    fillBox(world, 233, 98, 237, 102, snow);
    for (let y = 98; y <= 102; y++) {
      for (let x = 233; x <= 237; x++) world.heat[world.idx(x, y)] = -120;
    }
    world.addLabel(115, 76, 'Differentiating Planet (Fe → Core)');
    world.addLabel(232, 82, 'Tidal-Heated Moon');
    return true;
  }

  if (presetId === 'quark_strangelet') {
    world.setMode('space');
    const quark = id('quark');
    const electron = id('electron');
    const strange = id('strangematter');
    const sand = id('sand');
    const stone = id('stone');
    const wall = id('wall');

    for (let k = 0; k < 24; k++) {
      const qx = 85 + (k % 6) * 2;
      const qy = 94 + Math.floor(k / 6) * 2;
      world.setCell(qx, qy, quark);
      if (k % 3 === 0) world.setCell(qx + 14, qy, electron);
    }
    fillBox(world, 190, 75, 250, 77, wall);
    fillBox(world, 190, 123, 250, 125, wall);
    fillBox(world, 190, 75, 192, 125, wall);
    fillBox(world, 248, 75, 250, 125, wall);
    fillBox(world, 205, 92, 235, 108, sand);
    fillBox(world, 215, 96, 225, 104, stone);
    world.setCell(220, 100, strange);
    world.addLabel(95, 76, 'Quark Confinement → H₂');
    world.addLabel(220, 65, 'Shielded Strangelet');
    return true;
  }

  if (presetId === 'monopole_cyclotron') {
    world.setMode('em');
    const mag = id('magnet');
    const monopole = id('monopole');
    const proton = id('proton');
    const wall = id('wall');

    fillBox(world, 80, 60, 250, 62, wall);
    fillBox(world, 80, 138, 250, 140, wall);
    for (let x = 95; x <= 235; x += 28) {
      fillBox(world, x, 66, x + 5, 70, mag);
      fillBox(world, x, 130, x + 5, 134, mag);
    }
    for (let k = 0; k < 10; k++) {
      world.setCell(110 + k * 10, 100, monopole);
      world.setCell(112 + k * 10, 100, proton);
    }
    world.addLabel(165, 50, 'Magnetic Monopole Cyclotron (EM Mode)');
    return true;
  }

  return false;
}
