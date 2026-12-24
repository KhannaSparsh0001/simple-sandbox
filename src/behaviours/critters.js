import { EMPTY_ID } from '../materials/registry.js';

export function updateCritterCell(world, x, y, tick, rng = Math.random) {
  const i = world.idx(x, y);
  const m = world.grid[i];
  const reg = world.registry;

  if (world.life[i] === 0) {
    world.life[i] = 180;
  }

  const fireId = reg.idOf('fire');
  const lavaId = reg.idOf('lava');
  const acidId = reg.idOf('acid');
  const tardigradeId = reg.idOf('tardigrade');

  // Hazard check: extreme temperature or adjacent fire/lava/acid kills critters (Tardigrade survives cold/vacuum).
  if (world.heat[i] > 65 || (m !== tardigradeId && world.heat[i] < -10)) {
    world.grid[i] = EMPTY_ID;
    world.life[i] = 0;
    world.state[i] = 0;
    return;
  }
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx;
      const yy = y + dy;
      if (!world.inside(xx, yy)) continue;
      const v = world.grid[world.idx(xx, yy)];
      if (v === fireId || v === lavaId || v === acidId) {
        world.grid[i] = EMPTY_ID;
        world.life[i] = 0;
        world.state[i] = 0;
        return;
      }
    }
  }

  const antId = reg.idOf('ant');
  const fishId = reg.idOf('fish');
  const fireflyId = reg.idOf('firefly');
  const wormId = reg.idOf('worm');
  const frogId = reg.idOf('frog');
  const beeId = reg.idOf('bee');
  const spiderId = reg.idOf('spider');
  const webId = reg.idOf('web');
  const g = world.gravity ?? 1;

  if (m === antId) {
    // Fall along gravity if unsupported.
    if (g !== 0 && world.inside(x, y + g) && world.grid[world.idx(x, y + g)] === EMPTY_ID) {
      world.swap(i, world.idx(x, y + g));
      return;
    }

    const seedId = reg.idOf('seed');
    const leafId = reg.idOf('leaf');
    const dirtId = reg.idOf('dirt');
    if (!(world.state[i] & 2)) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if ((world.grid[j] === seedId || world.grid[j] === leafId) && rng() < 0.25) {
            world.grid[j] = EMPTY_ID;
            world.state[i] |= 2;
            break;
          }
        }
      }
    } else if (g !== 0 && world.inside(x, y + g) && world.grid[world.idx(x, y + g)] === dirtId && rng() < 0.05) {
      let nearbyAnts = 0;
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          if (world.inside(x + dx, y + dy) && world.grid[world.idx(x + dx, y + dy)] === antId) nearbyAnts++;
        }
      }
      if (nearbyAnts < 3 && y > 0 && world.grid[world.idx(x, y - g)] === EMPTY_ID) {
        world.setCell(x, y - g, antId, 180, world.state[i] ^ 1);
        world.state[i] &= ~2;
      }
    }

    const dir = (world.state[i] & 1) ? -1 : 1;
    // Lookahead 2 cells for hazards (fire, lava, acid) and turn around before walking into them.
    for (let step = 1; step <= 2; step++) {
      const hx = x + dir * step;
      if (world.inside(hx, y)) {
        const hv = world.grid[world.idx(hx, y)];
        if (hv === fireId || hv === lavaId || hv === acidId) {
          world.state[i] ^= 1;
          return;
        }
      }
    }
    const nx = x + dir;
    if (world.inside(nx, y)) {
      const ahead = world.idx(nx, y);
      if (world.grid[ahead] === EMPTY_ID) {
        world.swap(i, ahead);
        return;
      }
      // Climb 1-cell ledge opposite to gravity if space is clear.
      const climbY = g !== 0 ? y - g : y - 1;
      if (world.inside(x, climbY) && world.grid[world.idx(x, climbY)] === EMPTY_ID && world.grid[world.idx(nx, climbY)] === EMPTY_ID) {
        world.swap(i, world.idx(nx, climbY));
        return;
      }
    }
    world.state[i] ^= 1;
    return;
  }

  if (m === fishId) {
    const waterId = reg.idOf('water');
    const algaeId = reg.idOf('algae');
    const waterNeighbors = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        if (world.grid[j] === algaeId && rng() < 0.2) {
          world.grid[j] = waterId;
          world.life[i] = Math.min(255, world.life[i] + 40);
          if (world.life[i] > 235) {
            let nearbyFish = 0;
            for (let sy = -3; sy <= 3; sy++) {
              for (let sx = -3; sx <= 3; sx++) {
                if (world.inside(x + sx, y + sy) && world.grid[world.idx(x + sx, y + sy)] === fishId) nearbyFish++;
              }
            }
            if (nearbyFish < 3) {
              world.setCell(xx, yy, fishId, 140, rng() < 0.5 ? 0 : 1);
              world.life[i] = 140;
              continue;
            }
          }
        }
        if (world.grid[j] === waterId) {
          waterNeighbors.push({ x: xx, y: yy, j });
        }
      }
    }

    if (waterNeighbors.length === 0) {
      // Stranded out of water: lose life and flop.
      if (world.life[i] <= 5) {
        world.grid[i] = EMPTY_ID;
        world.life[i] = 0;
        world.state[i] = 0;
        return;
      }
      world.life[i] -= 5;
      if (g !== 0 && world.inside(x, y + g) && world.grid[world.idx(x, y + g)] === EMPTY_ID) {
        world.swap(i, world.idx(x, y + g));
      } else if (rng() < 0.35) {
        const hop = rng() < 0.5 ? -1 : 1;
        if (world.inside(x + hop, y) && world.grid[world.idx(x + hop, y)] === EMPTY_ID) {
          world.swap(i, world.idx(x + hop, y));
        }
      }
      return;
    }

    const dir = (world.state[i] & 1) ? -1 : 1;
    // Lookahead up to 3 cells for algae to steer toward food.
    let foodBias = dir;
    let bestFoodD2 = Infinity;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const fx = x + dx;
        const fy = y + dy;
        if (!world.inside(fx, fy)) continue;
        if (world.grid[world.idx(fx, fy)] === algaeId) {
          const d2 = dx * dx + dy * dy;
          if (d2 < bestFoodD2) {
            bestFoodD2 = d2;
            foodBias = Math.sign(dx) || dir;
          }
        }
      }
    }
    const preferred = waterNeighbors.find((n) => n.x === x + foodBias && n.y === y) || waterNeighbors.find((n) => n.x === x + dir && n.y === y);
    const chosen = preferred && rng() < 0.75 ? preferred : waterNeighbors[Math.floor(rng() * waterNeighbors.length)];
    if (chosen) {
      if (chosen.x < x) world.state[i] |= 1;
      else if (chosen.x > x) world.state[i] &= ~1;
      world.swap(i, chosen.j);
    }
    return;
  }

  if (m === fireflyId) {
    if (tick % 8 === 0) {
      world.state[i] ^= 4;
    }
    const airMoves = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === EMPTY_ID) {
          airMoves.push(world.idx(xx, yy));
        }
      }
    }
    if (airMoves.length > 0 && rng() < 0.75) {
      world.swap(i, airMoves[Math.floor(rng() * airMoves.length)]);
    }
    return;
  }

  if (m === wormId) {
    const dirtId = reg.idOf('dirt');
    const clayId = reg.idOf('clay');
    const mushroomId = reg.idOf('mushroom');
    const soilTargets = [];
    let touchingSoil = false;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === mushroomId && rng() < 0.15) {
          world.grid[j] = EMPTY_ID;
          world.life[i] = Math.min(255, world.life[i] + 30);
        }
        if (v === dirtId || v === clayId) {
          touchingSoil = true;
          soilTargets.push(j);
        }
      }
    }

    if (!touchingSoil && g !== 0 && world.inside(x, y + g) && world.grid[world.idx(x, y + g)] === EMPTY_ID) {
      world.swap(i, world.idx(x, y + g));
      return;
    }

    if (soilTargets.length > 0 && rng() < 0.35) {
      world.swap(i, soilTargets[Math.floor(rng() * soilTargets.length)]);
    } else if (rng() < 0.25) {
      const dir = rng() < 0.5 ? -1 : 1;
      if (world.inside(x + dir, y) && world.grid[world.idx(x + dir, y)] === EMPTY_ID) {
        world.swap(i, world.idx(x + dir, y));
      }
    }
    return;
  }

  if (m === frogId) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === antId || v === fireflyId) {
          world.grid[j] = EMPTY_ID;
          world.life[i] = Math.min(255, world.life[i] + 60);
          world.swap(i, j);
          return;
        }
      }
    }
    const waterId = reg.idOf('water');
    if (g !== 0 && world.inside(x, y + g) && world.grid[world.idx(x, y + g)] === EMPTY_ID) {
      world.swap(i, world.idx(x, y + g));
      return;
    }
    const dir = rng() < 0.5 ? -1 : 1;
    const hopY = rng() < 0.3 ? y - g : y;
    if (world.inside(x + dir, hopY)) {
      const dest = world.idx(x + dir, hopY);
      const dv = world.grid[dest];
      if (dv === EMPTY_ID || dv === waterId) {
        world.swap(i, dest);
      }
    }
    return;
  }

  if (m === beeId) {
    const plantId = reg.idOf('plant');
    const leafId = reg.idOf('leaf');
    const seedId = reg.idOf('seed');
    const woodId = reg.idOf('wood');
    const honeyId = reg.idOf('honey');
    const airMoves = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === EMPTY_ID) {
          airMoves.push(j);
        } else if ((v === plantId || v === leafId) && rng() < 0.2 && yy + 1 < world.height && world.grid[world.idx(xx, yy + 1)] === EMPTY_ID) {
          world.grid[world.idx(xx, yy + 1)] = seedId;
          world.wake(xx, yy + 1);
        } else if (v === woodId && rng() < 0.1 && yy + 1 < world.height && world.grid[world.idx(xx, yy + 1)] === EMPTY_ID) {
          world.grid[world.idx(xx, yy + 1)] = honeyId;
          world.wake(xx, yy + 1);
        }
      }
    }
    if (airMoves.length > 0 && rng() < 0.75) {
      world.swap(i, airMoves[Math.floor(rng() * airMoves.length)]);
    }
    return;
  }

  // Fallback movement for custom critter species spawned in Cell mode
  const customDef = reg.get(m);
  if (customDef?.class === 'critter') {
    const hab = customDef.habitat || 'land';
    if (hab === 'air') {
      const dx = rng() < 0.34 ? -1 : rng() < 0.5 ? 1 : 0;
      const dy = rng() < 0.34 ? -1 : rng() < 0.5 ? 1 : 0;
      if (world.inside(x + dx, y + dy) && world.grid[world.idx(x + dx, y + dy)] === EMPTY_ID) {
        world.swap(i, world.idx(x + dx, y + dy));
      }
    } else if (hab === 'water') {
      const waterId = reg.idOf('water');
      const dx = rng() < 0.5 ? -1 : 1;
      if (world.inside(x + dx, y) && world.grid[world.idx(x + dx, y)] === waterId) {
        world.swap(i, world.idx(x + dx, y));
      }
    } else {
      if (g !== 0 && world.inside(x, y + g) && world.grid[world.idx(x, y + g)] === EMPTY_ID) {
        world.swap(i, world.idx(x, y + g));
        return;
      }
      const dir = rng() < 0.5 ? -1 : 1;
      if (world.inside(x + dir, y) && world.grid[world.idx(x + dir, y)] === EMPTY_ID) {
        world.swap(i, world.idx(x + dir, y));
      }
    }
  }
}
