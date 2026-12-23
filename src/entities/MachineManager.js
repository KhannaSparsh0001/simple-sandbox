import { EMPTY_ID } from '../materials/registry.js';
import { DIRS_4 } from '../behaviours/tools.js';

/**
 * Safely evaluate a simple conditional rule string like "A && temp > 100"
 * or "temp >= 80 || pressure > 5" without eval().
 */
export function evaluateCpuRule(rule, ctx) {
  if (!rule || typeof rule !== 'string') return false;
  const orParts = rule.split('||');
  for (const orExpr of orParts) {
    const andParts = orExpr.split('&&');
    let andOk = true;
    for (const rawClause of andParts) {
      const clause = rawClause.trim();
      if (!clause) continue;
      if (clause === 'A') {
        if (!ctx.A) { andOk = false; break; }
        continue;
      }
      if (clause === '!A') {
        if (ctx.A) { andOk = false; break; }
        continue;
      }
      const m = clause.match(/^(A|temp|pressure|tick)\s*(>=|<=|==|!=|>|<)\s*(-?\d+(?:\.\d+)?)$/);
      if (!m) { andOk = false; break; }
      const lhs = m[1] === 'A' ? (ctx.A ? 1 : 0) : (ctx[m[1]] ?? 0);
      const op = m[2];
      const rhs = Number(m[3]);
      let pass = false;
      if (op === '>') pass = lhs > rhs;
      else if (op === '<') pass = lhs < rhs;
      else if (op === '>=') pass = lhs >= rhs;
      else if (op === '<=') pass = lhs <= rhs;
      else if (op === '==') pass = lhs === rhs;
      else if (op === '!=') pass = lhs !== rhs;
      if (!pass) { andOk = false; break; }
    }
    if (andOk) return true;
  }
  return false;
}

/**
 * Manages rigid multi-cell machines (Piston, Door, Conveyor) and programmable CPU blocks.
 */
export class MachineManager {
  constructor() {
    this.machines = [];
    this.nextId = 1;
  }

  clear() {
    this.machines = [];
    this.nextId = 1;
  }

  addMachine(world, type, x, y, opts = {}) {
    const machine = {
      id: this.nextId++,
      type,
      x,
      y,
      width: opts.width ?? (type === 'conveyor' ? 6 : 2),
      height: opts.height ?? (type === 'door' ? 4 : 2),
      dir: (opts.dir ?? 0) & 3,
      armLength: opts.armLength ?? 4,
      extended: 0,
      armCells: Array.isArray(opts.armCells) ? opts.armCells.slice() : [],
      powered: false,
      rule: opts.rule ?? 'A && temp > 100',
    };
    this.machines.push(machine);
    this.stampBase(world, machine);
    return machine;
  }

  removeMachine(world, id) {
    const idx = this.machines.findIndex((m) => m.id === id);
    if (idx === -1) return false;
    const m = this.machines[idx];
    this.clearFootprint(world, m);
    this.machines.splice(idx, 1);
    return true;
  }

  removeAt(world, x, y) {
    const m = this.findAt(x, y);
    if (!m) return false;
    return this.removeMachine(world, m.id);
  }

  rotateMachine(world, id) {
    const m = this.machines.find((item) => item.id === id);
    if (!m) return null;
    this.retractPiston(world, m);
    m.dir = (m.dir + 1) & 3;
    this.stampBase(world, m);
    return m;
  }

  findAt(x, y) {
    return this.machines.find(
      (m) => x >= m.x && x < m.x + m.width && y >= m.y && y < m.y + m.height,
    ) || null;
  }

  stampBase(world, m) {
    const matId = world.registry.idOf(m.type);
    if (!matId) return;
    for (let dy = 0; dy < m.height; dy++) {
      for (let dx = 0; dx < m.width; dx++) {
        const xx = m.x + dx;
        const yy = m.y + dy;
        if (world.inside(xx, yy)) {
          world.setCell(xx, yy, matId, 0, m.dir);
        }
      }
    }
  }

  clearFootprint(world, m) {
    this.retractPiston(world, m);
    for (let dy = 0; dy < m.height; dy++) {
      for (let dx = 0; dx < m.width; dx++) {
        const xx = m.x + dx;
        const yy = m.y + dy;
        if (world.inside(xx, yy)) {
          world.setCell(xx, yy, EMPTY_ID);
        }
      }
    }
  }

  retractPiston(world, m) {
    if (m.type !== 'piston' || m.extended <= 0) return;
    const steelId = world.registry.idOf('steel');
    const owned = new Set(m.armCells || []);
    for (const idx of owned) {
      if (idx >= 0 && idx < world.size && world.grid[idx] === steelId) {
        world.setCell(idx % world.width, (idx / world.width) | 0, EMPTY_ID);
      }
    }
    m.armCells = [];
    m.extended = 0;
  }

  readInputState(world, m) {
    let hasPower = false;
    let maxTemp = world.ambientTemp ?? 20;
    let maxPressure = 0;
    for (let dy = -1; dy <= m.height; dy++) {
      for (let dx = -1; dx <= m.width; dx++) {
        if (dx >= 0 && dx < m.width && dy >= 0 && dy < m.height) continue;
        const xx = m.x + dx;
        const yy = m.y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        maxTemp = Math.max(maxTemp, world.heat[j]);
        if (world._macro) {
          maxPressure = Math.max(maxPressure, Math.abs(world._macro.pressure[world._macro.cellToChunk(xx, yy)]));
        }
        const nMat = world.grid[j];
        if (nMat === EMPTY_ID) continue;
        const nDef = world.registry.get(nMat);
        if (nDef && nDef.conductivity > 0 && world.state[j] >= 4 && nMat !== world.registry.idOf(m.type)) {
          hasPower = true;
        }
      }
    }
    return { A: hasPower, temp: maxTemp, pressure: maxPressure };
  }

  emitOutputPower(world, m) {
    const [dx, dy] = DIRS_4[m.dir] || DIRS_4[0];
    const ox = m.x + (dx > 0 ? m.width : dx < 0 ? -1 : 0);
    const oy = m.y + (dy > 0 ? m.height : dy < 0 ? -1 : 0);
    for (let s = 0; s < Math.max(1, dx === 0 ? m.width : m.height); s++) {
      const tx = ox + (dx === 0 ? s : 0);
      const ty = oy + (dy === 0 ? s : 0);
      if (!world.inside(tx, ty)) continue;
      const j = world.idx(tx, ty);
      const nDef = world.registry.get(world.grid[j]);
      if (nDef && nDef.conductivity > 0) {
        world.state[j] = 6;
        world.wake(tx, ty);
      }
    }
  }

  step(world, tick) {
    const steelId = world.registry.idOf('steel');
    const doorId = world.registry.idOf('door');
    for (const m of this.machines) {
      const input = this.readInputState(world, m);
      if (m.type === 'cpu') {
        m.powered = evaluateCpuRule(m.rule, { ...input, tick });
        const cpuId = world.registry.idOf('cpu');
        for (let dy = 0; dy < m.height; dy++) {
          for (let dx = 0; dx < m.width; dx++) {
            const xx = m.x + dx;
            const yy = m.y + dy;
            if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === cpuId) {
              world.state[world.idx(xx, yy)] = m.powered ? 6 : 0;
            }
          }
        }
        if (m.powered) this.emitOutputPower(world, m);
      } else if (m.type === 'piston') {
        m.powered = input.A;
        if (!Array.isArray(m.armCells)) m.armCells = [];
        const [dx, dy] = DIRS_4[m.dir] || DIRS_4[0];
        const frontX = dx > 0 ? m.x + m.width - 1 : m.x;
        const frontY = dy > 0 ? m.y + m.height - 1 : m.y;
        const span = dx !== 0 ? m.height : m.width;
        if (m.powered && m.extended < m.armLength) {
          const nextStep = m.extended + 1;
          let blocked = false;
          // Push non-tool cells ahead of the advancing piston face
          for (let s = 0; s < span; s++) {
            const tx = frontX + dx * nextStep + (dx === 0 ? s : 0);
            const ty = frontY + dy * nextStep + (dy === 0 ? s : 0);
            if (!world.inside(tx, ty)) { blocked = true; break; }
            const ti = world.idx(tx, ty);
            const tMat = world.grid[ti];
            if (tMat !== EMPTY_ID && tMat !== steelId) {
              const tDef = world.registry.get(tMat);
              if (tDef?.class === 'tool') { blocked = true; break; }
              const px = tx + dx;
              const py = ty + dy;
              if (world.inside(px, py) && world.grid[world.idx(px, py)] === EMPTY_ID) {
                world.swap(ti, world.idx(px, py));
                world.wake(px, py);
              } else {
                blocked = true;
                break;
              }
            }
          }
          if (!blocked) {
            for (let s = 0; s < span; s++) {
              const ax = frontX + dx * nextStep + (dx === 0 ? s : 0);
              const ay = frontY + dy * nextStep + (dy === 0 ? s : 0);
              if (world.inside(ax, ay)) {
                const aIdx = world.idx(ax, ay);
                world.setCell(ax, ay, steelId);
                m.armCells.push(aIdx);
              }
            }
            m.extended = nextStep;
          }
        } else if (!m.powered && m.extended > 0) {
          // Retract 1 cell per tick, clearing only owned arm cells
          const step = m.extended;
          const owned = new Set(m.armCells);
          for (let s = 0; s < span; s++) {
            const ax = frontX + dx * step + (dx === 0 ? s : 0);
            const ay = frontY + dy * step + (dy === 0 ? s : 0);
            if (!world.inside(ax, ay)) continue;
            const aIdx = world.idx(ax, ay);
            if (owned.has(aIdx) && world.grid[aIdx] === steelId) {
              world.setCell(ax, ay, EMPTY_ID);
              owned.delete(aIdx);
            }
          }
          m.armCells = Array.from(owned);
          m.extended--;
        }
      } else if (m.type === 'door') {
        m.powered = input.A;
        for (let dy = 0; dy < m.height; dy++) {
          for (let dx = 0; dx < m.width; dx++) {
            const xx = m.x + dx;
            const yy = m.y + dy;
            if (!world.inside(xx, yy)) continue;
            const j = world.idx(xx, yy);
            if (m.powered) {
              if (world.grid[j] === doorId) world.setCell(xx, yy, EMPTY_ID);
            } else if (world.grid[j] === EMPTY_ID) {
              world.setCell(xx, yy, doorId);
            }
          }
        }
      } else if (m.type === 'conveyor' && tick % 2 === 0) {
        const dx = (DIRS_4[m.dir]?.[0]) || 1;
        for (let ox = 0; ox < m.width; ox++) {
          const cx = dx > 0 ? m.x + m.width - 1 - ox : m.x + ox;
          const cy = m.y - 1;
          if (!world.inside(cx, cy) || !world.inside(cx + dx, cy)) continue;
          const src = world.idx(cx, cy);
          const dst = world.idx(cx + dx, cy);
          const sMat = world.grid[src];
          if (sMat !== EMPTY_ID && world.registry.get(sMat)?.class !== 'tool' && world.grid[dst] === EMPTY_ID) {
            world.swap(src, dst);
            world.wake(cx + dx, cy);
          }
        }
      }
    }
  }

  serialize() {
    return this.machines.map((m) => ({ ...m }));
  }

  deserialize(list) {
    this.machines = Array.isArray(list) ? list.map((m) => ({ ...m })) : [];
    this.nextId = this.machines.reduce((max, m) => Math.max(max, (m.id || 0) + 1), 1);
  }
}
