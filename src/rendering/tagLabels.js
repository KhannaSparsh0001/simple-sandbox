import { EMPTY_ID } from '../materials/registry.js';

/**
 * Collect the nearest cell for each distinct material within `radius` of (cx, cy).
 * Used by the Cursor X-Ray Tag Lens ("tags" view mode).
 */
export function collectCursorTags(world, cx, cy, radius = 25, maxTags = 8) {
  const bestByMat = new Map();
  const r2 = radius * radius;
  const minX = Math.max(0, cx - radius);
  const maxX = Math.min(world.width - 1, cx + radius);
  const minY = Math.max(0, cy - radius);
  const maxY = Math.min(world.height - 1, cy + radius);

  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const m = world.grid[world.idx(x, y)];
      if (m === EMPTY_ID) continue;
      const prev = bestByMat.get(m);
      if (!prev || d2 < prev.d2) {
        const def = world.registry.get(m);
        bestByMat.set(m, {
          id: m,
          name: def?.name || `#${m}`,
          color: def?.color || '#cbd5e1',
          x,
          y,
          d2,
        });
      }
    }
  }

  return Array.from(bestByMat.values())
    .sort((a, b) => a.d2 - b.d2)
    .slice(0, maxTags);
}
