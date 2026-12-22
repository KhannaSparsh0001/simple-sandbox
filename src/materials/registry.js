/**
 * Central material registry mapping numeric IDs (1..255) to MaterialDef metadata
 * and precomputed RGB color lookup entries for fast canvas rendering.
 */

export const AMBIENT_TEMP = 20;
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
    const defaultDensity = cls === 'gas' ? 10 : cls === 'liquid' ? 95 : cls === 'powder' ? 150 : 200;
    return this.register({
      id,
      key: spec.key ?? `custom_${id}`,
      name: spec.name,
      category: 'special',
      color: spec.color,
      class: cls,
      density: spec.density ?? defaultDensity,
      flammability: spec.flammability ?? 0,
      conductivity: spec.conductivity ?? 0,
      thermalConductivity: spec.thermalConductivity ?? 0.08,
      viscosity: spec.viscosity ?? (cls === 'liquid' ? 4 : 0),
      phaseChange: spec.phaseChange ?? null,
      isCustom: true,
    });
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
