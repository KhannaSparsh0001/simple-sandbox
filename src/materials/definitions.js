import { MaterialRegistry } from './registry.js';

/**
 * Built-in material definitions for SPARSH Material Playground.
 * Order matches the original palette IDs (1..56) for save compatibility.
 */
export const BUILTIN_MATERIALS = [
  // Solids & terrain
  { key: 'sand', name: 'Sand', color: '#d9b45b', category: 'solids', class: 'powder', density: 160 },
  { key: 'dirt', name: 'Dirt', color: '#795438', category: 'solids', class: 'powder', density: 150 },
  { key: 'gravel', name: 'Gravel', color: '#96918a', category: 'solids', class: 'powder', density: 180 },
  { key: 'stone', name: 'Stone', color: '#858d98', category: 'solids', class: 'solid', density: 250 },
  { key: 'clay', name: 'Clay', color: '#b96e53', category: 'solids', class: 'powder', density: 165 },
  { key: 'brick', name: 'Brick', color: '#a94f42', category: 'solids', class: 'solid', density: 230 },
  { key: 'concrete', name: 'Concrete', color: '#a0a2a5', category: 'solids', class: 'solid', density: 240 },
  { key: 'glass', name: 'Glass', color: '#8bd8df', category: 'solids', class: 'solid', density: 220 },
  { key: 'wood', name: 'Wood', color: '#98633e', category: 'solids', class: 'solid', density: 110, flammability: 0.09, phaseChange: { igniteTemp: 100 } },
  { key: 'metal', name: 'Metal', color: '#9aa9b8', category: 'solids', class: 'solid', density: 300, conductivity: 1 },
  { key: 'copper', name: 'Copper', color: '#bd744c', category: 'solids', class: 'solid', density: 310, conductivity: 1 },
  { key: 'iron', name: 'Iron', color: '#788795', category: 'solids', class: 'solid', density: 305, conductivity: 1 },
  { key: 'steel', name: 'Steel', color: '#c0cbd5', category: 'solids', class: 'solid', density: 315, conductivity: 1 },
  { key: 'rubber', name: 'Rubber', color: '#353d49', category: 'solids', class: 'solid', density: 130 },
  { key: 'plastic', name: 'Plastic', color: '#c46bc2', category: 'solids', class: 'solid', density: 125, flammability: 0.09 },
  { key: 'snow', name: 'Snow', color: '#e3f2ff', category: 'solids', class: 'powder', density: 85, phaseChange: { meltTemp: 2, meltInto: 'water' } },
  { key: 'ash', name: 'Ash', color: '#77777d', category: 'solids', class: 'powder', density: 90 },
  { key: 'salt', name: 'Salt', color: '#eee9d8', category: 'solids', class: 'powder', density: 155 },

  // Liquids
  { key: 'water', name: 'Water', color: '#398ee8', category: 'liquids', class: 'liquid', density: 100, phaseChange: { freezeTemp: -5, freezeInto: 'snow', boilTemp: 100, boilInto: 'steam' } },
  { key: 'oil', name: 'Oil', color: '#b7a33d', category: 'liquids', class: 'liquid', density: 80, flammability: 0.09 },
  { key: 'lava', name: 'Lava', color: '#f05b25', category: 'liquids', class: 'liquid', density: 220 },
  { key: 'acid', name: 'Acid', color: '#9bd34b', category: 'liquids', class: 'liquid', density: 105 },
  { key: 'mercury', name: 'Mercury', color: '#b7c4cc', category: 'liquids', class: 'liquid', density: 290, conductivity: 1 },
  { key: 'alcohol', name: 'Alcohol', color: '#a9d9ed', category: 'liquids', class: 'liquid', density: 78, flammability: 0.09 },

  // Gases
  { key: 'smoke', name: 'Smoke', color: '#737d89', category: 'gases', class: 'gas', density: 10 },
  { key: 'steam', name: 'Steam', color: '#c5d0d8', category: 'gases', class: 'gas', density: 8 },
  { key: 'oxygen', name: 'Oxygen', color: '#8ec5ff', category: 'gases', class: 'gas', density: 12 },
  { key: 'hydrogen', name: 'Hydrogen', color: '#e8b4e8', category: 'gases', class: 'gas', density: 2 },
  { key: 'co2', name: 'CO₂', color: '#858b92', category: 'gases', class: 'gas', density: 18 },
  { key: 'toxic', name: 'Toxic gas', color: '#a1c84c', category: 'gases', class: 'gas', density: 15 },
  { key: 'fog', name: 'Fog', color: '#9ba8b8', category: 'gases', class: 'gas', density: 14 },

  // Organic
  { key: 'plant', name: 'Plant', color: '#55ae62', category: 'organic', class: 'plant', density: 105, flammability: 0.09 },
  { key: 'seed', name: 'Seed', color: '#a6a94b', category: 'organic', class: 'powder', density: 115, flammability: 0.09 },
  { key: 'leaf', name: 'Leaf', color: '#64b85c', category: 'organic', class: 'powder', density: 70, flammability: 0.09 },
  { key: 'mushroom', name: 'Mushroom', color: '#d78bba', category: 'organic', class: 'plant', density: 105, flammability: 0.09 },
  { key: 'algae', name: 'Algae', color: '#368b67', category: 'organic', class: 'plant', density: 95 },

  // Reactive & energy
  { key: 'fire', name: 'Fire', color: '#ff7438', category: 'reactive', class: 'energy', density: 5 },
  { key: 'electricity', name: 'Electricity', color: '#f4e76b', category: 'reactive', class: 'energy', density: 1 },
  { key: 'plasma', name: 'Plasma', color: '#bb7bff', category: 'reactive', class: 'energy', density: 2 },
  { key: 'gunpowder', name: 'Gunpowder', color: '#665d58', category: 'reactive', class: 'powder', density: 145, flammability: 0.09 },
  { key: 'explosive', name: 'Explosive', color: '#d94b42', category: 'reactive', class: 'solid', density: 200 },
  { key: 'radioactive', name: 'Radioactive', color: '#9ad64b', category: 'reactive', class: 'solid', density: 280 },

  // Special tools
  { key: 'wall', name: 'Wall', color: '#566171', category: 'special', class: 'tool', density: 999 },
  { key: 'heater', name: 'Heater', color: '#ef7545', category: 'special', class: 'tool', density: 999 },
  { key: 'cooler', name: 'Cooler', color: '#62b9ed', category: 'special', class: 'tool', density: 999 },
  { key: 'fan', name: 'Fan', color: '#8ab7c9', category: 'special', class: 'tool', density: 999 },
  { key: 'generator', name: 'Generator', color: '#e9c65d', category: 'special', class: 'tool', density: 999 },
  { key: 'battery', name: 'Battery', color: '#8dcf78', category: 'special', class: 'tool', density: 999 },
  { key: 'laser', name: 'Laser', color: '#e86a8b', category: 'special', class: 'tool', density: 999 },
  { key: 'magnet', name: 'Magnet', color: '#d56c86', category: 'special', class: 'tool', density: 999 },
  { key: 'sponge', name: 'Sponge', color: '#e2c76d', category: 'special', class: 'solid', density: 90 },
  { key: 'pump', name: 'Pump', color: '#6ea6d8', category: 'special', class: 'tool', density: 999 },
  { key: 'blackhole', name: 'Black hole', color: '#5d4a88', category: 'special', class: 'tool', density: 999 },
  { key: 'void', name: 'Void', color: '#17131f', category: 'special', class: 'tool', density: 999 },
  { key: 'portal', name: 'Portal', color: '#9c79e8', category: 'special', class: 'tool', density: 999 },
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
