/**
 * Minimal shared contract for multi-scale simulation engines
 * ('sandbox' | 'cosmos' | 'quantum').
 */
const REQUIRED_METHODS = [
  'step',
  'render',
  'clear',
  'handlePointer',
  'getPalette',
  'getPresets',
  'getStats',
  'serialize',
  'deserialize',
];

export function assertEngineContract(engine) {
  if (!engine || typeof engine !== 'object') {
    throw new Error('Engine must be a non-null object.');
  }
  if (typeof engine.id !== 'string' || !engine.id.trim()) {
    throw new Error('Engine must define a non-empty string id.');
  }
  if (typeof engine.label !== 'string' || !engine.label.trim()) {
    throw new Error('Engine must define a non-empty string label.');
  }
  for (const method of REQUIRED_METHODS) {
    if (typeof engine[method] !== 'function') {
      throw new Error(`Engine "${engine.id}" is missing required method "${method}()".`);
    }
  }
  return true;
}

export class EngineHost {
  constructor() {
    this.engines = new Map();
    this.activeId = null;
  }

  registerEngine(engine) {
    assertEngineContract(engine);
    this.engines.set(engine.id, engine);
    if (!this.activeId) this.activeId = engine.id;
    return engine;
  }

  getEngine(id) {
    return this.engines.get(id) || null;
  }

  listEngines() {
    return Array.from(this.engines.values()).map((e) => ({ id: e.id, label: e.label }));
  }

  setActive(id) {
    const eng = this.engines.get(id);
    if (!eng) throw new Error(`Unknown engine "${id}".`);
    this.activeId = id;
    return eng;
  }

  get active() {
    return this.activeId ? this.engines.get(this.activeId) || null : null;
  }
}
