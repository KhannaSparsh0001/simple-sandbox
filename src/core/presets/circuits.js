import { fillBox } from './helpers.js';

export function loadCircuitsPreset(world, presetId, id) {
  if (presetId === 'factory') {
    const wall = id('wall');
    const sand = id('sand');
    const conveyor = id('conveyor');
    const plate = id('pressure_plate');
    const copper = id('copper');
    const door = id('door');
    const portal = id('portal');

    fillBox(world, 45, 25, 47, 75, wall);
    fillBox(world, 75, 25, 77, 75, wall);
    fillBox(world, 49, 25, 73, 62, sand);
    fillBox(world, 45, 92, 135, 94, conveyor);
    world.setCell(140, 93, plate);
    fillBox(world, 141, 93, 199, 93, copper);
    fillBox(world, 185, 50, 187, 92, wall);
    fillBox(world, 215, 50, 217, 92, wall);
    fillBox(world, 188, 92, 214, 94, door);
    fillBox(world, 190, 48, 212, 85, sand);
    fillBox(world, 195, 165, 205, 168, portal);
    fillBox(world, 56, 15, 66, 18, portal);
    fillBox(world, 180, 175, 225, 178, wall);
    world.addLabel(90, 86, 'Conveyor');
    world.addLabel(140, 86, 'Plate');
    world.addLabel(201, 86, 'Logic Door');
    world.addLabel(200, 158, 'Portal Loop');
    return true;
  }

  if (presetId === 'circuits') {
    const wall = id('wall');
    const glass = id('glass');
    const copper = id('copper');
    const iron = id('iron');
    const steel = id('steel');
    const timer = id('timer');
    const generator = id('generator');
    const sw = id('switch');
    const plate = id('pressure_plate');
    const sensor = id('sensor');
    const door = id('door');
    const piston = id('piston');
    const conveyor = id('conveyor');
    const sand = id('sand');
    const water = id('water');
    const heater = id('heater');
    const hydrogen = id('hydrogen');
    const oil = id('oil');
    const elec = id('electricity');

    fillBox(world, 0, 194, 329, 199, wall);

    world.setCell(20, 65, timer);
    fillBox(world, 21, 65, 45, 65, copper);
    world.setCell(46, 65, sw, 0, 128);
    fillBox(world, 47, 65, 65, 65, copper);
    fillBox(world, 66, 64, 70, 66, piston);
    fillBox(world, 66, 56, 70, 62, sand);
    fillBox(world, 72, 68, 125, 70, conveyor);
    world.setCell(128, 69, plate);
    fillBox(world, 129, 69, 160, 69, iron);
    fillBox(world, 148, 25, 150, 68, wall);
    fillBox(world, 174, 25, 176, 68, wall);
    fillBox(world, 151, 68, 173, 70, door);
    fillBox(world, 151, 35, 173, 66, water);

    world.setCell(40, 140, generator);
    fillBox(world, 41, 140, 95, 140, copper);
    fillBox(world, 70, 115, 70, 165, steel);
    fillBox(world, 96, 138, 100, 142, heater);
    world.setCell(102, 140, sensor);
    fillBox(world, 103, 140, 145, 140, copper);
    fillBox(world, 140, 105, 142, 139, wall);
    fillBox(world, 165, 105, 167, 139, wall);
    fillBox(world, 143, 139, 164, 141, door);
    fillBox(world, 143, 112, 164, 137, sand);

    fillBox(world, 210, 80, 212, 175, glass);
    fillBox(world, 295, 80, 297, 175, glass);
    fillBox(world, 210, 175, 297, 178, wall);
    fillBox(world, 213, 155, 294, 173, oil);
    fillBox(world, 220, 110, 286, 145, hydrogen);
    world.setCell(195, 130, timer);
    fillBox(world, 196, 130, 225, 130, copper);
    world.setCell(226, 130, elec, 3);
    return true;
  }

  if (presetId === 'logic') {
    const sw = id('switch');
    const copper = id('copper');
    const notGate = id('not_gate');
    const timer = id('timer');
    const lamp = id('lamp');
    const wall = id('wall');

    fillBox(world, 20, 175, 309, 179, wall);
    world.setCell(40, 60, sw, 0, 128);
    fillBox(world, 41, 60, 60, 60, copper);
    world.setCell(61, 60, notGate);
    fillBox(world, 62, 60, 110, 60, copper);
    for (let x = 75; x <= 105; x += 10) fillBox(world, x, 56, x + 2, 58, lamp);

    world.setCell(40, 110, timer);
    fillBox(world, 41, 110, 260, 110, copper);
    for (let x = 60; x <= 250; x += 15) fillBox(world, x, 105, x + 3, 108, lamp);
    return true;
  }

  if (presetId === 'fireworks') {
    const wall = id('wall');
    const glass = id('glass');
    const laser = id('laser');
    const copper = id('copper');
    const timer = id('timer');
    const gunpowder = id('gunpowder');
    const explosive = id('explosive');
    const oil = id('oil');
    const hydrogen = id('hydrogen');

    fillBox(world, 0, 194, 329, 199, wall);
    fillBox(world, 90, 120, 140, 193, glass);
    fillBox(world, 95, 130, 135, 188, 0);
    fillBox(world, 98, 160, 132, 188, gunpowder);
    fillBox(world, 102, 135, 128, 155, hydrogen);

    fillBox(world, 180, 100, 250, 193, glass);
    fillBox(world, 185, 110, 245, 188, 0);
    fillBox(world, 188, 155, 242, 188, explosive);
    fillBox(world, 195, 120, 235, 150, oil);

    world.setCell(30, 165, laser);
    world.setCell(155, 160, timer);
    fillBox(world, 156, 160, 187, 160, copper);
    return true;
  }

  if (presetId === 'sorter') {
    const wall = id('wall');
    const conveyor = id('conveyor');
    const magnet = id('magnet');
    const sand = id('sand');
    const iron = id('iron');
    const steel = id('steel');
    const salt = id('salt');
    const water = id('water');

    fillBox(world, 0, 194, 329, 199, wall);
    fillBox(world, 30, 30, 32, 85, wall);
    fillBox(world, 70, 30, 72, 85, wall);
    fillBox(world, 34, 42, 68, 62, sand);
    fillBox(world, 34, 63, 68, 82, salt);
    fillBox(world, 95, 96, 102, 100, iron);
    fillBox(world, 132, 96, 138, 100, steel);
    fillBox(world, 30, 102, 180, 104, conveyor);
    fillBox(world, 115, 84, 130, 88, magnet);
    fillBox(world, 175, 160, 225, 193, water);
    fillBox(world, 170, 155, 173, 193, wall);
    fillBox(world, 227, 155, 230, 193, wall);
    return true;
  }

  if (presetId === 'reactor') {
    const wall = id('wall');
    const brick = id('brick');
    const glass = id('glass');
    const radioactive = id('radioactive');
    const copper = id('copper');
    const steel = id('steel');
    const water = id('water');
    const snow = id('snow');
    const cooler = id('cooler');
    const sensor = id('sensor');
    const door = id('door');
    const lamp = id('lamp');
    const pump = id('pump');

    fillBox(world, 70, 24, 260, 28, brick);
    fillBox(world, 70, 178, 260, 184, brick);
    fillBox(world, 70, 24, 74, 184, wall);
    fillBox(world, 256, 24, 260, 184, wall);
    fillBox(world, 75, 40, 77, 170, glass);
    fillBox(world, 253, 40, 255, 170, glass);

    fillBox(world, 95, 29, 235, 33, cooler);
    fillBox(world, 80, 125, 250, 177, water);
    fillBox(world, 88, 150, 92, 150, pump);
    fillBox(world, 238, 150, 242, 150, pump);

    for (let rx = 135; rx <= 195; rx += 15) {
      fillBox(world, rx, 138, rx + 4, 168, radioactive);
      fillBox(world, rx + 6, 134, rx + 8, 170, copper);
    }
    fillBox(world, 130, 171, 202, 173, steel);

    world.setCell(126, 136, sensor);
    fillBox(world, 52, 136, 125, 136, copper);
    fillBox(world, 52, 95, 52, 135, copper);
    for (let ly = 96; ly <= 116; ly += 8) fillBox(world, 45, ly, 49, ly + 3, lamp);

    fillBox(world, 125, 65, 139, 65, copper);
    fillBox(world, 138, 42, 140, 64, wall);
    fillBox(world, 190, 42, 192, 64, wall);
    fillBox(world, 141, 65, 189, 67, door);
    fillBox(world, 141, 44, 189, 63, snow);
    world.addLabel(165, 132, 'Radioactive Core');
    world.addLabel(165, 22, 'Steam Condenser');
    world.addLabel(165, 52, 'SCRAM Snow');
    world.addLabel(47, 88, 'Overheat Alarm');
    return true;
  }

  if (presetId === 'allcircuits') {
    const wall = id('wall');
    const glass = id('glass');
    const copper = id('copper');
    const iron = id('iron');
    const steel = id('steel');
    const mercury = id('mercury');
    const gen = id('generator');
    const bat = id('battery');
    const sw = id('switch');
    const notGate = id('not_gate');
    const andGate = id('and_gate');
    const delay = id('delay');
    const lamp = id('lamp');
    const plate = id('pressure_plate');
    const sensor = id('sensor');
    const timer = id('timer');
    const door = id('door');
    const piston = id('piston');
    const conveyor = id('conveyor');
    const heater = id('heater');
    const sand = id('sand');
    const water = id('water');
    const elec = id('electricity');
    const hydrogen = id('hydrogen');

    fillBox(world, 0, 194, 329, 199, wall);

    world.setCell(20, 35, gen);
    fillBox(world, 21, 35, 34, 35, copper);
    world.setCell(35, 35, sw, 0, 0);
    fillBox(world, 36, 35, 48, 35, copper);
    world.setCell(49, 35, notGate);
    fillBox(world, 50, 35, 65, 35, iron);
    fillBox(world, 66, 33, 69, 36, lamp);

    world.setCell(110, 26, sw, 0, 128);
    fillBox(world, 110, 27, 110, 34, copper);
    world.setCell(110, 44, bat);
    fillBox(world, 110, 36, 110, 43, steel);
    world.setCell(110, 35, andGate);
    fillBox(world, 111, 35, 122, 35, copper);
    world.setCell(123, 35, delay);
    fillBox(world, 124, 35, 140, 35, copper);
    fillBox(world, 141, 34, 144, 36, piston);
    fillBox(world, 141, 27, 144, 32, sand);
    fillBox(world, 146, 38, 190, 40, conveyor);
    world.setCell(193, 39, plate);
    fillBox(world, 194, 39, 215, 39, copper);
    fillBox(world, 212, 12, 214, 38, wall);
    fillBox(world, 236, 12, 238, 38, wall);
    fillBox(world, 215, 38, 235, 40, door);
    fillBox(world, 215, 18, 235, 36, water);

    fillBox(world, 30, 108, 115, 112, glass);
    fillBox(world, 32, 109, 113, 111, mercury);
    world.setCell(34, 107, heater);
    world.setCell(40, 107, sensor);
    fillBox(world, 41, 107, 110, 107, copper);
    for (let x = 55; x <= 105; x += 12) fillBox(world, x, 102, x + 3, 105, lamp);

    fillBox(world, 165, 110, 167, 175, glass);
    fillBox(world, 245, 110, 247, 175, glass);
    fillBox(world, 165, 175, 247, 178, wall);
    fillBox(world, 175, 130, 235, 160, hydrogen);
    world.setCell(145, 145, timer);
    fillBox(world, 146, 145, 180, 145, copper);
    world.setCell(181, 145, elec, 3);
    world.addLabel(49, 26, '1. Switch + NOT Gate');
    world.addLabel(123, 24, '2. AND + Delay -> Door');
    world.addLabel(72, 95, '3. Mercury + Sensor');
    world.addLabel(205, 104, '4. Timer Spark');
    return true;
  }

  if (presetId === 'opticsfission') {
    const laser = id('laser');
    const mirror = id('mirror');
    const wall = id('wall');
    const water = id('water');
    const rad = id('radioactive');
    const glass = id('glass');
    const copper = id('copper');

    world.setCell(25, 60, laser);
    world.setCell(110, 60, mirror);
    world.setCell(111, 59, mirror);
    world.setCell(110, 25, wall);

    fillBox(world, 155, 70, 157, 155, wall);
    fillBox(world, 255, 70, 257, 155, wall);
    fillBox(world, 155, 155, 257, 158, wall);
    fillBox(world, 165, 110, 245, 154, water);
    fillBox(world, 185, 125, 195, 145, rad);
    fillBox(world, 215, 125, 225, 145, rad);
    fillBox(world, 158, 70, 164, 72, glass);

    world.machines.addMachine(world, 'cpu', 150, 124, { dir: 2, rule: 'temp > 80' });
    fillBox(world, 130, 124, 149, 124, copper);
    world.machines.addMachine(world, 'door', 124, 118, { width: 2, height: 6 });

    world.addLabel(70, 48, 'Mirror Laser Optics');
    world.addLabel(206, 62, 'Neutron Fission Core');
    world.addLabel(138, 112, 'CPU Temp Gate');
    return true;
  }

  return false;
}
