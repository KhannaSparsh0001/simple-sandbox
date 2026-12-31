import { AMBIENT_TEMP, EMPTY_ID, MAX_MATERIAL_ID } from '../materials/registry.js';

export const SAVE_FORMAT = 'simple-sandbox';
export const SAVE_VERSION = 3;
export const SAVE_VERSION_V4 = 4;

export function serializeEnvelope(engine) {
  return {
    format: SAVE_FORMAT,
    version: SAVE_VERSION_V4,
    engine: engine.id,
    state: engine.serialize(),
  };
}

export function parseEnvelope(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid world file.');
  }
  if (data.format !== undefined && data.format !== SAVE_FORMAT) {
    throw new Error('Unsupported world format.');
  }
  if (data.version === SAVE_VERSION_V4 && typeof data.engine === 'string' && data.state && typeof data.state === 'object') {
    return { engine: data.engine, state: data.state };
  }
  return { engine: 'sandbox', state: data };
}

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
    vx: Array.from(world.vx),
    vy: Array.from(world.vy),
    gravity: world.gravity,
    ambientTemp: world.ambientTemp,
    physics: { ...world.physics },
    notes: world.notes || '',
    labels: world.labels.slice(),
    machines: world.machines ? world.machines.serialize() : [],
    critters: world.critters ? world.critters.serialize() : [],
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
  const allowedClasses = new Set(['solid', 'powder', 'liquid', 'gas', 'critter']);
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
          habitat: typeof cm.habitat === 'string' ? cm.habitat : null,
          diet: typeof cm.diet === 'string' ? cm.diet : null,
          genome: Number.isInteger(cm.genome) ? cm.genome : null,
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
  if (Array.isArray(data.vx) && data.vx.length === world.size) {
    world.vx.set(data.vx);
  } else {
    world.vx.fill(0);
  }
  if (Array.isArray(data.vy) && data.vy.length === world.size) {
    world.vy.set(data.vy);
  } else {
    world.vy.fill(0);
  }
  world.rx.fill(0);
  world.ry.fill(0);
  if (data.physics && typeof data.physics === 'object') {
    Object.assign(world.physics, data.physics);
  }
  if (data.gravity === 1 || data.gravity === 0 || data.gravity === -1) world.gravity = data.gravity;
  if (Number.isFinite(data.ambientTemp)) world.ambientTemp = data.ambientTemp;
  world.notes = typeof data.notes === 'string' ? data.notes : '';
  world.labels = Array.isArray(data.labels)
    ? data.labels
      .filter((l) => l && Number.isInteger(l.x) && Number.isInteger(l.y) && typeof l.text === 'string')
      .map((l) => ({ x: l.x, y: l.y, text: l.text.slice(0, 32) }))
    : [];
  if (world.machines) {
    world.machines.deserialize(data.machines);
  }
  if (world.critters) {
    world.critters.deserialize(data.critters);
  }
}

function rleEncode(arr, mapFn = null) {
  const runs = [];
  if (!arr || arr.length === 0) return runs;
  let current = mapFn ? mapFn(arr[0]) : arr[0];
  let count = 1;
  for (let i = 1; i < arr.length; i++) {
    const val = mapFn ? mapFn(arr[i]) : arr[i];
    if (val === current) {
      count++;
    } else {
      runs.push(current, count);
      current = val;
      count = 1;
    }
  }
  runs.push(current, count);
  return runs;
}

function rleDecode(runs, size, fallback = 0) {
  const out = new Array(size).fill(fallback);
  if (!Array.isArray(runs)) return out;
  let ptr = 0;
  for (let i = 0; i + 1 < runs.length && ptr < size; i += 2) {
    const val = runs[i];
    const len = runs[i + 1];
    if (!Number.isInteger(len) || len < 1) continue;
    const end = Math.min(size, ptr + len);
    for (; ptr < end; ptr++) out[ptr] = val;
  }
  return out;
}

function hasNonZero(arr) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] !== 0) return true;
  }
  return false;
}

/**
 * Encode a world's grid (run-length encoded), fields, entities, and custom materials into a URL-safe base64 string.
 */
export function encodeWorldShareHash(world) {
  const payload = {
    v: SAVE_VERSION,
    w: world.width,
    h: world.height,
    g: world.gravity,
    a: world.ambientTemp,
    p: world.physics,
    n: world.notes || '',
    l: world.labels,
    r: rleEncode(world.grid),
    lf: rleEncode(world.life),
    st: rleEncode(world.state),
    ht: rleEncode(world.heat, (v) => Math.round(v)),
    m: world.machines ? world.machines.serialize() : [],
    cr: world.critters ? world.critters.serialize() : [],
    c: world.registry.customMaterials,
  };
  if (hasNonZero(world.vx)) payload.vxr = rleEncode(world.vx);
  if (hasNonZero(world.vy)) payload.vyr = rleEncode(world.vy);

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decode a URL-safe base64 share string and apply it to a World instance.
 */
export function decodeWorldShareHash(world, token, onCustomMaterial = null) {
  const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const data = JSON.parse(new TextDecoder().decode(bytes));

  if (!data || data.w !== world.width || data.h !== world.height || !Array.isArray(data.r)) {
    throw new Error('Invalid share link data.');
  }

  const expanded = rleDecode(data.r, world.size, EMPTY_ID);
  const life = Array.isArray(data.lf) ? rleDecode(data.lf, world.size, 0) : undefined;
  const state = Array.isArray(data.st) ? rleDecode(data.st, world.size, 0) : undefined;
  const heat = Array.isArray(data.ht) ? rleDecode(data.ht, world.size, Number.isFinite(data.a) ? data.a : AMBIENT_TEMP) : undefined;

  loadWorldData(
    world,
    {
      format: SAVE_FORMAT,
      version: SAVE_VERSION,
      width: data.w,
      height: data.h,
      grid: expanded,
      life,
      state,
      heat,
      physics: data.p && typeof data.p === 'object' ? data.p : undefined,
      notes: typeof data.n === 'string' ? data.n : '',
      labels: Array.isArray(data.l) ? data.l : [],
      machines: Array.isArray(data.m) ? data.m : [],
      critters: Array.isArray(data.cr) ? data.cr : [],
      customMaterials: Array.isArray(data.c) ? data.c : [],
    },
    onCustomMaterial
  );
  if (data.g === 1 || data.g === 0 || data.g === -1) world.gravity = data.g;
  if (Number.isFinite(data.a)) world.ambientTemp = data.a;
  if (Array.isArray(data.vxr)) world.vx.set(rleDecode(data.vxr, world.size, 0));
  else world.vx.fill(0);
  if (Array.isArray(data.vyr)) world.vy.set(rleDecode(data.vyr, world.size, 0));
  else world.vy.fill(0);
}

/**
 * Encode any EngineHost engine (Sandbox, Cosmos, Quantum) into a URL-safe share token.
 * Sandbox uses the compact RLE world format; Cosmos/Quantum use the v4 envelope.
 */
export function encodeEnvelopeShareHash(engine) {
  if (!engine || engine.id === 'sandbox') {
    return encodeWorldShareHash(engine?.world ?? engine);
  }
  const json = JSON.stringify(serializeEnvelope(engine));
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decode a share hash token for any engine; returns { engine, state } for v4 envelopes
 * or { engine: 'sandbox', legacyToken } for legacy Sandbox RLE tokens.
 */
export function decodeEnvelopeShareHash(token) {
  const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if (data && data.version === SAVE_VERSION_V4 && typeof data.engine === 'string' && data.state) {
    return { engine: data.engine, state: data.state };
  }
  return { engine: 'sandbox', legacyToken: token };
}

export function serializeStamp(name, clip) {
  return {
    name: String(name || 'Stamp'),
    width: clip.width,
    height: clip.height,
    grid: Array.from(clip.grid),
    life: Array.from(clip.life),
    state: Array.from(clip.state),
    heat: Array.from(clip.heat),
  };
}

export function deserializeStamp(data) {
  if (!data || !Number.isInteger(data.width) || !Number.isInteger(data.height) || !Array.isArray(data.grid)) {
    throw new Error('Invalid stamp data.');
  }
  const size = data.width * data.height;
  if (data.grid.length !== size) {
    throw new Error('Stamp dimensions mismatch.');
  }
  return {
    name: String(data.name || 'Stamp'),
    width: data.width,
    height: data.height,
    grid: Uint8Array.from(data.grid),
    life: Array.isArray(data.life) && data.life.length === size ? Uint8Array.from(data.life) : new Uint8Array(size),
    state: Array.isArray(data.state) && data.state.length === size ? Uint8Array.from(data.state) : new Uint8Array(size),
    heat: Array.isArray(data.heat) && data.heat.length === size ? Float32Array.from(data.heat) : new Float32Array(size).fill(AMBIENT_TEMP),
  };
}
