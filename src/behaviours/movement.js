import { EMPTY_ID } from '../materials/registry.js';

export function canDisplace(world, srcId, dstId, allowSameClass = true) {
  if (dstId === EMPTY_ID) return true;
  const srcDef = world.registry.get(srcId);
  const dstDef = world.registry.get(dstId);
  if (!srcDef || !dstDef) return false;
  if (dstDef.class === 'solid' || dstDef.class === 'tool' || dstDef.class === 'plant') {
    return false;
  }
  if (dstDef.class === 'gas') {
    return srcDef.class !== 'gas' || (allowSameClass && srcDef.density < dstDef.density);
  }
  if (dstDef.class === 'liquid') {
    return (srcDef.class === 'powder' || (allowSameClass && srcDef.class === 'liquid')) && srcDef.density > dstDef.density;
  }
  return false;
}

function tryDisplace(world, a, b, allowSameClass = true) {
  if (canDisplace(world, world.grid[a], world.grid[b], allowSameClass)) {
    world.swap(a, b);
    return true;
  }
  return false;
}

export function movePowder(world, x, y, i, rng = Math.random) {
  const g = world.gravity ?? 1;
  if (g === 0) {
    return false;
  }

  const ny = y + g;
  if (!world.inside(x, ny)) return false;
  const m = world.grid[i];
  const reg = world.registry;

  // Lightweight flutter for leaves, ash, and snow when falling through air (disabled in vacuum).
  if (!world.physics?.vacuum && world.grid[world.idx(x, ny)] === EMPTY_ID) {
    const isLeaf = m === reg.idOf('leaf');
    const isSnowOrAsh = m === reg.idOf('snow') || m === reg.idOf('ash');
    if ((isLeaf && rng() < 0.55) || (isSnowOrAsh && rng() < 0.2)) {
      const drift = rng() < 0.5 ? -1 : 1;
      if (world.inside(x + drift, ny) && world.grid[world.idx(x + drift, ny)] === EMPTY_ID) {
        world.swap(i, world.idx(x + drift, ny));
        return true;
      }
      return false;
    }
  }

  if (tryDisplace(world, i, world.idx(x, ny))) return true;
  // Only slide diagonally if the cell below is actually settled/supported (prevents mid-air stream gaps).
  if (world.inside(x, ny + g) && world.grid[world.idx(x, ny + g)] === EMPTY_ID) {
    return false;
  }
  const dir = rng() < 0.5 ? -1 : 1;
  for (let k = 0; k < 2; k++) {
    const xx = x + (k ? -dir : dir);
    if (world.inside(xx, ny) && tryDisplace(world, i, world.idx(xx, ny))) {
      return true;
    }
  }
  return false;
}

export function moveLiquid(world, x, y, i, rng = Math.random) {
  const m = world.grid[i];
  const def = world.registry.get(m);
  const spread = Math.max(1, def?.viscosity || 4);
  const g = world.gravity ?? 1;

  if (g === 0) {
    // Zero-G surface tension: coalesce droplets toward neighboring liquid cells.
    let curNeighbors = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === m) {
          curNeighbors++;
        }
      }
    }
    if (curNeighbors < 4) {
      let bestIdx = -1;
      let bestScore = curNeighbors;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (!world.inside(nx, ny)) continue;
          const nj = world.idx(nx, ny);
          if (world.grid[nj] !== EMPTY_ID) continue;
          let nCount = 0;
          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
              const cx = nx + ox;
              const cy = ny + oy;
              if ((cx === x && cy === y) || !world.inside(cx, cy)) continue;
              if (world.grid[world.idx(cx, cy)] === m) nCount++;
            }
          }
          if (nCount > bestScore || (nCount === bestScore && rng() < 0.15)) {
            bestScore = nCount;
            bestIdx = nj;
          }
        }
      }
      if (bestIdx !== -1 && bestScore > curNeighbors) {
        world.swap(i, bestIdx);
        return true;
      }
    }
    return false;
  }

  if (g !== 0) {
    const ny = y + g;
    if (world.inside(x, ny) && tryDisplace(world, i, world.idx(x, ny))) return true;
    const dir = rng() < 0.5 ? -1 : 1;
    if (world.inside(x, ny)) {
      for (let k = 0; k < 2; k++) {
        const xx = x + (k ? -dir : dir);
        if (world.inside(xx, ny) && tryDisplace(world, i, world.idx(xx, ny))) {
          return true;
        }
      }
    }
  }

  const dir = rng() < 0.5 ? -1 : 1;
  // Viscous liquids (e.g. lava with viscosity 1) spread less frequently sideways.
  if (spread === 1 && rng() > 0.35) return false;

  for (let k = 1; k <= spread; k++) {
    const xx = x + dir * k;
    if (!world.inside(xx, y)) break;
    const j = world.idx(xx, y);
    if (!canDisplace(world, m, world.grid[j], true)) break;
    if (k === spread || rng() < 0.3) {
      world.swap(i, j);
      return true;
    }
  }

  // Fluid pressure / U-tube equalization: if liquid is above this cell, push into a lower connected column.
  if (g === 1 && y > 0 && world.registry.get(world.grid[i - world.width])?.class === 'liquid') {
    for (let s = 0; s < 2; s++) {
      const step = s === 0 ? dir : -dir;
      for (let k = 1; k <= 12; k++) {
        const xx = x + step * k;
        if (!world.inside(xx, y)) break;
        const cellId = world.grid[world.idx(xx, y)];
        if (world.registry.get(cellId)?.class !== 'liquid') break;
        if (world.grid[world.idx(xx, y - 1)] === EMPTY_ID) {
          world.swap(i - world.width, world.idx(xx, y - 1));
          return true;
        }
      }
    }
  }
  return false;
}

export function moveGas(world, x, y, i, rng = Math.random) {
  const m = world.grid[i];
  const co2Id = world.registry.idOf('co2');
  const g = world.gravity ?? 1;

  if (g === 0) {
    if (world.physics?.selfGravity) {
      let gasNeighbors = 0;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (ox === 0 && oy === 0) continue;
          const nx = x + ox;
          const ny = y + oy;
          if (!world.inside(nx, ny)) continue;
          const nid = world.grid[world.idx(nx, ny)];
          if (nid !== 0 && world.registry.get(nid)?.class === 'gas') {
            gasNeighbors++;
          }
        }
      }
      if (gasNeighbors >= 4) return false;
    }
    const dx = rng() < 0.5 ? -1 : 1;
    if (world.inside(x + dx, y) && tryDisplace(world, i, world.idx(x + dx, y))) return true;
    return false;
  }

  // CO2 is denser than air and drifts in gravity direction; lighter gases move opposite gravity.
  const dy = m === co2Id ? g : -g;
  const ny = y + dy;
  if (world.inside(x, ny) && tryDisplace(world, i, world.idx(x, ny))) return true;
  const dir = rng() < 0.5 ? -1 : 1;
  if (world.inside(x + dir, y) && tryDisplace(world, i, world.idx(x + dir, y))) {
    return true;
  }
  return false;
}
