import { AMBIENT_TEMP, EMPTY_ID, MAX_MATERIAL_ID } from '../materials/registry.js';

export const SAVE_FORMAT = 'simple-sandbox';
export const SAVE_VERSION = 2;

export function serializeWorld(world) {
  return {
    format: SAVE_FORMAT,
    version: SAVE_VERSION,
    width: world.width,
    height: world.height,
    grid: Array.from(world.grid),
    life: Array.from(world.life),
    state: Array.from(world.state),
    heat: Array.from(world.heat),
    customMaterials: world.registry.customMaterials.slice(),
  };
}

export function loadWorldData(world, data, onCustomMaterial = null) {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid world file.');
  }
  if (data.format !== undefined && data.format !== SAVE_FORMAT) {
    throw new Error('Unsupported world format.');
  }
  if (data.width !== world.width || data.height !== world.height) {
    throw new Error('World dimensions do not match this playground.');
  }
  if (!Array.isArray(data.grid) || data.grid.length !== world.size) {
    throw new Error('World grid data is invalid.');
  }

  const validCustomDefs = [];
  const allowedClasses = new Set(['solid', 'powder', 'liquid', 'gas']);
  if (Array.isArray(data.customMaterials)) {
    for (const cm of data.customMaterials) {
      if (
        cm &&
        Number.isInteger(cm.id) &&
        cm.id >= 1 &&
        cm.id <= MAX_MATERIAL_ID &&
        typeof cm.name === 'string' &&
        /^#[0-9a-fA-F]{6}$/.test(cm.color || '')
      ) {
        validCustomDefs.push({
          id: cm.id,
          key: typeof cm.key === 'string' ? cm.key : `custom_${cm.id}`,
          name: cm.name,
          color: cm.color,
          class: allowedClasses.has(cm.class) ? cm.class : 'solid',
          density: Number.isFinite(cm.density) ? cm.density : undefined,
          flammability: Number.isFinite(cm.flammability) ? cm.flammability : 0,
          conductivity: Number.isFinite(cm.conductivity) ? cm.conductivity : 0,
          thermalConductivity: Number.isFinite(cm.thermalConductivity) ? cm.thermalConductivity : 0.08,
          viscosity: Number.isFinite(cm.viscosity) ? cm.viscosity : 0,
          phaseChange: cm.phaseChange && typeof cm.phaseChange === 'object' ? cm.phaseChange : null,
        });
      }
    }
  }

  const loadedCustomIds = new Set(validCustomDefs.map((c) => c.id));
  const nextGrid = new Uint8Array(world.size);
  for (let i = 0; i < world.size; i++) {
    const v = data.grid[i];
    if (Number.isInteger(v) && (v === EMPTY_ID || world.registry.has(v) || loadedCustomIds.has(v))) {
      nextGrid[i] = v;
    } else {
      nextGrid[i] = EMPTY_ID;
    }
  }

  world.pushUndo();
  for (const cm of validCustomDefs) {
    if (!world.registry.byId.has(cm.id)) {
      const registered = world.registry.registerCustom(cm);
      if (onCustomMaterial) onCustomMaterial(registered);
    }
  }

  world.grid.set(nextGrid);
  if (Array.isArray(data.life) && data.life.length === world.size) {
    world.life.set(data.life);
  } else {
    world.life.fill(0);
  }
  if (Array.isArray(data.state) && data.state.length === world.size) {
    world.state.set(data.state);
  } else {
    world.state.fill(0);
  }
  if (Array.isArray(data.heat) && data.heat.length === world.size) {
    world.heat.set(data.heat);
  } else {
    world.heat.fill(AMBIENT_TEMP);
  }
}
