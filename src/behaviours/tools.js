import { EMPTY_ID, MAX_TEMP } from '../materials/registry.js';
import { igniteCell } from './reactions.js';

const BFS_QUEUE = new Int32Array(256);
const TOOL_ID_CACHE = new WeakMap();

function getToolIds(reg) {
  let ids = TOOL_ID_CACHE.get(reg);
  if (ids) return ids;
  ids = {
    heater: reg.idOf('heater'),
    cooler: reg.idOf('cooler'),
    fan: reg.idOf('fan'),
    generator: reg.idOf('generator'),
    battery: reg.idOf('battery'),
    laser: reg.idOf('laser'),
    magnet: reg.idOf('magnet'),
    pump: reg.idOf('pump'),
    blackhole: reg.idOf('blackhole'),
    whitehole: reg.idOf('whitehole'),
    void: reg.idOf('void'),
    portal: reg.idOf('portal'),
    switch: reg.idOf('switch'),
    door: reg.idOf('door'),
    plate: reg.idOf('pressure_plate'),
    sensor: reg.idOf('sensor'),
    conveyor: reg.idOf('conveyor'),
    timer: reg.idOf('timer'),
    piston: reg.idOf('piston'),
    lamp: reg.idOf('lamp'),
    notGate: reg.idOf('not_gate'),
    andGate: reg.idOf('and_gate'),
    delay: reg.idOf('delay'),
    leaf: reg.idOf('leaf'),
    ash: reg.idOf('ash'),
    snow: reg.idOf('snow'),
    fire: reg.idOf('fire'),
    stone: reg.idOf('stone'),
    metal: reg.idOf('metal'),
    wall: reg.idOf('wall'),
    brick: reg.idOf('brick'),
    glass: reg.idOf('glass'),
    mirror: reg.idOf('mirror'),
    steel: reg.idOf('steel'),
    water: reg.idOf('water'),
    iron: reg.idOf('iron'),
    copper: reg.idOf('copper'),
    cpu: reg.idOf('cpu'),
  };
  TOOL_ID_CACHE.set(reg, ids);
  return ids;
}
export const DIRS_4 = [
  [1, 0],  // 0: Right
  [0, 1],  // 1: Down
  [-1, 0], // 2: Left
  [0, -1], // 3: Up
];
const PISTON_DIRS = [
  [0, -1], // 0: Up (default)
  [1, 0],  // 1: Right
  [0, 1],  // 2: Down
  [-1, 0], // 3: Left
];

/**
 * Bounded BFS electrical propagation across connected conductors in a single tick.
 */
export function propagatePower(world, startX, startY, maxHops = 128) {
  const reg = world.registry;
  const TID = getToolIds(reg);
  const switchId = TID.switch;
  const pistonId = TID.piston;
  const doorId = TID.door;
  const delayId = TID.delay;
  let head = 0;
  let tail = 0;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = startX + dx;
      const ny = startY + dy;
      if (!world.inside(nx, ny)) continue;
      const j = world.idx(nx, ny);
      const m = world.grid[j];
      if (m === switchId) continue;
      const def = reg.get(m);
      if (!def || def.conductivity <= 0) continue;
      if (m === pistonId) {
        if (!(world.state[j] & 4)) {
          world.state[j] = (world.state[j] & 3) | 4;
          world.wake(nx, ny);
        }
      } else if (m === doorId) {
        if (world.state[j] < 18) {
          world.state[j] = 18;
          world.wake(nx, ny);
        }
      } else if (m === delayId) {
        if (world.life[j] === 0 && world.state[j] === 0) {
          world.life[j] = 10;
          world.state[j] = 1;
          world.wake(nx, ny);
        }
      } else if (world.state[j] < 6) {
        world.state[j] = 6;
        world.soundFlags |= 1;
        world.wake(nx, ny);
        if (tail < maxHops) BFS_QUEUE[tail++] = j;
      }
    }
  }

  while (head < tail) {
    const idx = BFS_QUEUE[head++];
    const cx = idx % world.width;
    const cy = (idx / world.width) | 0;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS_4[d][0];
      const ny = cy + DIRS_4[d][1];
      if (!world.inside(nx, ny)) continue;
      const j = world.idx(nx, ny);
      const m = world.grid[j];
      if (m === switchId) continue;
      const def = reg.get(m);
      if (!def || def.conductivity <= 0) continue;
      if (m === pistonId) {
        if (!(world.state[j] & 4)) {
          world.state[j] = (world.state[j] & 3) | 4;
          world.wake(nx, ny);
        }
      } else if (m === doorId) {
        if (world.state[j] < 18) {
          world.state[j] = 18;
          world.wake(nx, ny);
        }
      } else if (m === delayId) {
        if (world.life[j] === 0 && world.state[j] === 0) {
          world.life[j] = 10;
          world.state[j] = 1;
          world.wake(nx, ny);
        }
      } else if (world.state[j] < 6) {
        world.state[j] = 6;
        world.soundFlags |= 1;
        world.wake(nx, ny);
        if (tail < maxHops) BFS_QUEUE[tail++] = j;
      }
    }
  }
}

function findPairedPortal(portals, x, y) {
  let dest = null;
  let bestDist = Infinity;
  for (let p = 0; p < portals.length; p++) {
    const cand = portals[p];
    if (cand.x === x && cand.y === y) continue;
    const d2 = (cand.x - x) * (cand.x - x) + (cand.y - y) * (cand.y - y);
    if (d2 > 4 && d2 < bestDist) {
      bestDist = d2;
      dest = cand;
    }
  }
  return dest;
}

export function updateToolCell(world, x, y, tick, rng = Math.random, portals = []) {
  const i = world.idx(x, y);
  const m = world.grid[i];
  const reg = world.registry;
  const TID = getToolIds(reg);

  const heaterId = TID.heater;
  const coolerId = TID.cooler;
  const fanId = TID.fan;
  const generatorId = TID.generator;
  const batteryId = TID.battery;
  const laserId = TID.laser;
  const magnetId = TID.magnet;
  const pumpId = TID.pump;
  const blackholeId = TID.blackhole;
  const whiteholeId = TID.whitehole;
  const voidId = TID.void;
  const portalId = TID.portal;
  const switchId = TID.switch;
  const doorId = TID.door;
  const plateId = TID.plate;
  const sensorId = TID.sensor;
  const conveyorId = TID.conveyor;
  const timerId = TID.timer;
  const pistonId = TID.piston;
  const lampId = TID.lamp;
  const notGateId = TID.notGate;
  const andGateId = TID.andGate;
  const delayId = TID.delay;

  if (m === heaterId || m === coolerId) {
    let wired = false;
    let powered = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const nm = world.grid[j];
        if (nm === TID.copper || nm === TID.cpu) {
          wired = true;
          if (world.state[j] >= 4) powered = true;
        }
      }
    }
    if (wired && !powered) return;
    const delta = m === heaterId ? 4.5 : -4.5;
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy)) {
          const j = world.idx(xx, yy);
          world.heat[j] = Math.max(-270, Math.min(MAX_TEMP, world.heat[j] + delta));
          if (world.grid[j] !== EMPTY_ID) world.wake(xx, yy);
        }
      }
    }
    return;
  }

  if (m === fanId) {
    const leafId = reg.idOf('leaf');
    const ashId = reg.idOf('ash');
    const snowId = reg.idOf('snow');
    const fireId = reg.idOf('fire');
    const dir = world.state[i] & 3;
    const [fx, fy] = DIRS_4[dir];
    if (world.physics?.pressureEnabled && world._macro) {
      world._macro.injectAirVelocity(x + fx * 2, y + fy * 2, fx * 1.4, fy * 1.4);
    }
    const px = fy !== 0 ? 1 : 0;
    const py = fx !== 0 ? 1 : 0;
    for (let wOff = -3; wOff <= 3; wOff++) {
      for (let dist = 1; dist <= 6; dist++) {
        const xx = x + fx * dist + px * wOff;
        const yy = y + fy * dist + py * wOff;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const targetId = world.grid[j];
        const targetDef = reg.get(targetId);
        const isLight =
          targetDef?.class === 'gas' ||
          targetId === leafId ||
          targetId === ashId ||
          targetId === snowId ||
          targetId === fireId;
        const nx = xx + fx;
        const ny = yy + fy;
        if (isLight && world.inside(nx, ny) && world.grid[world.idx(nx, ny)] === EMPTY_ID) {
          world.swap(j, world.idx(nx, ny));
        }
      }
    }
    return;
  }

  if (m === generatorId || m === batteryId) {
    const dysonBoost = m === generatorId && world.physics?.selfGravity && world.heat[i] > 100;
    if (dysonBoost) world.state[i] = 8;
    if (tick % (dysonBoost ? 2 : 6) === 0) {
      propagatePower(world, x, y);
    }
    return;
  }

  if (m === laserId) {
    if (tick % 3 !== 0) return;
    const stoneId = reg.idOf('stone');
    const metalId = reg.idOf('metal');
    const wallId = reg.idOf('wall');
    const brickId = reg.idOf('brick');
    const glassId = reg.idOf('glass');
    const mirrorId = reg.idOf('mirror');
    const steelId = reg.idOf('steel');
    const waterId = reg.idOf('water');

    let rx = x;
    let ry = y;
    const dirCode = world.state[i] & 3;
    let dx = dirCode === 2 ? -1 : dirCode === 1 || dirCode === 3 ? 0 : 1;
    let dy = dirCode === 1 ? 1 : dirCode === 3 ? -1 : 0;
    let segStartX = x;
    let segStartY = y;
    let bounces = 0;
    let lastJ = -1;

    const pushSeg = (x1, y1) => {
      if (world.laserBeams && (x1 !== segStartX || y1 !== segStartY)) {
        world.laserBeams.push({ x0: segStartX, y0: segStartY, x1, y1 });
      }
      segStartX = x1;
      segStartY = y1;
    };

    for (let step = 0; step < 140; step++) {
      rx += dx;
      ry += dy;
      if (world.physics?.selfGravity && world._macro) {
        const ix = Math.round(rx);
        const iy = Math.round(ry);
        if (world.inside(ix, iy)) {
          let ax = world._macro.gx[world._macro.cellToChunk(ix, iy)] * 0.08;
          let ay = world._macro.gy[world._macro.cellToChunk(ix, iy)] * 0.08;
          for (let a = 0; a < world._macro.attractors.length; a++) {
            const att = world._macro.attractors[a];
            const adx = att.x - rx;
            const ady = att.y - ry;
            const d2 = adx * adx + ady * ady;
            if (d2 > 2 && d2 <= 400) {
              const invD = 1 / Math.sqrt(d2 + 1.5);
              const f = (att.mass * 0.000018) / (d2 + 1.5);
              ax += adx * invD * f;
              ay += ady * invD * f;
            }
          }
          if (Math.abs(ax) > 0.001 || Math.abs(ay) > 0.001) {
            dx += ax;
            dy += ay;
            const mag = Math.hypot(dx, dy) || 1;
            dx /= mag;
            dy /= mag;
            if ((step & 3) === 0) pushSeg(rx, ry);
          }
        }
      }

      const cx = Math.round(rx);
      const cy = Math.round(ry);
      if (!world.inside(cx, cy)) {
        pushSeg(rx - dx, ry - dy);
        break;
      }
      const j = world.idx(cx, cy);
      if (j === lastJ) continue;
      lastJ = j;
      const cell = world.grid[j];

      if (cell === glassId) continue;
      if (cell === portalId && portals.length >= 2 && ++bounces <= 5) {
        const destPortal = findPairedPortal(portals, cx, cy);
        if (destPortal) {
          pushSeg(cx, cy);
          rx = destPortal.x + dx * 2;
          ry = destPortal.y + dy * 2;
          segStartX = destPortal.x;
          segStartY = destPortal.y;
          lastJ = -1;
          continue;
        }
      }
      if (cell === waterId) {
        world.heat[j] = Math.min(MAX_TEMP, world.heat[j] + 25);
        if (Math.abs(dy) < 0.25 && (step & 3) === 0) {
          pushSeg(cx, cy);
          dy += 0.12;
          const mag = Math.hypot(dx, dy) || 1;
          dx /= mag;
          dy /= mag;
        }
        continue;
      }

      if (cell === mirrorId || cell === steelId) {
        pushSeg(cx, cy);
        if (++bounces > 4) break;
        world.heat[j] = Math.min(MAX_TEMP, world.heat[j] + 15);
        world.wake(cx, cy);
        const sdx = Math.sign(dx);
        const sdy = Math.sign(dy);
        if (Math.abs(dx) >= Math.abs(dy)) {
          if (world.inside(cx + sdx, cy - 1) && world.grid[world.idx(cx + sdx, cy - 1)] === cell) {
            dy = -sdx;
            dx = 0;
          } else if (world.inside(cx + sdx, cy + 1) && world.grid[world.idx(cx + sdx, cy + 1)] === cell) {
            dy = sdx;
            dx = 0;
          } else {
            dx = -dx;
          }
        } else {
          if (world.inside(cx - 1, cy + sdy) && world.grid[world.idx(cx - 1, cy + sdy)] === cell) {
            dx = -sdy;
            dy = 0;
          } else if (world.inside(cx + 1, cy + sdy) && world.grid[world.idx(cx + 1, cy + sdy)] === cell) {
            dx = sdy;
            dy = 0;
          } else {
            dy = -dy;
          }
        }
        continue;
      }

      world.heat[j] = Math.min(MAX_TEMP, world.heat[j] + 65);
      igniteCell(world, j, rng);
      if (cell !== EMPTY_ID) world.wake(cx, cy);
      if (cell === stoneId || cell === metalId || cell === wallId || cell === brickId) {
        pushSeg(cx, cy);
        break;
      }
    }
    pushSeg(rx, ry);
    return;
  }

  if (m === magnetId) {
    const ironId = reg.idOf('iron');
    const steelId = reg.idOf('steel');
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if ((v === ironId || v === steelId) && rng() < 0.12) {
          const tx = x + Math.sign(-dx);
          const ty = y + Math.sign(-dy);
          if (world.inside(tx, ty) && world.grid[world.idx(tx, ty)] === EMPTY_ID) {
            world.swap(j, world.idx(tx, ty));
          }
        }
      }
    }
    return;
  }

  if (m === pumpId) {
    if (y > 0 && y + 1 < world.height) {
      const above = world.idx(x, y - 1);
      const below = world.idx(x, y + 1);
      const belowDef = reg.get(world.grid[below]);
      if (world.grid[above] === EMPTY_ID && belowDef?.class === 'liquid') {
        world.swap(above, below);
      }
    }
    return;
  }

  if (m === blackholeId) {
    if (world.physics?.pressureEnabled && world._macro) {
      world._macro.injectPressure(x, y, -2.5);
    }
    const wallId = reg.idOf('wall');
    const plasmaId = reg.idOf('plasma');
    const snowId = reg.idOf('snow');
    const stoneId = reg.idOf('stone');
    const sandId = reg.idOf('sand');
    let consumed = 0;
    const spin = world.state[i];
    for (let dy = -14; dy <= 14; dy++) {
      for (let dx = -14; dx <= 14; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 === 0 || d2 > 196) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === EMPTY_ID || v === wallId || v === blackholeId) continue;
        if (d2 >= 49 && d2 <= 144 && (v === snowId || v === stoneId || v === sandId) && rng() < 0.45) {
          world.heat[j] = Math.min(v === snowId ? 120 : 950, world.heat[j] + 25);
          world.wake(xx, yy);
        }
        if (d2 <= 4) {
          // Event horizon: consume adjacent non-wall matter immediately
          world.grid[j] = EMPTY_ID;
          world.life[j] = 0;
          world.state[j] = 0;
          world.vx[j] = 0;
          world.vy[j] = 0;
          world.wake(xx, yy);
          consumed++;
        } else if (rng() < 0.35) {
          if (spin >= 4) {
            const dist = Math.sqrt(d2);
            world.vx[j] = Math.max(-4, Math.min(4, world.vx[j] + (-dy / dist) * 0.15));
            world.vy[j] = Math.max(-4, Math.min(4, world.vy[j] + (dx / dist) * 0.15));
          }
          const tx = xx - Math.sign(dx);
          const ty = yy - Math.sign(dy);
          if (world.inside(tx, ty) && world.grid[world.idx(tx, ty)] === EMPTY_ID) {
            world.swap(j, world.idx(tx, ty));
          }
        }
      }
    }
    if (consumed > 0) {
      world.state[i] = Math.min(255, world.state[i] + consumed * 2);
    }
    if (world.state[i] >= 6) {
      // Quasar relativistic polar jets
      for (const sign of [-1, 1]) {
        const jy = y + sign * 3;
        if (world.inside(x, jy) && world.grid[world.idx(x, jy)] === EMPTY_ID) {
          const pj = world.idx(x, jy);
          world.grid[pj] = plasmaId;
          world.life[pj] = 16;
          world.heat[pj] = 1600;
          world.vy[pj] = sign * 3.5;
          world.wake(x, jy);
        }
        world.particles?.spawn(x, y + sign * 2, (rng() - 0.5) * 0.4, sign * 4, 'photon', 45);
      }
      world.state[i] = Math.max(0, world.state[i] - 4);
    }
    return;
  }

  if (m === whiteholeId) {
    if (world.physics?.pressureEnabled && world._macro) {
      world._macro.injectPressure(x, y, 2.5);
    }
    const wallId = reg.idOf('wall');
    for (let dy = -12; dy <= 12; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 === 0 || d2 > 144) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === EMPTY_ID || v === wallId || v === whiteholeId || reg.get(v)?.class === 'tool') continue;
        if (rng() < 0.35) {
          const tx = xx + Math.sign(dx);
          const ty = yy + Math.sign(dy);
          if (world.inside(tx, ty) && world.grid[world.idx(tx, ty)] === EMPTY_ID) {
            world.swap(j, world.idx(tx, ty));
            world.wake(tx, ty);
          }
        }
      }
    }
    return;
  }

  if (m === voidId) {
    if (world.physics?.pressureEnabled && world._macro) {
      world._macro.injectPressure(x, y, -1.5);
    }
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && !(dx === 0 && dy === 0)) {
          const j = world.idx(xx, yy);
          if (world.grid[j] !== EMPTY_ID) {
            world.grid[j] = EMPTY_ID;
            world.life[j] = 0;
            world.state[j] = 0;
            world.wake(xx, yy);
          }
        }
      }
    }
    return;
  }

  if (m === portalId && tick % 5 === 0) {
    const destPortal = findPairedPortal(portals, x, y);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const targetDef = reg.get(world.grid[j]);
        if (targetDef && targetDef.class !== 'tool') {
          const tx = destPortal ? destPortal.x + dx : (x + Math.floor(world.width / 2)) % world.width;
          const ty = destPortal ? destPortal.y + dy : yy;
          if (world.inside(tx, ty)) {
            const dest = world.idx(tx, ty);
            if (world.grid[dest] === EMPTY_ID) {
              world.swap(j, dest);
            }
          }
        }
      }
    }
    return;
  }

  if (m === switchId) {
    if (world.state[i] & 128) {
      propagatePower(world, x, y);
    }
    return;
  }

  if (m === lampId) {
    if (world.state[i] > 0) world.state[i]--;
    return;
  }

  if (m === notGateId) {
    let inputOn = false;
    const checks = [[-1, 0], [0, -1], [0, 1]];
    for (let k = 0; k < checks.length; k++) {
      const nx = x + checks[k][0];
      const ny = y + checks[k][1];
      if (!world.inside(nx, ny)) continue;
      const j = world.idx(nx, ny);
      if (world.state[j] >= 4 || (world.grid[j] === switchId && (world.state[j] & 128))) {
        inputOn = true;
        break;
      }
    }
    if (!inputOn && x + 1 < world.width) {
      const outIdx = world.idx(x + 1, y);
      const outDef = reg.get(world.grid[outIdx]);
      if (outDef && outDef.conductivity > 0) {
        propagatePower(world, x, y);
      }
    }
    return;
  }

  if (m === andGateId) {
    const topPowered = y > 0 && (world.state[world.idx(x, y - 1)] >= 4 || (world.grid[world.idx(x, y - 1)] === switchId && (world.state[world.idx(x, y - 1)] & 128)));
    const botPowered = y + 1 < world.height && (world.state[world.idx(x, y + 1)] >= 4 || (world.grid[world.idx(x, y + 1)] === switchId && (world.state[world.idx(x, y + 1)] & 128)));
    if (topPowered && botPowered && x + 1 < world.width) {
      const outIdx = world.idx(x + 1, y);
      const outDef = reg.get(world.grid[outIdx]);
      if (outDef && outDef.conductivity > 0) {
        world.state[outIdx] = 6;
        world.soundFlags |= 1;
        propagatePower(world, x + 1, y);
      }
    }
    return;
  }

  if (m === delayId) {
    if (world.state[i] === 1) {
      if (world.life[i] > 1) {
        world.life[i]--;
        world.wake(x, y);
      } else {
        world.life[i] = 0;
        world.state[i] = 0;
        if (x + 1 < world.width) {
          const outIdx = world.idx(x + 1, y);
          const outDef = reg.get(world.grid[outIdx]);
          if (outDef && outDef.conductivity > 0 && world.grid[outIdx] !== delayId) {
            world.state[outIdx] = 6;
            world.soundFlags |= 1;
            propagatePower(world, x + 1, y);
          }
        }
      }
    }
    return;
  }

  if (m === doorId) {
    if (world.state[i] >= 4) {
      if (y > 0 && y + 1 < world.height) {
        const above = world.idx(x, y - 1);
        const below = world.idx(x, y + 1);
        const aboveDef = reg.get(world.grid[above]);
        if (!world.updated[above] && aboveDef && aboveDef.class !== 'tool' && world.grid[below] === EMPTY_ID) {
          world.swap(above, below);
        }
      }
    }
    if (world.state[i] > 0) world.state[i]--;
    return;
  }

  if (m === plateId) {
    if (y > 0) {
      const above = world.idx(x, y - 1);
      const aboveDef = reg.get(world.grid[above]);
      if (aboveDef && aboveDef.class !== 'tool') {
        propagatePower(world, x, y);
      }
    }
    return;
  }

  if (m === sensorId) {
    let triggered = world.heat[i] > 60;
    if (!triggered) {
      for (let dy = -1; dy <= 1 && !triggered; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          const nDef = reg.get(world.grid[j]);
          if ((nDef && nDef.class !== 'tool' && nDef.conductivity === 0) || world.heat[j] > 60 || (nDef?.conductivity === 0 && world.state[j] > 0)) {
            triggered = true;
            break;
          }
        }
      }
    }
    if (triggered) propagatePower(world, x, y);
    return;
  }

  if (m === conveyorId) {
    const dir = (world.state[i] & 3) === 2 ? -1 : 1;
    if (tick % 2 === 0 && y > 0 && world.inside(x + dir, y - 1)) {
      const above = world.idx(x, y - 1);
      const aboveDef = reg.get(world.grid[above]);
      if (!world.updated[above] && aboveDef && aboveDef.class !== 'tool') {
        const dest = world.idx(x + dir, y - 1);
        if (world.grid[dest] === EMPTY_ID) {
          world.swap(above, dest);
        }
      }
    }
    return;
  }

  if (m === timerId) {
    if (tick % 20 === 0) propagatePower(world, x, y);
    return;
  }

  if (m === pistonId) {
    if (world.state[i] & 4) {
      const dir = world.state[i] & 3;
      const [px, py] = PISTON_DIRS[dir];
      // Push up to 3 movable cells along piston direction.
      let len = 0;
      while (len < 3) {
        const cx = x + px * (len + 1);
        const cy = y + py * (len + 1);
        if (!world.inside(cx, cy)) {
          len = -1;
          break;
        }
        const cellId = world.grid[world.idx(cx, cy)];
        if (cellId === EMPTY_ID) break;
        const cDef = reg.get(cellId);
        if (!cDef || cDef.class === 'tool') {
          len = -1;
          break;
        }
        len++;
      }
      if (len > 0) {
        for (let k = len; k >= 1; k--) {
          const fromIdx = world.idx(x + px * k, y + py * k);
          const toIdx = world.idx(x + px * (k + 1), y + py * (k + 1));
          if (world.inside(x + px * (k + 1), y + py * (k + 1)) && world.grid[toIdx] === EMPTY_ID) {
            world.swap(fromIdx, toIdx);
          }
        }
      }
      world.state[i] &= ~4;
    }
  }
}

/**
 * Integrates MacroGrid + attractor (or Earth) gravity for `steps` ticks
 * to preview a Slingshot trajectory without mutating the world.
 */
export function predictOrbit(world, macro, startX, startY, vx, vy, steps = 48) {
  const points = [];
  let px = startX;
  let py = startY;
  let pvx = vx;
  let pvy = vy;
  const selfGrav = Boolean(world.physics?.selfGravity && macro);
  const gStrength = world.physics?.selfGravityStrength ?? 1;
  const earthG = world.gravity ?? 1;

  for (let s = 0; s < steps; s++) {
    const ix = Math.round(px);
    const iy = Math.round(py);
    if (!world.inside(ix, iy)) break;

    if (selfGrav) {
      const cx = Math.min(macro.chunksX - 1, Math.max(0, Math.floor(ix / world.chunkSize)));
      const cy = Math.min(macro.chunksY - 1, Math.max(0, Math.floor(iy / world.chunkSize)));
      const c = cy * macro.chunksX + cx;
      let gx = macro.gx[c] || 0;
      let gy = macro.gy[c] || 0;
      for (let a = 0; a < macro.attractors.length; a++) {
        const att = macro.attractors[a];
        const dx = att.x - px;
        const dy = att.y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 <= 400) {
          const softD2 = d2 + 1.5;
          const invD = 1 / Math.sqrt(softD2);
          const f = (att.mass * 0.00018 * gStrength) / softD2;
          gx += dx * invD * f;
          gy += dy * invD * f;
        }
      }
      pvx = Math.max(-4, Math.min(4, pvx + gx * 0.65));
      pvy = Math.max(-4, Math.min(4, pvy + gy * 0.65));
    } else if (earthG !== 0) {
      pvy = Math.max(-4, Math.min(4, pvy + 0.12 * earthG));
    }

    px += pvx;
    py += pvy;
    points.push({ x: px, y: py });
  }
  return points;
}

/**
 * Stamps a rotating spiral galaxy / Keplerian ring around (cx, cy) with circular
 * orbital velocities v = sqrt(GM / r) perpendicular to the radius vector.
 */
export function paintGalaxy(world, cx, cy, matId, radius = 14, opts = {}) {
  if (!matId || matId === 0) return 0;
  const reg = world.registry;
  const coreId = opts.coreId ?? (reg.idOf('blackhole') || matId);
  const armMat = matId === coreId ? (reg.idOf('hydrogen') || matId) : matId;
  const rMax = Math.max(6, Math.min(36, Math.round(radius)));
  const gm = Math.max(6, rMax * 1.15);
  let placed = 0;

  if (world.inside(cx, cy)) {
    world.setCell(cx, cy, coreId);
    placed++;
  }

  const arms = opts.arms ?? 2;
  const stepR = 0.7;
  for (let arm = 0; arm < arms; arm++) {
    const baseAngle = (arm * Math.PI * 2) / arms;
    for (let r = 3; r <= rMax; r += stepR) {
      const theta = baseAngle + r * 0.28;
      for (let jitter = -0.35; jitter <= 0.35; jitter += 0.35) {
        const px = Math.round(cx + Math.cos(theta + jitter * 0.12) * r);
        const py = Math.round(cy + Math.sin(theta + jitter * 0.12) * r);
        if (!world.inside(px, py) || (px === cx && py === cy)) continue;
        const dx = px - cx;
        const dy = py - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 2.2) continue;
        const idx = world.idx(px, py);
        if (world.grid[idx] !== 0) continue;
        world.setCell(px, py, armMat);
        const speed = Math.min(3.5, Math.sqrt(gm / dist));
        world.vx[idx] = (-dy / dist) * speed;
        world.vy[idx] = (dx / dist) * speed;
        placed++;
      }
    }
  }
  return placed;
}

/**
 * Triggers a localized seismic earthquake around (cx, cy): kicks movable cells,
 * cracks brittle solids (glass, ice, crystal), and fractures nearby stone/wood/dirt.
 */
export function triggerEarthquake(world, cx, cy, radius = 26, rng = Math.random) {
  const reg = world.registry;
  const glassId = reg.idOf('glass');
  const iceId = reg.idOf('ice');
  const crystalId = reg.idOf('crystal');
  const stoneId = reg.idOf('stone');
  const dirtId = reg.idOf('dirt');
  const sandId = reg.idOf('sand');
  const snowId = reg.idOf('snow');
  const wallId = reg.idOf('wall');
  const bhId = reg.idOf('blackhole');
  const r = Math.max(8, Math.min(60, Math.round(radius)));
  const r2 = r * r;
  let disturbed = 0;

  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (!world.inside(x, y)) continue;
      const i = world.idx(x, y);
      const m = world.grid[i];
      if (m === EMPTY_ID || m === wallId || m === bhId) continue;

      const falloff = 1 - Math.sqrt(d2) / r;
      const def = reg.get(m);

      // Fracture brittle solids and crack terrain near epicenter
      if (m === glassId && rng() < 0.35 * falloff) {
        world.setCell(x, y, sandId);
      } else if (m === iceId && rng() < 0.32 * falloff) {
        world.setCell(x, y, snowId);
      } else if (m === crystalId && rng() < 0.25 * falloff) {
        world.setCell(x, y, sandId);
      } else if (m === stoneId && rng() < 0.08 * falloff) {
        world.setCell(x, y, dirtId);
      } else if (m === dirtId && rng() < 0.06 * falloff) {
        world.setCell(x, y, sandId);
      }

      const curDef = reg.get(world.grid[i]);
      if (curDef && curDef.class !== 'solid' && curDef.class !== 'tool') {
        const shakeX = (rng() < 0.5 ? -1 : 1) * (1.2 + falloff * 2.4);
        const kickY = -(0.6 + falloff * 2.2) * (0.4 + rng() * 0.8);
        world.vx[i] = Math.max(-4, Math.min(4, world.vx[i] + shakeX));
        world.vy[i] = Math.max(-4, Math.min(4, world.vy[i] + kickY));
      } else if (!def || def.class !== 'tool') {
        world.vx[i] = Math.max(-4, Math.min(4, world.vx[i] + (rng() - 0.5) * falloff * 1.6));
      }
      world.wake(x, y);
      disturbed++;
    }
  }

  if (world.critters?.agents?.length) {
    for (const a of world.critters.agents) {
      if (!a.alive) continue;
      if (Math.hypot(a.x - cx, a.y - cy) <= r) {
        a.vy = Math.max(-3.5, (a.vy || 0) - 1.5);
        a.vx = (a.vx || 0) + (rng() - 0.5) * 3;
      }
    }
  }
  return disturbed;
}

/**
 * Applies a swirling Tornado vortex funnel centered at (cx, cy), pulling movable cells
 * inward at the base, lifting them upward, and flinging them outward at the top.
 */
export function applyTornado(world, macro, cx, cy, radius = 20, rng = Math.random) {
  const reg = world.registry;
  const rBase = Math.max(6, Math.min(40, Math.round(radius)));
  const topY = Math.max(0, Math.round(cy - rBase * 2.2));
  const botY = Math.min(world.height - 1, Math.round(cy + rBase * 1.1));
  const spanY = Math.max(1, botY - topY);
  let lifted = 0;

  for (let y = topY; y <= botY; y++) {
    const hNorm = (botY - y) / spanY; // 0 at base, 1 at top
    const funnelHalfW = Math.max(4, Math.round(rBase * (0.45 + hNorm * 0.95)));
    const x0 = Math.max(0, Math.round(cx - funnelHalfW));
    const x1 = Math.min(world.width - 1, Math.round(cx + funnelHalfW));

    for (let x = x0; x <= x1; x++) {
      const i = world.idx(x, y);
      const m = world.grid[i];
      if (m === EMPTY_ID) continue;
      const def = reg.get(m);
      if (!def || def.class === 'solid' || def.class === 'tool') continue;

      const dx = x - cx;
      const pull = (1 - Math.abs(dx) / (funnelHalfW + 1)) * 0.85 + 0.15;
      // Inward pull at bottom, outward fling near top + strong updraft
      const radialDir = hNorm > 0.78 ? Math.sign(dx || (rng() < 0.5 ? -1 : 1)) : -Math.sign(dx || 0);
      const radialForce = hNorm > 0.78 ? 1.8 * pull : 1.15 * pull;
      const swirl = (rng() - 0.5) * 1.4;
      const updraft = -(1.4 + pull * 2.0);

      world.vx[i] = Math.max(-4, Math.min(4, world.vx[i] * 0.4 + radialDir * radialForce + swirl));
      world.vy[i] = Math.max(-4, Math.min(4, world.vy[i] * 0.4 + updraft));
      world.wake(x, y);
      lifted++;
    }
  }

  // Inject swirl into MacroGrid airflow for Pressure/Gas views
  if (macro) {
    const cxChunk = Math.min(macro.chunksX - 1, Math.max(0, Math.floor(cx / world.chunkSize)));
    const cyTop = Math.min(macro.chunksY - 1, Math.max(0, Math.floor(topY / world.chunkSize)));
    const cyBot = Math.min(macro.chunksY - 1, Math.max(0, Math.floor(botY / world.chunkSize)));
    for (let cyc = cyTop; cyc <= cyBot; cyc++) {
      const c = cyc * macro.chunksX + cxChunk;
      macro.airVy[c] = Math.max(-12, Math.min(12, macro.airVy[c] - 3.5));
      macro.airVx[c] = Math.max(-12, Math.min(12, macro.airVx[c] + (cyc % 2 === 0 ? 2.5 : -2.5)));
      macro.pressure[c] = Math.max(-25, Math.min(25, macro.pressure[c] - 2.0));
    }
  }

  if (world.critters?.agents?.length) {
    for (const a of world.critters.agents) {
      if (!a.alive) continue;
      if (Math.abs(a.x - cx) <= rBase && a.y >= topY && a.y <= botY) {
        a.vx = Math.max(-3.5, Math.min(3.5, (cx - a.x) * 0.25 + (rng() - 0.5) * 2));
        a.vy = -2.2;
      }
    }
  }
  return lifted;
}
