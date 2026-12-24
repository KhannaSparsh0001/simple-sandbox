/**
 * Curated preset scenes showcasing thermal, fluid, organic, electrical, and mechanical systems.
 */

export const PRESETS = [
  { id: 'volcano', category: 'physics', label: 'Volcano & Ocean', description: 'Lava overflows onto Sand (fusing into Glass) and meets Water/Snow to form Stone and Steam.' },
  { id: 'density', category: 'physics', label: 'Density Tower', description: 'Mercury, Water, Oil, and Alcohol separate by density while Sand, Salt, and Leaves settle.' },
  { id: 'factory', category: 'circuits', label: 'Factory & Logic Door', description: 'Conveyor feeds Sand onto a Pressure Plate, pulsing a Door to loop Sand through Portals.' },
  { id: 'acidlab', category: 'physics', label: 'Acid & Spark Lab', description: 'Acid corrodes a Metal barrier to mix Oil and Hydrogen above a Timer-triggered spark.' },
  { id: 'terrarium', category: 'biosphere', label: 'Living Terrarium', description: 'Self-sustaining Dirt, Seeds, Plants, Algae, Mushrooms, and reproducing Ants, Worms & Fish.' },
  { id: 'portals', category: 'space', label: 'Portal & Magnet Chaos', description: 'Paired Portals, a Magnet pulling Iron, a Fan blowing Leaves, and a Black Hole core.' },
  { id: 'circuits', category: 'circuits', label: 'Electrical Circuits', description: 'Three circuits: Switch+Piston+Door, Generator+Thermal Sensor, and Timer+Hydrogen Spark.' },
  { id: 'logic', category: 'circuits', label: 'Logic Clock & Lamps', description: 'Switch + NOT Gate inverter and a Timer pulsing a bank of Lamps.' },
  { id: 'antcolony', category: 'biosphere', label: 'Ant Colony & Caves', description: 'Underground Dirt & Clay tunnels with foraging Ants, burrowing Worms, and Seeds.' },
  { id: 'space', category: 'space', label: 'Zero-G Space Station', description: 'Zero-G floating Water spheres, Plasma, Hydrogen, Fireflies, Portals, and a Black Hole.' },
  { id: 'fireworks', category: 'circuits', label: 'Fireworks & Chain Reaction', description: 'Laser beam (through Glass) and Timer+Copper fuse detonate Gunpowder & Explosive chambers.' },
  { id: 'watercycle', category: 'physics', label: 'Closed-Loop Water Cycle', description: 'Heater boils Water into persistent Steam, Cooler condenses it back into rain.' },
  { id: 'sorter', category: 'circuits', label: 'Magnetic Ore Sorter', description: 'Conveyor carries Sand & Salt into Water while Magnet lifts loose Iron & Steel.' },
  { id: 'reactor', category: 'circuits', label: 'Radioactive Reactor', description: 'Radioactive core heats Water to Steam (cooled by Cooler) with a >60C SCRAM Snow valve.' },
  { id: 'allcircuits', category: 'circuits', label: 'Full Logic & Power Lab', description: 'Showcases Generator, Battery, Switch, NOT, AND, Delay, Mercury bus, Sensor, Piston & Door.' },
  { id: 'terrain', category: 'biosphere', label: 'Procedural Terrain', description: 'Procedurally generated hills, underground caves, ore veins, lakes, trees, and critters.' },
  { id: 'accretion', category: 'space', label: 'Proto-Planet Accretion', description: 'Space Mode: self-gravity pulls a dispersed Sand, Iron, Snow, and Hydrogen cloud into molten proto-planets.' },
  { id: 'pulsar', category: 'space', label: 'Pulsar & Magnetar', description: 'Space Mode: spinning Neutron Star sweeps Plasma pulsar jets, heats an accretion ring, and orbits a White Dwarf.' },
  { id: 'kilonova', category: 'space', label: 'Kilonova & Gravitational Lensing', description: 'Space Mode: binary Neutron Stars merge into a Black Hole while a Laser bends near the massive core.' },
  { id: 'maglev', category: 'physics', label: 'Superconductor & EM Lab', description: 'EM Mode: cryocooled Copper levitates above Magnets, coils induce across air gaps, and Water electrolyzes.' },
  { id: 'opticsfission', category: 'circuits', label: 'Optics, Fission & CPU Lab', description: 'Mirror-bounced Laser, Water-moderated Neutron fission, and a programmable CPU Block controlling a Door.' },
  { id: 'exotic', category: 'physics', label: 'Exotic Matter & Shockwaves', description: 'Pressure Mode: Crystal growth, shear-hardening Oobleck, floating Wood raft, and Antimatter annihilation.' },
  { id: 'evolution', category: 'biosphere', label: 'Evolving Critter Biome', description: 'Continuous CritterAgents forage, reproduce, and mutate 16-bit genomes near Radioactive ore + CPU gate.' },
  { id: 'tidal', category: 'space', label: 'Roche Limit & Tidal Disruption', description: 'Space Mode: Black Hole shreds an orbiting Stone, Sand, and Snow moon into a glowing accretion spiral.' },
  { id: 'stellarlife', category: 'space', label: 'Stellar Collapse & Supernova', description: 'Space Mode: superheated Hydrogen/Helium/Iron core fuses and collapses into a Neutron Star supernova.' },
  { id: 'binary', category: 'space', label: 'Binary Star & Gravity Slingshot', description: 'Space Mode: Neutron Star + White Dwarf binary with accreting Hydrogen fuel and slingshotting comets.' },
  { id: 'terrarium_v4', category: 'biosphere', label: 'Closed-Loop Terrarium', description: 'Sealed Glass dome with Dirt, Water, CO2, Plants, Mushrooms, Ants, Bees, and Frogs cycling O2/nutrients.' },
  { id: 'oasis', category: 'biosphere', label: 'Desert Oasis & Cactus', description: 'Sand dunes with an underground Water spring, spiky Cactus flora, Ants, and burrowing Worms.' },
  { id: 'reef', category: 'biosphere', label: 'Coral Reef Thermal Stress', description: 'Underwater Coral & Algae oxygenating Fish; flip the Switch or heat >45C to observe coral bleaching.' },
  { id: 'biodome', category: 'space', label: 'Orbital Bio-Dome (Space)', description: 'Space Mode: pressurized Glass habitat in -200C vacuum with CPU thermostat, Glow Flora, and outer Tardigrades.' },
  { id: 'evolution_lab', category: 'biosphere', label: 'Radiation Evolution Lab', description: 'CritterAgents forage inside a Glass lab; open the Door to expose them to Radioactive genome mutations.' },
  { id: 'junglecave', category: 'biosphere', label: 'Hanging Vine & Glow Cave', description: 'Underground cavern with hanging Vines, bioluminescent Glow Flora, Slime Mold, Spider Webs, and Fireflies.' },
  { id: 'slingshotring', category: 'space', label: 'White Hole & Black Hole Arena', description: 'Space Mode: central Black Hole flanked by repulsive White Holes bending orbiting Sand & Iron streams.' },
  { id: 'beehive', category: 'biosphere', label: 'Pollinator Meadow & Hive', description: 'Wood hive with Bees pollinating Plants, dripping Honey, and Frogs/Spiders around a meadow pond.' },
  { id: 'terraformer', category: 'space', label: 'Automated Mars Terraformer', description: 'Space Mode: CPU/Sensor-driven airlock melts Ice/Water onto Dirt to spark Plant growth & wake Tardigrades.' },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
      // Underground cave pockets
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

    // Fill lakes below waterLevel
    if (surfaceY > waterLevel) {
      for (let y = waterLevel; y < surfaceY; y++) {
        if (y === waterLevel + 6 && rng() < 0.08) world.setCell(x, y, fish, 180);
        else if (y === surfaceY - 1 && rng() < 0.18) world.setCell(x, y, algae);
        else world.setCell(x, y, water);
      }
    } else if (x > 8 && x < world.width - 8) {
      // Trees & grass on dry hills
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
  world.gravity = 1;
  const meta = PRESETS.find((p) => p.id === presetId);
  if (meta?.description) world.notes = meta.description;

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
    world.addLabel(90, 86, 'Conveyor');
    world.addLabel(140, 86, 'Plate');
    world.addLabel(201, 86, 'Logic Door');
    world.addLabel(200, 158, 'Portal Loop');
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

    // Outer floor
    fillBox(world, 0, 194, 329, 199, wall);

    // 1. Timer -> Copper bus -> Switch (ON) -> Piston + Conveyor + Pressure Plate -> Door (Water gate)
    world.setCell(20, 65, timer);
    fillBox(world, 21, 65, 45, 65, copper);
    world.setCell(46, 65, sw, 0, 128);
    fillBox(world, 47, 65, 65, 65, copper);
    fillBox(world, 66, 64, 70, 66, piston);
    fillBox(world, 66, 56, 70, 62, sand);
    // Conveyor catches pushed sand and feeds pressure plate
    fillBox(world, 72, 68, 125, 70, conveyor);
    world.setCell(128, 69, plate);
    fillBox(world, 129, 69, 160, 69, iron);
    // Water tank gated by powered door
    fillBox(world, 148, 25, 150, 68, wall);
    fillBox(world, 174, 25, 176, 68, wall);
    fillBox(world, 151, 68, 173, 70, door);
    fillBox(world, 151, 35, 173, 66, water);

    // 2. Generator -> Branching Copper/Steel Grid -> Thermal Sensor -> Lower Sand Gate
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

    // 3. Timer -> Copper -> Spark Gap inside Hydrogen + Oil Glass Chamber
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

  if (presetId === 'terrain') {
    return generateProceduralTerrain(world);
  }

  if (presetId === 'logic') {
    const sw = id('switch');
    const copper = id('copper');
    const notGate = id('not_gate');
    const timer = id('timer');
    const lamp = id('lamp');
    const wall = id('wall');

    fillBox(world, 20, 175, 309, 179, wall);
    // Switch + NOT gate chain driving lamps
    world.setCell(40, 60, sw, 0, 128);
    fillBox(world, 41, 60, 60, 60, copper);
    world.setCell(61, 60, notGate);
    fillBox(world, 62, 60, 110, 60, copper);
    for (let x = 75; x <= 105; x += 10) fillBox(world, x, 56, x + 2, 58, lamp);

    // Timer pulsing a bank of lamps
    world.setCell(40, 110, timer);
    fillBox(world, 41, 110, 260, 110, copper);
    for (let x = 60; x <= 250; x += 15) fillBox(world, x, 105, x + 3, 108, lamp);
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
    // Carve underground ant tunnels
    fillBox(world, 50, 110, 260, 118, 0);
    fillBox(world, 120, 118, 130, 150, 0);
    fillBox(world, 90, 148, 220, 156, 0);
    // Surface pond & food
    fillBox(world, 250, 82, 310, 94, water);
    fillBox(world, 20, 91, 90, 94, seed);
    fillBox(world, 100, 90, 150, 94, leaf);
    fillBox(world, 160, 144, 185, 147, mushroom);
    for (let x = 60; x <= 240; x += 12) world.setCell(x, 114, ant, 180);
    for (let x = 40; x <= 240; x += 25) world.setCell(x, 170, worm, 180);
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
    // Glass blast shields & staged payload chambers
    fillBox(world, 90, 120, 140, 193, glass);
    fillBox(world, 95, 130, 135, 188, 0);
    fillBox(world, 98, 160, 132, 188, gunpowder);
    fillBox(world, 102, 135, 128, 155, hydrogen);

    fillBox(world, 180, 100, 250, 193, glass);
    fillBox(world, 185, 110, 245, 188, 0);
    fillBox(world, 188, 155, 242, 188, explosive);
    fillBox(world, 195, 120, 235, 150, oil);

    // Laser shoots through glass into gunpowder; timer+copper detonates explosive
    world.setCell(30, 165, laser);
    world.setCell(155, 160, timer);
    fillBox(world, 156, 160, 187, 160, copper);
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
    // Hopper with sand + salt (no static metal plug)
    fillBox(world, 30, 30, 32, 85, wall);
    fillBox(world, 70, 30, 72, 85, wall);
    fillBox(world, 34, 42, 68, 62, sand);
    fillBox(world, 34, 63, 68, 82, salt);
    // Loose iron & steel nuggets positioned above conveyor for magnet pull
    fillBox(world, 95, 96, 102, 100, iron);
    fillBox(world, 132, 96, 138, 100, steel);
    // Main conveyor + overhead magnet + water basin right under conveyor drop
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

    // Containment shell
    fillBox(world, 70, 24, 260, 28, brick);
    fillBox(world, 70, 178, 260, 184, brick);
    fillBox(world, 70, 24, 74, 184, wall);
    fillBox(world, 256, 24, 260, 184, wall);
    fillBox(world, 75, 40, 77, 170, glass);
    fillBox(world, 253, 40, 255, 170, glass);

    // Overhead condenser & coolant pool
    fillBox(world, 95, 29, 235, 33, cooler);
    fillBox(world, 80, 125, 250, 177, water);
    fillBox(world, 88, 150, 92, 150, pump);
    fillBox(world, 238, 150, 242, 150, pump);

    // Radioactive fuel rods + copper/steel heat-exchanger fins
    for (let rx = 135; rx <= 195; rx += 15) {
      fillBox(world, rx, 138, rx + 4, 168, radioactive);
      fillBox(world, rx + 6, 134, rx + 8, 170, copper);
    }
    fillBox(world, 130, 171, 202, 173, steel);

    // Emergency SCRAM: thermal sensor -> copper wire -> warning lamps + overhead snow/water door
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

    // 1. Generator -> Switch -> NOT Gate -> Lamp
    world.setCell(20, 35, gen);
    fillBox(world, 21, 35, 34, 35, copper);
    world.setCell(35, 35, sw, 0, 0); // Switch OFF -> NOT Gate outputs ON
    fillBox(world, 36, 35, 48, 35, copper);
    world.setCell(49, 35, notGate);
    fillBox(world, 50, 35, 65, 35, iron);
    fillBox(world, 66, 33, 69, 36, lamp);

    // 2. Dual Switch + AND Gate -> Delay -> Piston + Conveyor + Plate -> Door + Water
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

    // 3. Liquid Mercury bus + Heater + Thermal Sensor -> Lamp Bank
    fillBox(world, 30, 108, 115, 112, glass);
    fillBox(world, 32, 109, 113, 111, mercury);
    world.setCell(34, 107, heater);
    world.setCell(40, 107, sensor);
    fillBox(world, 41, 107, 110, 107, copper);
    for (let x = 55; x <= 105; x += 12) fillBox(world, x, 102, x + 3, 105, lamp);

    // 4. Timer -> Copper -> Electricity Spark in Hydrogen Glass Chamber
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

    // Small hot hydrogen proto-star core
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

    // Central spinning Neutron Star / Magnetar
    world.setCell(cx, cy, ns);
    world.heat[world.idx(cx, cy)] = 1900;

    // Companion White Dwarf
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        world.setCell(cx + 55 + dx, cy - 22 + dy, wd);
      }
    }

    // Orbiting accretion ring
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

    // 1. Superconductor levitation above Magnet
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

    // 2. Coil-to-coil EM induction across air gap
    world.setCell(120, 80, gen);
    fillBox(world, 121, 80, 150, 80, copper);
    fillBox(world, 152, 80, 185, 80, copper);
    fillBox(world, 186, 78, 190, 82, lamp);

    // 3. Water electrolysis cell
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

  if (presetId === 'opticsfission') {
    const laser = id('laser');
    const mirror = id('mirror');
    const wall = id('wall');
    const water = id('water');
    const rad = id('radioactive');
    const glass = id('glass');
    const copper = id('copper');
    const door = id('door');

    // 1. Mirror-reflected Laser
    world.setCell(25, 60, laser);
    world.setCell(110, 60, mirror);
    world.setCell(111, 59, mirror);
    world.setCell(110, 25, wall);

    // 2. Water-moderated Radioactive Fission Reactor + CPU-controlled Door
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

    // 1. Crystal growth & floating Wood raft in Water
    fillBox(world, 20, 120, 22, 175, wall);
    fillBox(world, 100, 120, 102, 175, wall);
    fillBox(world, 20, 175, 102, 178, wall);
    fillBox(world, 23, 142, 99, 174, water);
    fillBox(world, 23, 165, 32, 174, crystal);
    fillBox(world, 55, 138, 72, 141, wood);

    // 2. Oobleck impact basin
    fillBox(world, 125, 135, 127, 175, wall);
    fillBox(world, 195, 135, 197, 175, wall);
    fillBox(world, 125, 175, 197, 178, wall);
    fillBox(world, 128, 152, 194, 174, oobleck);
    fillBox(world, 152, 55, 168, 70, sand);

    // 3. Antimatter annihilation chamber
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

  if (presetId === 'tidal') {
    world.setMode('space');
    const bh = id('blackhole');
    const stone = id('stone');
    const sand = id('sand');
    const snow = id('snow');
    const cx = 165;
    const cy = 100;

    // Central Black Hole
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        world.setCell(cx + dx, cy + dy, bh);
      }
    }

    // Close rocky/icy moon inside tidal radius + outer debris ring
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

    // Layered dying giant star: Iron core -> Helium shell -> Hydrogen envelope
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

    // Binary pair: Neutron Star + White Dwarf
    world.setCell(135, 100, ns);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        world.setCell(195 + dx, 100 + dy, wd);
      }
    }

    // Hydrogen donor stream between White Dwarf and Neutron Star
    fillBox(world, 152, 97, 180, 103, hydrogen);

    // High-speed slingshot comets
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

  if (presetId === 'terrarium_v4') {
    const glass = id('glass');
    const dirt = id('dirt');
    const water = id('water');
    const co2 = id('co2');
    const plant = id('plant');
    const mushroom = id('mushroom');
    const wood = id('wood');
    const seed = id('seed');

    // Sealed glass dome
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
    // Oasis basin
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

  if (presetId === 'biodome') {
    world.setMode('space');
    const glass = id('glass');
    const dirt = id('dirt');
    const water = id('water');
    const plant = id('plant');
    const glowFlora = id('glow_flora');
    const heater = id('heater');
    const wire = id('copper');

    // Orbital glass habitat dome in -200C vacuum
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

    // Warm interior to 22C at T=0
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

    // Outer vacuum Tardigrades (dormant until warmed in water)
    world.critters.spawn('tardigrade', 50, 100, { energy: 120 });
    world.critters.spawn('tardigrade', 280, 100, { energy: 120 });

    world.addLabel(165, 44, 'Orbital Bio-Dome (-200C Vacuum)');
    world.addLabel(45, 86, 'Tardigrade');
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

    // Dividing wall with controllable Door
    fillBox(world, 185, 54, 188, 125, wall);
    fillBox(world, 185, 126, 188, 164, door);
    world.setCell(186, 48, sw);
    for (let y = 49; y <= 55; y++) world.setCell(186, y, wire);

    // Left: lush habitat; Right: Radioactive chamber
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

    // Wood beehive structure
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

    // Outer sealed terraforming dome
    fillBox(world, 50, 40, 280, 42, glass);
    fillBox(world, 50, 40, 52, 170, glass);
    fillBox(world, 278, 40, 280, 170, glass);
    fillBox(world, 50, 168, 280, 170, wall);

    fillBox(world, 53, 150, 277, 167, dirt);
    // Upper ice/water reservoir gated by Switch + Door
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

  return false;
}
