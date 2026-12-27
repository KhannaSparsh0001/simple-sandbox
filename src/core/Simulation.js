import { AMBIENT_TEMP, EMPTY_ID, MAX_TEMP } from '../materials/registry.js';
import { resolvePhaseTransition, updateMaterialCell } from '../behaviours/reactions.js';
import { updateCritterCell } from '../behaviours/critters.js';
import { updateToolCell } from '../behaviours/tools.js';
import { MacroGrid } from './MacroGrid.js';

/**
 * Deterministic 6-step simulation tick pipeline:
 * 1. Apply queued user edits
 * 2. Update temperature relaxation
 * 3. Update special tools and devices
 * 4. Update material movement and reactions (bottom-up for non-gas, top-down for gas)
 * 5. Resolve phase transitions
 * (Step 6: Render is handled externally by Renderer)
 */
export class Simulation {
  constructor(world, rng = Math.random) {
    this.world = world;
    this.rng = rng;
    this.tick = 0;
    this.editQueue = [];
    this.macro = new MacroGrid(world.chunksX, world.chunksY, world.chunkSize);
  }

  queueEdit(fn) {
    this.editQueue.push(fn);
  }

  step() {
    const w = this.world;
    const reg = w.registry;
    this.tick++;
    w.updated.fill(0);

    // 1. Apply queued user edits.
    while (this.editQueue.length > 0) {
      const edit = this.editQueue.shift();
      edit(w);
    }

    w._macro = this.macro;
    if (this.macro.ripples.length > 0) this.macro.stepRipples();
    if (w.physics?.selfGravity || w.physics?.pressureEnabled || w.physics?.emEnabled) {
      this.macro.aggregateFromWorld(w);
    }
    if (w.physics?.pressureEnabled) {
      this.macro.stepPressure();
      for (let c = 0; c < this.macro.size; c++) {
        if (Math.abs(this.macro.airVx[c]) > 0.35 || Math.abs(this.macro.airVy[c]) > 0.35 || Math.abs(this.macro.pressure[c]) > 2) {
          w.activeChunks[c] = 1;
        }
      }
    }
    if (w.physics?.selfGravity) {
      this.macro.stepSelfGravity(w.physics?.selfGravityStrength ?? 1);
      for (let c = 0; c < this.macro.size; c++) {
        if (Math.abs(this.macro.gx[c]) > 0.02 || Math.abs(this.macro.gy[c]) > 0.02) {
          w.activeChunks[c] = 1;
        }
      }
      for (let a = 0; a < this.macro.attractors.length; a++) {
        const att = this.macro.attractors[a];
        w.activeChunks[this.macro.cellToChunk(att.x, att.y)] = 1;
      }
    }
    if (w.physics?.emEnabled) {
      this.macro.stepEM();
      for (let c = 0; c < this.macro.size; c++) {
        if (Math.abs(this.macro.ex[c]) > 0.04 || Math.abs(this.macro.ey[c]) > 0.04) {
          w.activeChunks[c] = 1;
        }
      }
    }
    w.particles?.step(w, this.macro, this.rng);

    w.nextActiveChunks.fill(0);

    // 2. Thermal conduction (pairwise symmetric flux) and ambient relaxation on active chunks.
    const tScale = w.physics?.thermalScale ?? 1;
    const vac = Boolean(w.physics?.vacuum);
    if (tScale > 0) {
      for (let cy = 0; cy < w.chunksY; cy++) {
        for (let cx = 0; cx < w.chunksX; cx++) {
          if (!w.activeChunks[cy * w.chunksX + cx]) continue;
          const y0 = cy * w.chunkSize;
          const y1 = Math.min(w.height, y0 + w.chunkSize);
          const x0 = cx * w.chunkSize;
          const x1 = Math.min(w.width, x0 + w.chunkSize);
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
              const i = w.idx(x, y);
              const mA = w.grid[i];
              if (vac && mA === EMPTY_ID) continue;
              const kA = reg.get(mA)?.thermalConductivity ?? 0.04;
              if (x + 1 < w.width) {
                const r = i + 1;
                const mB = w.grid[r];
                if (!vac || mB !== EMPTY_ID) {
                  const kB = reg.get(mB)?.thermalConductivity ?? 0.04;
                  const flux = (w.heat[r] - w.heat[i]) * Math.min(kA, kB) * 0.15 * tScale;
                  if (Math.abs(flux) > 0.01) {
                    w.heat[i] += flux;
                    w.heat[r] -= flux;
                    w.nextActiveChunks[cy * w.chunksX + cx] = 1;
                  }
                }
              }
              if (y + 1 < w.height) {
                const d = i + w.width;
                const mB = w.grid[d];
                if (!vac || mB !== EMPTY_ID) {
                  const kB = reg.get(mB)?.thermalConductivity ?? 0.04;
                  const flux = (w.heat[d] - w.heat[i]) * Math.min(kA, kB) * 0.15 * tScale;
                  if (Math.abs(flux) > 0.01) {
                    w.heat[i] += flux;
                    w.heat[d] -= flux;
                    w.nextActiveChunks[cy * w.chunksX + cx] = 1;
                  }
                }
              }
            }
          }
        }
      }
    }
    if (!w.physics?.vacuum && this.tick % 3 === 0) {
      const amb = w.ambientTemp ?? AMBIENT_TEMP;
      for (let cy = 0; cy < w.chunksY; cy++) {
        for (let cx = 0; cx < w.chunksX; cx++) {
          if (!w.activeChunks[cy * w.chunksX + cx]) continue;
          const y0 = cy * w.chunkSize;
          const y1 = Math.min(w.height, y0 + w.chunkSize);
          const x0 = cx * w.chunkSize;
          const x1 = Math.min(w.width, x0 + w.chunkSize);
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
              const i = w.idx(x, y);
              w.heat[i] = Math.max(-270, Math.min(MAX_TEMP, w.heat[i] + (amb - w.heat[i]) * 0.01));
              if (Math.abs(w.heat[i] - amb) > 1.5) {
                w.nextActiveChunks[cy * w.chunksX + cx] = 1;
              }
            }
          }
        }
      }
    } else if (w.physics?.vacuum) {
      // Empty vacuum cells hold no matter, so clear residual ghost heat to ambientTemp (-200C in Space).
      const amb = w.ambientTemp ?? -200;
      for (let cy = 0; cy < w.chunksY; cy++) {
        for (let cx = 0; cx < w.chunksX; cx++) {
          if (!w.activeChunks[cy * w.chunksX + cx]) continue;
          const y0 = cy * w.chunkSize;
          const y1 = Math.min(w.height, y0 + w.chunkSize);
          const x0 = cx * w.chunkSize;
          const x1 = Math.min(w.width, x0 + w.chunkSize);
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
              const i = w.idx(x, y);
              if (w.grid[i] === EMPTY_ID) w.heat[i] = amb;
              else if (w.heat[i] > 200) {
                w.heat[i] -= (w.heat[i] - 200) * 0.004;
              }
            }
          }
        }
      }
    }

    const leftToRight = (this.tick % 2) === 0;
    const co2Id = reg.idOf('co2');
    const elecId = reg.idOf('electricity');
    const plasmaId = reg.idOf('plasma');
    const portalId = reg.idOf('portal');
    const portals = [];
    let pIdx = w.grid.indexOf(portalId);
    while (pIdx !== -1) {
      portals.push({ x: pIdx % w.width, y: (pIdx / w.width) | 0 });
      pIdx = w.grid.indexOf(portalId, pIdx + 1);
    }
    w._portals = portals;

    // 3. Update special tools and devices.
    if (w.laserBeams && this.tick % 3 === 0) w.laserBeams.length = 0;
    for (let y = 0; y < w.height; y++) {
      const cy = y >> 4;
      for (let k = 0; k < w.width; k++) {
        const x = leftToRight ? k : w.width - 1 - k;
        const c = cy * w.chunksX + (x >> 4);
        if (!w.activeChunks[c] && portals.length === 0) continue;
        const i = w.idx(x, y);
        const m = w.grid[i];
        if (m !== EMPTY_ID && reg.get(m)?.class === 'tool') {
          updateToolCell(w, x, y, this.tick, this.rng, portals);
          w.nextActiveChunks[c] = 1;
        }
      }
    }
    if (w.machines?.machines.length) {
      w.machines.step(w, this.tick);
    }

    // 4a. Update falling/solid/liquid/organic/energy/heavy-gas cells bottom-up (or top-down under inverted gravity).
    const dmId = reg.idOf('darkmatter');
    const protonId = reg.idOf('proton');
    const electronId = reg.idOf('electron');
    const monopoleId = reg.idOf('monopole');
    const grav = w.gravity ?? 1;
    const yStart = grav < 0 ? 0 : w.height - 1;
    const yEnd = grav < 0 ? w.height : -1;
    const yStep = grav < 0 ? 1 : -1;
    for (let y = yStart; y !== yEnd; y += yStep) {
      const cy = y >> 4;
      for (let k = 0; k < w.width; k++) {
        const x = leftToRight ? k : w.width - 1 - k;
        const c = cy * w.chunksX + (x >> 4);
        if (!w.activeChunks[c]) continue;
        const i = w.idx(x, y);
        const m = w.grid[i];
        if (m !== EMPTY_ID && !w.updated[i]) {
          if (w.physics?.pressureEnabled) {
            const cAirVx = this.macro.airVx[c];
            const cAirVy = this.macro.airVy[c];
            const clsAir = reg.get(m)?.class;
            if ((clsAir === 'gas' || m === reg.idOf('leaf') || m === reg.idOf('snow') || m === reg.idOf('ash')) &&
              (Math.abs(cAirVx) > 0.4 || Math.abs(cAirVy) > 0.4) && this.rng() < 0.45) {
              const ax = x + Math.sign(cAirVx);
              const ay = y + Math.sign(cAirVy);
              if (w.inside(ax, ay) && w.grid[w.idx(ax, ay)] === EMPTY_ID) {
                const dest = w.idx(ax, ay);
                w.swap(i, dest);
                w.updated[dest] = 1;
                w.wake(ax, ay);
                w.nextActiveChunks[c] = 1;
                continue;
              }
            }
          }
          const cls = reg.get(m)?.class;
          // Gravitational time dilation near high-mass event horizons in Space mode
          if (w.physics?.selfGravity && cls && cls !== 'tool' && this.macro.mass[c] > 8000 && this.rng() > 0.35) {
            w.nextActiveChunks[c] = 1;
            continue;
          }
          if (w.physics?.emEnabled && (m === elecId || m === plasmaId || m === protonId || m === electronId || m === monopoleId || (reg.get(m)?.conductivity > 0 && w.state[i] >= 4 && cls !== 'solid' && cls !== 'tool'))) {
            const ex = this.macro.ex[c];
            const ey = this.macro.ey[c];
            if (m === monopoleId) {
              const sx = ex - ey * 0.45;
              const sy = ey + ex * 0.45;
              if (Math.abs(sx) > 0.02) w.vx[i] = Math.max(-4, Math.min(4, w.vx[i] + Math.sign(sx)));
              if (Math.abs(sy) > 0.02) w.vy[i] = Math.max(-4, Math.min(4, w.vy[i] + Math.sign(sy)));
            } else {
              const qSign = m === electronId ? -1 : 1;
              if (Math.abs(ex) > 0.02 && this.rng() < Math.min(1, Math.abs(ex))) {
                w.vx[i] = Math.max(-4, Math.min(4, w.vx[i] + Math.sign(ex) * qSign));
              }
              if (Math.abs(ey) > 0.02 && this.rng() < Math.min(1, Math.abs(ey))) {
                w.vy[i] = Math.max(-4, Math.min(4, w.vy[i] + Math.sign(ey) * qSign));
              }
            }
          }
          if (w.physics?.selfGravity && cls && cls !== 'tool' && (cls !== 'energy' || m === dmId) && cls !== 'solid') {
            let gx = this.macro.gx[c];
            let gy = this.macro.gy[c];
            const gStrength = w.physics?.selfGravityStrength ?? 1;
            for (let a = 0; a < this.macro.attractors.length; a++) {
              const att = this.macro.attractors[a];
              const dx = att.x - x;
              const dy = att.y - y;
              const d2 = dx * dx + dy * dy;
              if (d2 > 0 && d2 <= 400) {
                const softD2 = d2 + 1.5;
                const invD = 1 / Math.sqrt(softD2);
                const f = (att.mass * 0.00018 * gStrength) / softD2;
                gx += dx * invD * f;
                gy += dy * invD * f;
              }
            }
            if (Math.abs(gx) > 0.002) {
              w.vx[i] = Math.max(-4, Math.min(4, w.vx[i] + gx * 0.65));
            }
            if (Math.abs(gy) > 0.002) {
              w.vy[i] = Math.max(-4, Math.min(4, w.vy[i] + gy * 0.65));
            }
            if (w.physics.mode === 'cosmos' && (w.physics.hubbleRate ?? 0) > 0 && this.macro.mass[c] < 12000) {
              const dx = x - w.width * 0.5;
              const dy = y - w.height * 0.5;
              const dist = Math.hypot(dx, dy);
              if (dist > 4) {
                const hPush = w.physics.hubbleRate * 0.015;
                w.vx[i] = Math.max(-4, Math.min(4, w.vx[i] + (dx / dist) * hPush));
                w.vy[i] = Math.max(-4, Math.min(4, w.vy[i] + (dy / dist) * hPush));
              }
            }
          }
          if (w.vx[i] !== 0 || w.vy[i] !== 0) {
            if (grav !== 0 && cls !== 'energy' && cls !== 'tool' && cls !== 'solid') {
              w.vy[i] = Math.max(-4, Math.min(4, w.vy[i] + 0.25 * grav));
            }
            w.rx[i] += w.vx[i];
            w.ry[i] += w.vy[i];
            const sx = Math.trunc(w.rx[i]);
            const sy = Math.trunc(w.ry[i]);
            w.rx[i] -= sx;
            w.ry[i] -= sy;
            const steps = Math.min(4, Math.max(Math.abs(sx), Math.abs(sy)));
            let curIdx = i;
            let curX = x;
            let curY = y;
            let blocked = false;
            let hitX = x;
            let hitY = y;

            for (let s = 1; s <= steps; s++) {
              const stepDx = Math.round((sx * s) / steps) - Math.round((sx * (s - 1)) / steps);
              const stepDy = Math.round((sy * s) / steps) - Math.round((sy * (s - 1)) / steps);
              const nx = curX + stepDx;
              const ny = curY + stepDy;
              if (w.inside(nx, ny) && w.grid[w.idx(nx, ny)] === EMPTY_ID) {
                const dest = w.idx(nx, ny);
                w.swap(curIdx, dest);
                w.updated[dest] = 1;
                curIdx = dest;
                curX = nx;
                curY = ny;
              } else {
                blocked = true;
                hitX = nx;
                hitY = ny;
                break;
              }
            }

            if (!blocked && steps > 0) {
              if (!w.physics?.vacuum && cls !== 'energy') {
                w.vx[curIdx] *= 0.96;
                w.vy[curIdx] *= 0.96;
                if (Math.abs(w.vx[curIdx]) < 0.08) w.vx[curIdx] = 0;
                if (Math.abs(w.vy[curIdx]) < 0.08) w.vy[curIdx] = 0;
              }
              w.nextActiveChunks[c] = 1;
              w.wake(curX, curY);
              continue;
            }
            if (!blocked && steps === 0) {
              w.nextActiveChunks[c] = 1;
            }
            if (blocked) {
              if (m === protonId && w.inside(hitX, hitY) && Math.hypot(w.vx[curIdx], w.vy[curIdx]) > 2.5) {
                const hitMat = w.grid[w.idx(hitX, hitY)];
                if (hitMat === reg.idOf('iron') || hitMat === reg.idOf('metal') || hitMat === protonId) {
                  w.grid[curIdx] = reg.idOf('qgp');
                  w.heat[curIdx] = 2800;
                  w.vx[curIdx] = 0;
                  w.vy[curIdx] = 0;
                  w.wake(curX, curY);
                  if (curY > 0 && w.grid[w.idx(curX, curY - 1)] === EMPTY_ID) {
                    const ni = w.idx(curX, curY - 1);
                    w.grid[ni] = reg.idOf('neutron');
                    w.vy[ni] = -2;
                    w.wake(curX, curY - 1);
                  }
                  if (w.particles) {
                    for (let pk = 0; pk < 2; pk++) {
                      const a = this.rng() * Math.PI * 2;
                      w.particles.spawn(curX, curY, Math.cos(a) * 4, Math.sin(a) * 4, 'photon', 45);
                    }
                  }
                  continue;
                }
              }
              if (w.physics?.impactHeating && w.inside(hitX, hitY)) {
                const ke = (Math.abs(w.vx[curIdx]) + Math.abs(w.vy[curIdx])) * 25;
                const hit = w.idx(hitX, hitY);
                w.heat[curIdx] = Math.min(MAX_TEMP, w.heat[curIdx] + ke);
                w.heat[hit] = Math.min(MAX_TEMP, w.heat[hit] + ke * 0.5);
                const hitDef = reg.get(w.grid[hit]);
                if (ke >= 50 && hitDef?.class === 'solid' && hitDef.conductivity === 0) {
                  w.state[hit] = 4;
                }
                w.nextActiveChunks[c] = 1;
              }
              if (m === reg.idOf('oobleck') && Math.abs(w.vx[curIdx]) + Math.abs(w.vy[curIdx]) >= 2) {
                w.state[curIdx] = 8;
              }
              const sideOpen = w.inside(hitX, curY) && w.grid[w.idx(hitX, curY)] === EMPTY_ID;
              const vertOpen = w.inside(curX, hitY) && w.grid[w.idx(curX, hitY)] === EMPTY_ID;
              if (hitX !== curX && (hitY === curY || vertOpen)) {
                w.vx[curIdx] = 0;
                w.rx[curIdx] = 0;
                w.vy[curIdx] *= 0.6;
              } else if (hitY !== curY && (hitX === curX || sideOpen)) {
                w.vy[curIdx] = 0;
                w.ry[curIdx] = 0;
                w.vx[curIdx] *= 0.6;
              } else {
                w.vx[curIdx] = 0;
                w.vy[curIdx] = 0;
                w.rx[curIdx] = 0;
                w.ry[curIdx] = 0;
              }
            }
          }
          if (cls === 'critter') {
            updateCritterCell(w, x, y, this.tick, this.rng);
            if (w.grid[i] !== EMPTY_ID) w.nextActiveChunks[c] = 1;
          } else if (cls && (cls !== 'gas' || m === co2Id) && cls !== 'tool') {
            updateMaterialCell(w, x, y, this.rng);
            if (w.grid[i] !== m || w.life[i] > 0 || w.state[i] > 0) {
              w.nextActiveChunks[c] = 1;
            }
          }
        }
      }
    }

    // 4b. Update rising gases top-down.
    for (let y = 0; y < w.height; y++) {
      const cy = y >> 4;
      for (let k = 0; k < w.width; k++) {
        const x = leftToRight ? k : w.width - 1 - k;
        const c = cy * w.chunksX + (x >> 4);
        if (!w.activeChunks[c]) continue;
        const i = w.idx(x, y);
        const m = w.grid[i];
        if (m !== EMPTY_ID && !w.updated[i] && reg.get(m)?.class === 'gas' && m !== co2Id) {
          updateMaterialCell(w, x, y, this.rng);
          if (w.grid[i] !== m || w.life[i] > 0) {
            w.nextActiveChunks[c] = 1;
          }
        }
      }
    }

    if (w.critters?.agents.length) {
      w.critters.step(w, this.tick, this.rng);
    }

    // 5. Resolve phase transitions on active chunks.
    for (let cy = 0; cy < w.chunksY; cy++) {
      for (let cx = 0; cx < w.chunksX; cx++) {
        const c = cy * w.chunksX + cx;
        if (!w.activeChunks[c] && !w.nextActiveChunks[c]) continue;
        const y0 = cy * w.chunkSize;
        const y1 = Math.min(w.height, y0 + w.chunkSize);
        const x0 = cx * w.chunkSize;
        const x1 = Math.min(w.width, x0 + w.chunkSize);
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const i = w.idx(x, y);
            const before = w.grid[i];
            if (before !== EMPTY_ID) {
              resolvePhaseTransition(w, i, this.rng);
              if (w.grid[i] !== before) w.wake(x, y);
            }
          }
        }
      }
    }

    w.activeChunks.set(w.nextActiveChunks);
  }
}
