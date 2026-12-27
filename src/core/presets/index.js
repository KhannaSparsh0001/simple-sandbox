import { loadBiospherePreset } from './biosphere.js';
import { loadCircuitsPreset } from './circuits.js';
import { loadPhysicsPreset } from './physics.js';
import { loadSpacePreset } from './space.js';
import { generateProceduralTerrain } from './terrain.js';

/**
 * Curated preset scenes showcasing thermal, fluid, organic, electrical, cosmic, and mechanical systems.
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
  { id: 'cosmos_nebula', category: 'cosmos', label: 'Cold Nebula Ignition (Cosmos)', description: 'Cosmos Mode: -270C Hydrogen nebula collapses and self-ignites into a star, warming a nearby Ice comet.' },
  { id: 'cosmos_galaxy', category: 'cosmos', label: 'Spiral Galaxy + Dark Matter', description: 'Cosmos Mode: Rotating Keplerian spiral galaxy stabilized by an invisible Dark Matter halo (view in Fields).' },
  { id: 'cosmos_big_bang', category: 'cosmos', label: 'Big Bang → Cosmic Web', description: 'Cosmos Mode: Ultra-hot QGP singularity expands and cools into Hydrogen, Photons, and Dark Matter filaments.' },
  { id: 'cosmos_hubble_race', category: 'cosmos', label: 'Multiverse H₀ Expansion Race', description: 'Cosmos Mode: Twin galaxies under H₀ = 0.8 Dark Energy; compare against Space Mode in Split-Screen (◫).' },
  { id: 'collider', category: 'cosmos', label: 'Synchrotron Particle Collider', description: 'EM Mode: Magnet rings accelerate Protons into an Iron target, spraying QGP, Neutrons, and Photons.' },
  { id: 'type_ia_binary', category: 'space', label: 'Red Giant & Type Ia Binary', description: 'Space Mode: Hot Helium/Hydrogen Red Giant puffs fuel onto a White Dwarf companion toward Type Ia detonation.' },
  { id: 'dyson_swarm', category: 'space', label: 'Dyson Swarm & Solar Sail', description: 'Space Mode: Active star powers heated Dyson Generators/Lamps and accelerates a Mirror Solar Sail with Photons.' },
  { id: 'bec_tunneling', category: 'cosmos', label: 'BEC Superfluid & Tunneling', description: 'Cosmos Mode: Cryogenic Helium condenses into wall-climbing BEC while Electrons quantum-tunnel through Walls.' },
  { id: 'quasar_wormhole', category: 'space', label: 'Quasar Jets & Wormhole Optics', description: 'Space Mode: Feeding Black Hole fires polar Plasma/Photon quasar jets while Laser & Photons bridge paired Portals.' },
  { id: 'planet_core', category: 'space', label: 'Molten Planet & Tidal Moon', description: 'Space Mode: Molten Iron sinks through Sand/Stone to form a core while a Snow moon warms via Black Hole tidal heating.' },
  { id: 'quark_strangelet', category: 'cosmos', label: 'Quark Confinement & Strangelet', description: 'Space Mode: Free Quarks confine into Protons/Neutrons + Hydrogen, opposite a shielded Strange Matter asteroid.' },
  { id: 'monopole_cyclotron', category: 'cosmos', label: 'Magnetic Monopole Cyclotron', description: 'EM Mode: Magnet coils spiral Magnetic Monopoles along field lines, catalyzing Proton decay flashes.' },
  { id: 'swamp_web', category: 'biosphere', label: 'Midnight Swamp & Food Web', description: 'Bioluminescent swamp islands with hanging Vines, Algae ponds, Frogs hunting Fireflies, Spiders, and Fish.' },
  { id: 'tardigrade_tundra', category: 'biosphere', label: 'Tardigrade Cryo-Tundra', description: '-40°C frozen tundra with dormant Tardigrades flanking a heated Coral & Algae geothermal spring.' },
  { id: 'slime_labyrinth', category: 'biosphere', label: 'Slime Mold Nutrient Maze', description: 'Walled labyrinth where Slime Mold forages toward Seed clusters while avoiding Salt barriers.' },
  { id: 'rainforest_canopy', category: 'biosphere', label: 'Layered Rainforest Canopy', description: 'Tall Wood trunks, branching Leaf canopies, hanging Vines, Beehive, Bees, Spiders, Frogs, Ants, and a Fish river.' },
];

export { generateProceduralTerrain };

export function loadPreset(world, presetId) {
  const reg = world.registry;
  const id = (k) => reg.idOf(k);
  world.clear(true);
  world.gravity = 1;
  const meta = PRESETS.find((p) => p.id === presetId);
  if (meta?.description) world.notes = meta.description;

  if (presetId === 'terrain') {
    return generateProceduralTerrain(world);
  }

  return (
    loadPhysicsPreset(world, presetId, id) ||
    loadCircuitsPreset(world, presetId, id) ||
    loadSpacePreset(world, presetId, id) ||
    loadBiospherePreset(world, presetId, id)
  );
}
