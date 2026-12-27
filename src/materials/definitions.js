import { MaterialRegistry } from './registry.js';

/**
 * Built-in material definitions for Simple Sandbox.
 * Order matches the original palette IDs (1..56) for save compatibility.
 */
export const BUILTIN_MATERIALS = [
  // Solids & terrain
  { key: 'sand', name: 'Sand', color: '#d9b45b', category: 'solids', class: 'powder', density: 160, thermalConductivity: 0.08, phaseChange: { meltTemp: 480, meltInto: 'glass' } },
  { key: 'dirt', name: 'Dirt', color: '#795438', category: 'solids', class: 'powder', density: 150, thermalConductivity: 0.08 },
  { key: 'gravel', name: 'Gravel', color: '#96918a', category: 'solids', class: 'powder', density: 180, thermalConductivity: 0.1 },
  { key: 'stone', name: 'Stone', color: '#858d98', category: 'solids', class: 'solid', density: 250, thermalConductivity: 0.14 },
  { key: 'clay', name: 'Clay', color: '#b96e53', category: 'solids', class: 'powder', density: 165, thermalConductivity: 0.1 },
  { key: 'brick', name: 'Brick', color: '#a94f42', category: 'solids', class: 'solid', density: 230, thermalConductivity: 0.12 },
  { key: 'concrete', name: 'Concrete', color: '#a0a2a5', category: 'solids', class: 'solid', density: 240, thermalConductivity: 0.14 },
  { key: 'glass', name: 'Glass', color: '#8bd8df', category: 'solids', class: 'solid', density: 220, thermalConductivity: 0.06 },
  { key: 'mirror', name: 'Mirror', color: '#dbeafe', category: 'solids', class: 'solid', density: 260, thermalConductivity: 0.35 },
  { key: 'crystal', name: 'Crystal', color: '#67e8f9', category: 'solids', class: 'solid', density: 230, thermalConductivity: 0.25 },
  { key: 'wood', name: 'Wood', color: '#98633e', category: 'solids', class: 'solid', density: 110, flammability: 0.09, thermalConductivity: 0.04, phaseChange: { igniteTemp: 150 } },
  { key: 'metal', name: 'Metal', color: '#9aa9b8', category: 'solids', class: 'solid', density: 300, conductivity: 1, thermalConductivity: 0.45 },
  { key: 'copper', name: 'Copper', color: '#bd744c', category: 'solids', class: 'solid', density: 310, conductivity: 1, thermalConductivity: 0.6 },
  { key: 'iron', name: 'Iron', color: '#788795', category: 'solids', class: 'solid', density: 305, conductivity: 1, thermalConductivity: 0.45 },
  { key: 'steel', name: 'Steel', color: '#c0cbd5', category: 'solids', class: 'solid', density: 315, conductivity: 1, thermalConductivity: 0.42 },
  { key: 'rubber', name: 'Rubber', color: '#353d49', category: 'solids', class: 'solid', density: 130, thermalConductivity: 0.02 },
  { key: 'plastic', name: 'Plastic', color: '#c46bc2', category: 'solids', class: 'solid', density: 125, flammability: 0.09, thermalConductivity: 0.03, phaseChange: { meltTemp: 165, meltInto: 'oil' } },
  { key: 'snow', name: 'Snow', color: '#e3f2ff', category: 'solids', class: 'powder', density: 85, thermalConductivity: 0.05, phaseChange: { meltTemp: 2, meltInto: 'water' } },
  { key: 'ash', name: 'Ash', color: '#77777d', category: 'solids', class: 'powder', density: 90, thermalConductivity: 0.04 },
  { key: 'salt', name: 'Salt', color: '#eee9d8', category: 'solids', class: 'powder', density: 155, thermalConductivity: 0.08 },

  // Liquids
  { key: 'water', name: 'Water', color: '#398ee8', category: 'liquids', class: 'liquid', density: 100, viscosity: 4, thermalConductivity: 0.16, phaseChange: { freezeTemp: -5, freezeInto: 'snow', boilTemp: 100, boilInto: 'steam' } },
  { key: 'oil', name: 'Oil', color: '#b7a33d', category: 'liquids', class: 'liquid', density: 80, viscosity: 3, flammability: 0.22, thermalConductivity: 0.08, phaseChange: { igniteTemp: 180 } },
  { key: 'lava', name: 'Lava', color: '#f05b25', category: 'liquids', class: 'liquid', density: 220, viscosity: 1, thermalConductivity: 0.25, phaseChange: { freezeTemp: 350, freezeInto: 'stone' } },
  { key: 'acid', name: 'Acid', color: '#9bd34b', category: 'liquids', class: 'liquid', density: 105, viscosity: 4, thermalConductivity: 0.15 },
  { key: 'oobleck', name: 'Oobleck', color: '#f5d0fe', category: 'liquids', class: 'liquid', density: 135, viscosity: 2, thermalConductivity: 0.1 },
  { key: 'mercury', name: 'Mercury', color: '#b7c4cc', category: 'liquids', class: 'liquid', density: 290, viscosity: 5, conductivity: 1, thermalConductivity: 0.35 },
  { key: 'alcohol', name: 'Alcohol', color: '#a9d9ed', category: 'liquids', class: 'liquid', density: 78, viscosity: 5, flammability: 0.35, thermalConductivity: 0.1, phaseChange: { igniteTemp: 110 } },

  // Gases
  { key: 'smoke', name: 'Smoke', color: '#737d89', category: 'gases', class: 'gas', density: 10 },
  { key: 'steam', name: 'Steam', color: '#c5d0d8', category: 'gases', class: 'gas', density: 8, phaseChange: { freezeTemp: 85, freezeInto: 'water' } },
  { key: 'oxygen', name: 'Oxygen', color: '#8ec5ff', category: 'gases', class: 'gas', density: 12 },
  { key: 'hydrogen', name: 'Hydrogen', color: '#e8b4e8', category: 'gases', class: 'gas', density: 2, flammability: 0.5 },
  { key: 'helium', name: 'Helium', color: '#ffe0a3', category: 'gases', class: 'gas', density: 4, thermalConductivity: 0.25 },
  { key: 'co2', name: 'CO₂', color: '#858b92', category: 'gases', class: 'gas', density: 18 },
  { key: 'toxic', name: 'Toxic gas', color: '#a1c84c', category: 'gases', class: 'gas', density: 15 },
  { key: 'fog', name: 'Fog', color: '#9ba8b8', category: 'gases', class: 'gas', density: 14 },
  { key: 'cloud', name: 'Cloud', color: '#cbd5e1', category: 'gases', class: 'gas', density: 6 },

  // Organic
  { key: 'plant', name: 'Plant', color: '#55ae62', category: 'organic', class: 'plant', density: 105, flammability: 0.09 },
  { key: 'seed', name: 'Seed', color: '#a6a94b', category: 'organic', class: 'powder', density: 115, flammability: 0.09 },
  { key: 'leaf', name: 'Leaf', color: '#64b85c', category: 'organic', class: 'powder', density: 70, flammability: 0.09 },
  { key: 'mushroom', name: 'Mushroom', color: '#d78bba', category: 'organic', class: 'plant', density: 105, flammability: 0.09 },
  { key: 'algae', name: 'Algae', color: '#368b67', category: 'organic', class: 'plant', density: 95 },
  { key: 'vine', name: 'Vine', color: '#2f9e59', category: 'organic', class: 'plant', density: 120, flammability: 0.04 },
  { key: 'cactus', name: 'Cactus', color: '#45a352', category: 'organic', class: 'plant', density: 140, flammability: 0.015 },
  { key: 'glow_flora', name: 'Glow Flora', color: '#38f2b5', category: 'organic', class: 'plant', density: 120, flammability: 0.03, emissive: true },
  { key: 'coral', name: 'Coral', color: '#fb7185', category: 'organic', class: 'plant', density: 160 },
  { key: 'slime_mold', name: 'Slime Mold', color: '#eab308', category: 'organic', class: 'plant', density: 110, flammability: 0.05 },
  { key: 'web', name: 'Web', color: '#e2e8f0', category: 'organic', class: 'solid', density: 40, flammability: 0.25 },
  { key: 'honey', name: 'Honey', color: '#f59e0b', category: 'organic', class: 'liquid', density: 120, viscosity: 10 },

  // Reactive & energy
  { key: 'fire', name: 'Fire', color: '#ff7438', category: 'reactive', class: 'energy', density: 5 },
  { key: 'electricity', name: 'Electricity', color: '#f4e76b', category: 'reactive', class: 'energy', density: 1 },
  { key: 'plasma', name: 'Plasma', color: '#bb7bff', category: 'reactive', class: 'energy', density: 2 },
  { key: 'gunpowder', name: 'Gunpowder', color: '#665d58', category: 'reactive', class: 'powder', density: 145, flammability: 0.09 },
  { key: 'explosive', name: 'Explosive', color: '#d94b42', category: 'reactive', class: 'solid', density: 200 },
  { key: 'radioactive', name: 'Radioactive', color: '#9ad64b', category: 'reactive', class: 'solid', density: 280 },
  { key: 'neutron', name: 'Neutron', color: '#a5f3fc', category: 'reactive', class: 'energy', density: 1, emissive: true },
  { key: 'antimatter', name: 'Antimatter', color: '#f43f5e', category: 'reactive', class: 'energy', density: 1, emissive: true },

  // Tools & Machines
  { key: 'wall', name: 'Wall', color: '#566171', category: 'special', class: 'tool', density: 999 },
  { key: 'heater', name: 'Heater', color: '#ef7545', category: 'special', class: 'tool', density: 999 },
  { key: 'cooler', name: 'Cooler', color: '#62b9ed', category: 'special', class: 'tool', density: 999 },
  { key: 'fan', name: 'Fan', color: '#8ab7c9', category: 'special', class: 'tool', density: 999 },
  { key: 'laser', name: 'Laser', color: '#e86a8b', category: 'special', class: 'tool', density: 999 },
  { key: 'magnet', name: 'Magnet', color: '#d56c86', category: 'special', class: 'tool', density: 999 },
  { key: 'sponge', name: 'Sponge', color: '#e2c76d', category: 'special', class: 'solid', density: 90 },
  { key: 'pump', name: 'Pump', color: '#6ea6d8', category: 'special', class: 'tool', density: 999 },
  { key: 'conveyor', name: 'Conveyor', color: '#6b7888', category: 'special', class: 'tool', density: 999 },
  { key: 'piston', name: 'Piston', color: '#9ab0c4', category: 'special', class: 'tool', density: 999, conductivity: 1 },

  // Logic & Circuits
  { key: 'generator', name: 'Generator', color: '#e9c65d', category: 'circuits', class: 'tool', density: 999 },
  { key: 'battery', name: 'Battery', color: '#8dcf78', category: 'circuits', class: 'tool', density: 999 },
  { key: 'switch', name: 'Switch', color: '#e6b84c', category: 'circuits', class: 'tool', density: 999, conductivity: 1 },
  { key: 'lamp', name: 'Lamp', color: '#706848', category: 'circuits', class: 'tool', density: 999, conductivity: 1 },
  { key: 'not_gate', name: 'NOT Gate', color: '#9b6bb5', category: 'circuits', class: 'tool', density: 999, conductivity: 0 },
  { key: 'and_gate', name: 'AND Gate', color: '#4d94b8', category: 'circuits', class: 'tool', density: 999, conductivity: 0 },
  { key: 'delay', name: 'Delay', color: '#c77c3c', category: 'circuits', class: 'tool', density: 999, conductivity: 1 },
  { key: 'cpu', name: 'CPU Block', color: '#38bdf8', category: 'circuits', class: 'tool', density: 999, conductivity: 1 },
  { key: 'pressure_plate', name: 'Plate', color: '#b59d6b', category: 'circuits', class: 'tool', density: 999 },
  { key: 'sensor', name: 'Sensor', color: '#5ec7b7', category: 'circuits', class: 'tool', density: 999 },
  { key: 'timer', name: 'Timer', color: '#d48b5c', category: 'circuits', class: 'tool', density: 999 },
  { key: 'door', name: 'Door', color: '#7a8a9e', category: 'circuits', class: 'tool', density: 999, conductivity: 1 },

  // Space & Cosmic
  { key: 'blackhole', name: 'Black hole', color: '#5d4a88', category: 'cosmic', class: 'tool', density: 999 },
  { key: 'whitehole', name: 'White Hole', color: '#fef08a', category: 'cosmic', class: 'tool', density: 999, emissive: true },
  { key: 'neutronstar', name: 'Neutron Star', color: '#7dd3fc', category: 'cosmic', class: 'solid', density: 8000, conductivity: 1, thermalConductivity: 0.95, emissive: true },
  { key: 'whitedwarf', name: 'White Dwarf', color: '#e0f2fe', category: 'cosmic', class: 'solid', density: 2500, thermalConductivity: 0.9, emissive: true },
  { key: 'void', name: 'Void', color: '#17131f', category: 'cosmic', class: 'tool', density: 999 },
  { key: 'portal', name: 'Portal', color: '#9c79e8', category: 'cosmic', class: 'tool', density: 999 },
  { key: 'darkmatter', name: 'Dark Matter', color: '#7c3aed', category: 'cosmic', class: 'energy', density: 1200, conductivity: 0, thermalConductivity: 0 },
  { key: 'qgp', name: 'QGP', color: '#fb7185', category: 'cosmic', class: 'energy', density: 180, thermalConductivity: 0.9, emissive: true },
  { key: 'proton', name: 'Proton (+)', color: '#f87171', category: 'cosmic', class: 'energy', density: 1836, conductivity: 1, thermalConductivity: 0.4, emissive: true },
  { key: 'electron', name: 'Electron (-)', color: '#38bdf8', category: 'cosmic', class: 'energy', density: 1, conductivity: 1, thermalConductivity: 0.4, emissive: true },
  { key: 'quark', name: 'Quark (u/d)', color: '#c084fc', category: 'cosmic', class: 'energy', density: 600, thermalConductivity: 0.5, emissive: true },
  { key: 'strangematter', name: 'Strange Matter', color: '#10b981', category: 'cosmic', class: 'solid', density: 9500, thermalConductivity: 0.8, emissive: true },
  { key: 'bec', name: 'BEC Superfluid', color: '#a5f3fc', category: 'cosmic', class: 'liquid', density: 40, thermalConductivity: 0.95, emissive: true },
  { key: 'monopole', name: 'Monopole (N)', color: '#f59e0b', category: 'cosmic', class: 'energy', density: 500, conductivity: 1, thermalConductivity: 0.2, emissive: true },

  // Critters
  { key: 'ant', name: 'Ant', color: '#c4523b', category: 'critters', class: 'critter', density: 120, thermalConductivity: 0.05 },
  { key: 'fish', name: 'Fish', color: '#f28c38', category: 'critters', class: 'critter', density: 102, thermalConductivity: 0.08 },
  { key: 'firefly', name: 'Firefly', color: '#d8f556', category: 'critters', class: 'critter', density: 20, thermalConductivity: 0.04 },
  { key: 'worm', name: 'Worm', color: '#d98899', category: 'critters', class: 'critter', density: 115, thermalConductivity: 0.05 },
  { key: 'frog', name: 'Frog', color: '#4ade80', category: 'critters', class: 'critter', density: 110, thermalConductivity: 0.06 },
  { key: 'bee', name: 'Bee', color: '#facc15', category: 'critters', class: 'critter', density: 20, thermalConductivity: 0.04 },
  { key: 'spider', name: 'Spider', color: '#475569', category: 'critters', class: 'critter', density: 95, thermalConductivity: 0.05 },
  { key: 'tardigrade', name: 'Tardigrade', color: '#a78bfa', category: 'critters', class: 'critter', density: 105, thermalConductivity: 0.03 },
];

/**
 * Create a MaterialRegistry pre-populated with all built-in materials.
 * @returns {MaterialRegistry}
 */
export function createDefaultRegistry() {
  const registry = new MaterialRegistry();
  BUILTIN_MATERIALS.forEach((def, index) => {
    registry.register({ ...def, id: index + 1 });
  });
  return registry;
}
