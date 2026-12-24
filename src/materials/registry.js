/**
 * Central material registry mapping numeric IDs (1..255) to MaterialDef metadata
 * and precomputed RGB color lookup entries for fast canvas rendering.
 */

export const AMBIENT_TEMP = 20;
export const MIN_TEMP = -270;
export const MAX_TEMP = 10000;
export const EMPTY_ID = 0;
export const ERASER_ID = -1;
export const MAX_MATERIAL_ID = 255;

export class MaterialRegistry {
  constructor() {
    this.byId = new Map();
    this.byKey = new Map();
    this.ordered = [];
    this.customMaterials = [];
    this.colorRGB = new Uint8Array(256 * 3);
    this.nextCustomId = 1;
    this._setColorRGB(EMPTY_ID, '#0b0e12');
  }

  _setColorRGB(id, hex) {
    const v = parseInt(hex.slice(1), 16);
    const o = id * 3;
    this.colorRGB[o] = (v >> 16) & 255;
    this.colorRGB[o + 1] = (v >> 8) & 255;
    this.colorRGB[o + 2] = v & 255;
  }

  /**
   * Register a built-in material definition.
   * @param {object} def
   * @returns {object}
   */
  register(def) {
    const id = def.id ?? this.nextCustomId;
    if (id < 1 || id > MAX_MATERIAL_ID) {
      throw new RangeError(`Material ID out of range (1..255): ${id}`);
    }
    if (this.byId.has(id)) {
      throw new Error(`Duplicate material ID: ${id}`);
    }
    const normalized = {
      id,
      key: def.key,
      name: def.name,
      category: def.category,
      color: def.color,
      class: def.class,
      density: def.density ?? 100,
      flammability: def.flammability ?? 0,
      conductivity: def.conductivity ?? 0,
      thermalConductivity: def.thermalConductivity ?? 0.08,
      viscosity: def.viscosity ?? 0,
      phaseChange: def.phaseChange ?? null,
      habitat: def.habitat ?? null,
      diet: def.diet ?? null,
      genome: def.genome ?? null,
      isCustom: Boolean(def.isCustom),
    };
    this.byId.set(id, normalized);
    this.byKey.set(normalized.key, normalized);
    this.ordered.push(normalized);
    this._setColorRGB(id, normalized.color);
    if (id >= this.nextCustomId) {
      this.nextCustomId = id + 1;
    }
    if (normalized.isCustom) {
      this.customMaterials.push({
        id: normalized.id,
        key: normalized.key,
        name: normalized.name,
        color: normalized.color,
        class: normalized.class,
        density: normalized.density,
        flammability: normalized.flammability,
        conductivity: normalized.conductivity,
        thermalConductivity: normalized.thermalConductivity,
        viscosity: normalized.viscosity,
        phaseChange: normalized.phaseChange,
        habitat: normalized.habitat,
        diet: normalized.diet,
        genome: normalized.genome,
      });
    }
    return normalized;
  }

  /**
   * Register a user-created custom material.
   * @param {object} spec
   * @returns {object}
   */
  registerCustom(spec) {
    const id = spec.id ?? this.nextCustomId;
    if (this.byId.has(id)) {
      return this.byId.get(id);
    }
    if (id > MAX_MATERIAL_ID) {
      throw new RangeError('Maximum custom material limit reached.');
    }
    const cls = spec.class ?? 'solid';
    const defaultDensity = cls === 'gas' ? 10 : cls === 'liquid' ? 95 : cls === 'powder' ? 150 : cls === 'critter' ? 110 : 200;
    return this.register({
      id,
      key: spec.key ?? `custom_${id}`,
      name: spec.name,
      category: spec.category ?? (cls === 'critter' ? 'critters' : 'special'),
      color: spec.color,
      class: cls,
      density: spec.density ?? defaultDensity,
      flammability: spec.flammability ?? 0,
      conductivity: spec.conductivity ?? 0,
      thermalConductivity: spec.thermalConductivity ?? 0.08,
      viscosity: spec.viscosity ?? (cls === 'liquid' ? 4 : 0),
      phaseChange: spec.phaseChange ?? null,
      habitat: cls === 'critter' ? (spec.habitat ?? 'land') : null,
      diet: cls === 'critter' ? (spec.diet ?? 'herbivore') : null,
      genome: cls === 'critter' ? (spec.genome ?? null) : null,
      isCustom: true,
    });
  }

  updateCustom(id, spec) {
    const existing = this.byId.get(id);
    if (!existing || !existing.isCustom) return null;
    const cls = spec.class ?? existing.class;
    existing.name = spec.name ?? existing.name;
    existing.color = spec.color ?? existing.color;
    existing.class = cls;
    existing.density = spec.density ?? existing.density;
    existing.flammability = spec.flammability ?? 0;
    existing.conductivity = spec.conductivity ?? 0;
    existing.thermalConductivity = spec.thermalConductivity ?? existing.thermalConductivity;
    existing.viscosity = cls === 'liquid' ? (spec.viscosity ?? existing.viscosity) : 0;
    existing.phaseChange = spec.phaseChange ?? null;
    existing.habitat = cls === 'critter' ? (spec.habitat ?? existing.habitat ?? 'land') : null;
    existing.diet = cls === 'critter' ? (spec.diet ?? existing.diet ?? 'herbivore') : null;
    existing.genome = cls === 'critter' ? (spec.genome ?? existing.genome ?? null) : null;
    this._setColorRGB(id, existing.color);

    const cm = this.customMaterials.find((c) => c.id === id);
    if (cm) {
      Object.assign(cm, {
        name: existing.name,
        color: existing.color,
        class: existing.class,
        density: existing.density,
        flammability: existing.flammability,
        conductivity: existing.conductivity,
        thermalConductivity: existing.thermalConductivity,
        viscosity: existing.viscosity,
        phaseChange: existing.phaseChange,
        habitat: existing.habitat,
        diet: existing.diet,
        genome: existing.genome,
      });
    }
    return existing;
  }

  removeCustom(id) {
    const existing = this.byId.get(id);
    if (!existing || !existing.isCustom) return false;
    this.byId.delete(id);
    this.byKey.delete(existing.key);
    this.ordered = this.ordered.filter((m) => m.id !== id);
    this.customMaterials = this.customMaterials.filter((c) => c.id !== id);
    this._setColorRGB(id, '#0b0e12');
    return true;
  }

  get(id) {
    return this.byId.get(id);
  }

  idOf(key) {
    return this.byKey.get(key)?.id ?? EMPTY_ID;
  }

  has(id) {
    return id === EMPTY_ID || this.byId.has(id);
  }
}
