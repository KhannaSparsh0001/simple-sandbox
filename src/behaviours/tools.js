import { EMPTY_ID } from '../materials/registry.js';
import { igniteCell } from './reactions.js';

export function updateToolCell(world, x, y, tick, rng = Math.random, portals = []) {
  const i = world.idx(x, y);
  const m = world.grid[i];
  const reg = world.registry;

  const heaterId = reg.idOf('heater');
  const coolerId = reg.idOf('cooler');
  const fanId = reg.idOf('fan');
  const generatorId = reg.idOf('generator');
  const batteryId = reg.idOf('battery');
  const laserId = reg.idOf('laser');
  const magnetId = reg.idOf('magnet');
  const pumpId = reg.idOf('pump');
  const blackholeId = reg.idOf('blackhole');
  const voidId = reg.idOf('void');
  const portalId = reg.idOf('portal');
  const switchId = reg.idOf('switch');
  const doorId = reg.idOf('door');
  const plateId = reg.idOf('pressure_plate');
  const sensorId = reg.idOf('sensor');
  const conveyorId = reg.idOf('conveyor');
  const timerId = reg.idOf('timer');
  const pistonId = reg.idOf('piston');

  function emitPulse() {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const targetDef = reg.get(world.grid[j]);
        if (targetDef && targetDef.conductivity > 0 && world.state[j] === 0) {
          world.state[j] = 6;
        }
      }
    }
  }

  if (m === heaterId || m === coolerId) {
    const delta = m === heaterId ? 1.2 : -1.2;
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy)) {
          world.heat[world.idx(xx, yy)] += delta;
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
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = 1; dx <= 6; dx++) {
        const xx = x + dx;
        const yy = y + dy;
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
        if (isLight && xx + 1 < world.width && world.grid[j + 1] === EMPTY_ID) {
          world.swap(j, j + 1);
        }
      }
    }
    return;
  }

  if (m === generatorId || m === batteryId) {
    if (tick % 12 !== 0) return;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const targetDef = reg.get(world.grid[j]);
        if (targetDef && targetDef.conductivity > 0 && world.state[j] === 0) {
          world.state[j] = 6;
        }
      }
    }
    return;
  }

  if (m === laserId) {
    if (tick % 4 !== 0) return;
    const stoneId = reg.idOf('stone');
    const metalId = reg.idOf('metal');
    for (let xx = x + 1; xx < Math.min(world.width, x + 35); xx++) {
      const j = world.idx(xx, y);
      world.heat[j] += 40;
      igniteCell(world, j, rng);
      if (world.grid[j] === stoneId || world.grid[j] === metalId) break;
    }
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
    const waterId = reg.idOf('water');
    if (y > 0 && y + 1 < world.height) {
      const above = world.idx(x, y - 1);
      const below = world.idx(x, y + 1);
      if (world.grid[above] === EMPTY_ID && world.grid[below] === waterId) {
        world.grid[above] = waterId;
        world.grid[below] = EMPTY_ID;
      }
    }
    return;
  }

  if (m === blackholeId) {
    const wallId = reg.idOf('wall');
    for (let dy = -8; dy <= 8; dy++) {
      for (let dx = -8; dx <= 8; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy) || (!dx && !dy)) continue;
        const j = world.idx(xx, yy);
        if (world.grid[j] !== EMPTY_ID && world.grid[j] !== wallId && rng() < 0.025) {
          const tx = xx - Math.sign(dx);
          const ty = yy - Math.sign(dy);
          if (world.inside(tx, ty) && world.grid[world.idx(tx, ty)] === EMPTY_ID) {
            world.swap(j, world.idx(tx, ty));
          } else if (Math.abs(dx) + Math.abs(dy) < 2) {
            world.grid[j] = EMPTY_ID;
          }
        }
      }
    }
    return;
  }

  if (m === voidId) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && !(dx === 0 && dy === 0)) {
          const j = world.idx(xx, yy);
          world.grid[j] = EMPTY_ID;
          world.life[j] = 0;
        }
      }
    }
    return;
  }

  if (m === portalId && tick % 5 === 0) {
    // Find nearest other portal cell if one exists; fall back to horizontal wrap.
    let destPortal = null;
    let bestDist = Infinity;
    for (let p = 0; p < portals.length; p++) {
      const cand = portals[p];
      if (cand.x === x && cand.y === y) continue;
      const d2 = (cand.x - x) * (cand.x - x) + (cand.y - y) * (cand.y - y);
      if (d2 > 4 && d2 < bestDist) {
        bestDist = d2;
        destPortal = cand;
      }
    }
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
    // Switch passes power when energized (state >= 4) and propagates to neighbors.
    if (world.state[i] >= 4) {
      emitPulse();
      world.state[i]--;
    } else if (world.state[i] > 0) {
      world.state[i]--;
    }
    return;
  }

  if (m === doorId) {
    // Powered door (state >= 4) lets matter above pass through to below.
    if (world.state[i] >= 4) {
      emitPulse();
      if (y > 0 && y + 1 < world.height) {
        const above = world.idx(x, y - 1);
        const below = world.idx(x, y + 1);
        const aboveDef = reg.get(world.grid[above]);
        if (aboveDef && aboveDef.class !== 'tool' && world.grid[below] === EMPTY_ID) {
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
      if (!world.updated[above] && aboveDef && aboveDef.class !== 'tool') {
        emitPulse();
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
          if ((nDef && nDef.class !== 'tool' && nDef.conductivity === 0) || world.heat[j] > 60) {
            triggered = true;
            break;
          }
        }
      }
    }
    if (triggered) emitPulse();
    return;
  }

  if (m === conveyorId) {
    if (tick % 2 === 0 && y > 0 && x + 1 < world.width) {
      const above = world.idx(x, y - 1);
      const aboveDef = reg.get(world.grid[above]);
      if (!world.updated[above] && aboveDef && aboveDef.class !== 'tool') {
        const dest = world.idx(x + 1, y - 1);
        if (world.grid[dest] === EMPTY_ID) {
          world.swap(above, dest);
        }
      }
    }
    return;
  }

  if (m === timerId) {
    if (tick % 20 === 0) emitPulse();
    return;
  }

  if (m === pistonId) {
    if (world.state[i] >= 4 && y > 1) {
      const above = world.idx(x, y - 1);
      const target = world.idx(x, y - 2);
      const aboveDef = reg.get(world.grid[above]);
      if (aboveDef && aboveDef.class !== 'tool' && world.grid[target] === EMPTY_ID) {
        world.swap(above, target);
      }
    }
    if (world.state[i] > 0) world.state[i]--;
  }
}
