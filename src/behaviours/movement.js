import { EMPTY_ID } from '../materials/registry.js';

function swapIfEmpty(world, a, b) {
  if (world.grid[b] === EMPTY_ID) {
    world.swap(a, b);
    return true;
  }
  return false;
}

export function movePowder(world, x, y, i, rng = Math.random) {
  if (y + 1 >= world.height) return false;
  if (swapIfEmpty(world, i, i + world.width)) return true;
  const dir = rng() < 0.5 ? -1 : 1;
  for (let k = 0; k < 2; k++) {
    const xx = x + (k ? -dir : dir);
    if (world.inside(xx, y + 1) && swapIfEmpty(world, i, world.idx(xx, y + 1))) {
      return true;
    }
  }
  return false;
}

export function moveLiquid(world, x, y, i, rng = Math.random) {
  if (y + 1 < world.height && swapIfEmpty(world, i, i + world.width)) return true;
  const dir = rng() < 0.5 ? -1 : 1;
  if (y + 1 < world.height) {
    for (let k = 0; k < 2; k++) {
      const xx = x + (k ? -dir : dir);
      if (world.inside(xx, y + 1) && swapIfEmpty(world, i, world.idx(xx, y + 1))) {
        return true;
      }
    }
  }
  for (let k = 1; k <= 4; k++) {
    const xx = x + dir * k;
    if (!world.inside(xx, y) || world.grid[world.idx(xx, y)] !== EMPTY_ID) break;
    if (k === 4 || rng() < 0.25) {
      world.swap(i, world.idx(xx, y));
      return true;
    }
  }
  return false;
}

export function moveGas(world, x, y, i, rng = Math.random) {
  if (y > 0 && swapIfEmpty(world, i, i - world.width)) return true;
  const dir = rng() < 0.5 ? -1 : 1;
  if (world.inside(x + dir, y) && swapIfEmpty(world, i, world.idx(x + dir, y))) {
    return true;
  }
  return false;
}
