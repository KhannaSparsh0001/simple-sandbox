import { EMPTY_ID } from '../materials/registry.js';

/**
 * Lightweight, capped overlay particle system for fast Photons (4 px/tick)
 * and ghost Neutrinos without occupying grid cells.
 */
export class ParticleOverlay {
  constructor(maxParticles = 600) {
    this.maxParticles = maxParticles;
    this.items = [];
  }

  clear() {
    this.items.length = 0;
  }

  spawn(x, y, vx, vy, kind = 'photon', life = 60) {
    if (this.items.length >= this.maxParticles) {
      this.items.shift();
    }
    this.items.push({ x, y, vx, vy, kind, life });
  }

  step(world, macro = null, rng = Math.random) {
    if (this.items.length === 0) return;
    const reg = world.registry;
    const mirrorId = reg.idOf('mirror');
    const glassId = reg.idOf('glass');
    const crystalId = reg.idOf('crystal');
    const bhId = reg.idOf('blackhole');
    const ironId = reg.idOf('iron');
    const protonId = reg.idOf('proton');
    const electronId = reg.idOf('electron');
    const portalId = reg.idOf('portal');
    const portals = world._portals || [];
    const attractors = macro?.attractors || [];

    for (let k = this.items.length - 1; k >= 0; k--) {
      const p = this.items[k];
      p.life--;
      if (p.life <= 0) {
        this.items.splice(k, 1);
        continue;
      }

      if (p.kind === 'neutrino') {
        p.x += p.vx;
        p.y += p.vy;
        const ix = Math.round(p.x);
        const iy = Math.round(p.y);
        if (!world.inside(ix, iy)) {
          this.items.splice(k, 1);
        }
        continue;
      }

      // Photon: gentle gravitational lensing near compact attractors, then 4 sub-steps at 4 px/tick
      if (attractors.length > 0) {
        for (let a = 0; a < attractors.length; a++) {
          const att = attractors[a];
          if (att.mass <= 0) continue;
          const dx = att.x - p.x;
          const dy = att.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 2 && d2 <= 400) {
            const invD = 1 / Math.sqrt(d2);
            const pull = Math.min(0.6, (att.mass * 0.00008) / (d2 + 2));
            p.vx += dx * invD * pull;
            p.vy += dy * invD * pull;
          }
        }
        const spd = Math.hypot(p.vx, p.vy) || 1;
        p.vx = (p.vx / spd) * 4;
        p.vy = (p.vy / spd) * 4;
      }

      let alive = true;
      const sx = p.vx * 0.25;
      const sy = p.vy * 0.25;
      for (let sub = 0; sub < 4; sub++) {
        const nx = p.x + sx;
        const ny = p.y + sy;
        const ix = Math.round(nx);
        const iy = Math.round(ny);
        if (!world.inside(ix, iy)) {
          alive = false;
          break;
        }
        const cell = world.grid[world.idx(ix, iy)];
        if (cell === EMPTY_ID || cell === glassId || cell === crystalId) {
          p.x = nx;
          p.y = ny;
          continue;
        }
        if (cell === mirrorId) {
          if (world.physics?.selfGravity) {
            const mj = world.idx(ix, iy);
            world.vx[mj] = Math.max(-3, Math.min(3, world.vx[mj] + Math.sign(p.vx) * 0.25));
            world.vy[mj] = Math.max(-3, Math.min(3, world.vy[mj] + Math.sign(p.vy) * 0.25));
            world.wake(ix, iy);
          }
          const prevX = Math.round(p.x);
          const prevY = Math.round(p.y);
          const hitX = ix !== prevX && world.inside(ix, prevY) && world.grid[world.idx(ix, prevY)] === mirrorId;
          const hitY = iy !== prevY && world.inside(prevX, iy) && world.grid[world.idx(prevX, iy)] === mirrorId;
          if (hitX) p.vx = -p.vx;
          if (hitY) p.vy = -p.vy;
          if (!hitX && !hitY) {
            p.vx = -p.vx;
            p.vy = -p.vy;
          }
          break;
        }
        if (cell === bhId) {
          alive = false;
          break;
        }
        if (cell === portalId && portals.length >= 2) {
          let dest = null;
          let bestD2 = Infinity;
          for (let pi = 0; pi < portals.length; pi++) {
            const cand = portals[pi];
            const d2 = (cand.x - ix) * (cand.x - ix) + (cand.y - iy) * (cand.y - iy);
            if (d2 > 4 && d2 < bestD2) {
              bestD2 = d2;
              dest = cand;
            }
          }
          if (dest) {
            p.x = dest.x + p.vx * 0.5;
            p.y = dest.y + p.vy * 0.5;
            break;
          }
        }
        const def = reg.get(cell);
        if (cell === ironId && protonId > 0 && electronId > 0 && rng() < 0.05) {
          // Pair production (E = mc^2) near heavy nucleus
          const e1x = Math.round(p.x);
          const e1y = Math.round(p.y);
          if (world.inside(e1x, e1y) && world.grid[world.idx(e1x, e1y)] === EMPTY_ID) {
            world.setCell(e1x, e1y, electronId);
            world.heat[world.idx(e1x, e1y)] = 750;
            world.vx[world.idx(e1x, e1y)] = -p.vx * 0.4;
            world.vy[world.idx(e1x, e1y)] = -p.vy * 0.4;
          }
          if (world.inside(e1x, e1y - 1) && world.grid[world.idx(e1x, e1y - 1)] === EMPTY_ID) {
            world.setCell(e1x, e1y - 1, protonId);
            world.heat[world.idx(e1x, e1y - 1)] = 750;
          }
          alive = false;
          break;
        }
        if (def && (def.class === 'solid' || def.class === 'tool')) {
          const j = world.idx(ix, iy);
          world.heat[j] = Math.min(2500, world.heat[j] + 2);
          alive = false;
          break;
        }
        p.x = nx;
        p.y = ny;
      }
      if (!alive) {
        this.items.splice(k, 1);
      }
    }
  }
}
