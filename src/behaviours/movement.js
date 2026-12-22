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
  if (y + 1 >= world.height) return false;
  const m = world.grid[i];
  const reg = world.registry;

  // Lightweight flutter for leaves, ash, and snow when falling through air.
  if (world.grid[i + world.width] === EMPTY_ID) {
    const isLeaf = m === reg.idOf('leaf');
    const isSnowOrAsh = m === reg.idOf('snow') || m === reg.idOf('ash');
    if ((isLeaf && rng() < 0.55) || (isSnowOrAsh && rng() < 0.2)) {
      const drift = rng() < 0.5 ? -1 : 1;
      if (world.inside(x + drift, y + 1) && world.grid[world.idx(x + drift, y + 1)] === EMPTY_ID) {
        world.swap(i, world.idx(x + drift, y + 1));
        return true;
      }
      return false;
    }
  }

  if (tryDisplace(world, i, i + world.width)) return true;
  const dir = rng() < 0.5 ? -1 : 1;
  for (let k = 0; k < 2; k++) {
    const xx = x + (k ? -dir : dir);
    if (world.inside(xx, y + 1) && tryDisplace(world, i, world.idx(xx, y + 1))) {
      return true;
    }
  }
  return false;
}

export function moveLiquid(world, x, y, i, rng = Math.random) {
  const m = world.grid[i];
  const def = world.registry.get(m);
  const spread = Math.max(1, def?.viscosity || 4);

  if (y + 1 < world.height && tryDisplace(world, i, i + world.width)) return true;
  const dir = rng() < 0.5 ? -1 : 1;
  if (y + 1 < world.height) {
    for (let k = 0; k < 2; k++) {
      const xx = x + (k ? -dir : dir);
      if (world.inside(xx, y + 1) && tryDisplace(world, i, world.idx(xx, y + 1))) {
        return true;
      }
    }
  }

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
  return false;
}

export function moveGas(world, x, y, i, rng = Math.random) {
  const m = world.grid[i];
  const co2Id = world.registry.idOf('co2');

  // CO2 is denser than air and drifts downward instead of rising.
  if (m === co2Id) {
    if (y + 1 < world.height) {
      const below = i + world.width;
      const belowId = world.grid[below];
      if (belowId === EMPTY_ID || (world.registry.get(belowId)?.class === 'gas' && world.registry.get(belowId).density < 18)) {
        world.swap(i, below);
        return true;
      }
    }
    const dir = rng() < 0.5 ? -1 : 1;
    if (world.inside(x + dir, y) && world.grid[world.idx(x + dir, y)] === EMPTY_ID) {
      world.swap(i, world.idx(x + dir, y));
      return true;
    }
    return false;
  }

  if (y > 0 && tryDisplace(world, i, i - world.width)) return true;
  const dir = rng() < 0.5 ? -1 : 1;
  if (world.inside(x + dir, y) && tryDisplace(world, i, world.idx(x + dir, y))) {
    return true;
  }
  return false;
}
