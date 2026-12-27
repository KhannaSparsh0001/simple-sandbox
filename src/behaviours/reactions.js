import { EMPTY_ID, MAX_TEMP } from '../materials/registry.js';
import { moveGas, moveLiquid, movePowder } from './movement.js';

const REACTION_ID_CACHE = new WeakMap();
const CLUSTER_BUF = new Int32Array(24);

function getReactionIds(reg) {
  let ids = REACTION_ID_CACHE.get(reg);
  if (ids) return ids;
  ids = {
    snow: reg.idOf('snow'),
    water: reg.idOf('water'),
    lava: reg.idOf('lava'),
    acid: reg.idOf('acid'),
    stone: reg.idOf('stone'),
    snow: reg.idOf('snow'),
    salt: reg.idOf('salt'),
    sand: reg.idOf('sand'),
    smoke: reg.idOf('smoke'),
    steam: reg.idOf('steam'),
    fog: reg.idOf('fog'),
    toxic: reg.idOf('toxic'),
    hydrogen: reg.idOf('hydrogen'),
    oxygen: reg.idOf('oxygen'),
    co2: reg.idOf('co2'),
    fire: reg.idOf('fire'),
    plasma: reg.idOf('plasma'),
    electricity: reg.idOf('electricity'),
    gunpowder: reg.idOf('gunpowder'),
    explosive: reg.idOf('explosive'),
    radioactive: reg.idOf('radioactive'),
    plant: reg.idOf('plant'),
    leaf: reg.idOf('leaf'),
    mushroom: reg.idOf('mushroom'),
    algae: reg.idOf('algae'),
    vine: reg.idOf('vine'),
    cactus: reg.idOf('cactus'),
    glow_flora: reg.idOf('glow_flora'),
    coral: reg.idOf('coral'),
    slime_mold: reg.idOf('slime_mold'),
    web: reg.idOf('web'),
    seed: reg.idOf('seed'),
    worm: reg.idOf('worm'),
    dirt: reg.idOf('dirt'),
    clay: reg.idOf('clay'),
    ash: reg.idOf('ash'),
    sponge: reg.idOf('sponge'),
    metal: reg.idOf('metal'),
    copper: reg.idOf('copper'),
    iron: reg.idOf('iron'),
    steel: reg.idOf('steel'),
    wood: reg.idOf('wood'),
    brick: reg.idOf('brick'),
    gravel: reg.idOf('gravel'),
    wall: reg.idOf('wall'),
    blackhole: reg.idOf('blackhole'),
    magnet: reg.idOf('magnet'),
    cloud: reg.idOf('cloud'),
    helium: reg.idOf('helium'),
    whitedwarf: reg.idOf('whitedwarf'),
    neutronstar: reg.idOf('neutronstar'),
    neutron: reg.idOf('neutron'),
    crystal: reg.idOf('crystal'),
    oobleck: reg.idOf('oobleck'),
    antimatter: reg.idOf('antimatter'),
    darkmatter: reg.idOf('darkmatter'),
    qgp: reg.idOf('qgp'),
    proton: reg.idOf('proton'),
    electron: reg.idOf('electron'),
    quark: reg.idOf('quark'),
    strangematter: reg.idOf('strangematter'),
    bec: reg.idOf('bec'),
    monopole: reg.idOf('monopole'),
    glass: reg.idOf('glass'),
  };
  ids.commonPowders = new Set([ids.sand, ids.dirt, ids.gravel, ids.ash]);
  REACTION_ID_CACHE.set(reg, ids);
  return ids;
}

export function applyBlastShockwave(world, cx, cy, innerR, outerR, force) {
  const r2Min = innerR * innerR;
  const r2Max = outerR * outerR;
  for (let dy = -outerR; dy <= outerR; dy++) {
    for (let dx = -outerR; dx <= outerR; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 < r2Min || d2 > r2Max || d2 === 0) continue;
      const tx = cx + dx;
      const ty = cy + dy;
      if (!world.inside(tx, ty)) continue;
      const j = world.idx(tx, ty);
      const m = world.grid[j];
      if (m === EMPTY_ID) continue;
      const def = world.registry.get(m);
      if (!def || def.class === 'tool' || def.class === 'solid') continue;
      const dist = Math.sqrt(d2);
      world.vx[j] = Math.max(-6, Math.min(6, Math.round((dx / dist) * force)));
      world.vy[j] = Math.max(-6, Math.min(6, Math.round((dy / dist) * force) - 1));
      world.wake(tx, ty);
    }
  }
}

export function igniteCell(world, j, rng = Math.random) {
  const m = world.grid[j];
  const def = world.registry.get(m);
  if (def && def.flammability > 0 && rng() < def.flammability) {
    world.grid[j] = world.registry.idOf('fire');
    world.life[j] = 24 + rng() * 24;
    world.heat[j] = 180;
    return true;
  }
  return false;
}

/**
 * Handles photosynthesis (CO2 + hydration -> Oxygen), environmental wilting,
 * and decomposer decay (Leaf/Wood near Mushroom/Worm -> Dirt).
 */
function stepPhotosynthesis(world, x, y, i, m, ID, rng) {
  let hasWater = m === ID.algae || world.state[i] > 0;
  let co2Idx = -1;

  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx;
      const yy = y + dy;
      if (!world.inside(xx, yy)) continue;
      const j = world.idx(xx, yy);
      const n = world.grid[j];
      const near = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;

      if (near && (n === ID.acid || n === ID.salt || n === ID.toxic) && (m === ID.plant || m === ID.leaf)) {
        if (rng() < 0.08) {
          world.grid[i] = n === ID.toxic ? ID.dirt : ID.ash;
          world.state[i] = 0;
          world.wake(x, y);
          return true;
        }
      }
      if (near && n === ID.water) {
        hasWater = true;
      }
      if (co2Idx === -1 && n === ID.co2) {
        co2Idx = j;
      }
    }
  }

  if (world.heat[i] < 2 || world.nightMode) {
    return false;
  }

  if (hasWater && co2Idx !== -1 && rng() < 0.08) {
    world.grid[co2Idx] = ID.oxygen;
    world.state[i] = Math.min(8, world.state[i] + 2);
    world.wake(co2Idx % world.width, (co2Idx / world.width) | 0);
  }
  return false;
}

function stepOrganicDecay(world, x, y, i, m, ID, rng) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx;
      const yy = y + dy;
      if (!world.inside(xx, yy)) continue;
      const n = world.grid[world.idx(xx, yy)];
      if (n === ID.mushroom || n === ID.worm) {
        const rate = m === ID.leaf ? 0.04 : 0.01;
        if (rng() < rate) {
          world.grid[i] = ID.dirt;
          world.state[i] = 0;
          world.wake(x, y);
          return true;
        }
      }
    }
  }
  return false;
}

export function updateMaterialCell(world, x, y, rng = Math.random) {
  const i = world.idx(x, y);
  const m = world.grid[i];
  if (m === EMPTY_ID) return;

  const reg = world.registry;
  const def = reg.get(m);
  if (!def || def.class === 'tool') return;

  const ID = getReactionIds(reg);

  // Fast-path common falling powders (Sand, Dirt, Gravel, Ash) to skip unrelated checks.
  if (ID.commonPowders.has(m)) {
    movePowder(world, x, y, i, rng);
    return;
  }

  // Non-destructive electrical propagation through conductors using state (4..6 active, 1..3 cooldown).
  if (def.conductivity > 0 && world.state[i] > 0 && m !== ID.neutronstar) {
    if (world.state[i] >= 4) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          const nDef = reg.get(world.grid[j]);
          if (nDef && nDef.conductivity > 0 && world.state[j] === 0) {
            world.state[j] = 6;
            world.heat[j] = Math.max(world.heat[j], 35);
          }
        }
      }
      // EM induction across a 1-cell air gap between Copper coils
      if (m === ID.copper && world.state[i] >= 5 && world.physics?.emEnabled) {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (Math.abs(dx) < 2 && Math.abs(dy) < 2) continue;
            const xx = x + dx;
            const yy = y + dy;
            if (!world.inside(xx, yy)) continue;
            const j = world.idx(xx, yy);
            if (world.grid[j] === ID.copper && world.state[j] === 0) {
              world.state[j] = 5;
              world.wake(xx, yy);
            }
          }
        }
      }
    }
    // Superconductor state: below -150C, Copper/Metal sustains zero-resistance current
    if ((m === ID.copper || m === ID.metal) && world.heat[i] < -150) {
      world.state[i] = 6;
    } else {
      world.state[i]--;
    }
  }

  if (m === ID.darkmatter) return;

  // Cryocooled Copper/Metal levitates above Magnets even without pre-existing current
  if ((m === ID.copper || m === ID.metal) && world.heat[i] < -150 && y > 0 && world.grid[world.idx(x, y - 1)] === EMPTY_ID) {
    for (let dy = 1; dy <= 5; dy++) {
      if (y + dy < world.height && world.grid[world.idx(x, y + dy)] === ID.magnet) {
        world.swap(i, world.idx(x, y - 1));
        world.wake(x, y - 1);
        return;
      }
    }
  }

  // Roche-limit tidal tearing near Black Holes in Space mode
  if (world.physics?.selfGravity && def.class === 'solid' && m !== ID.wall && m !== ID.whitedwarf && m !== ID.neutronstar) {
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        if (dx * dx + dy * dy > 36) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        if (world.grid[world.idx(xx, yy)] === ID.blackhole && rng() < 0.12) {
          world.grid[i] = ID.gravel;
          world.wake(x, y);
          return;
        }
      }
    }
  }

  if (m === ID.neutronstar) {
    world.heat[i] = 6000;
    let hasEmptyEdge = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === EMPTY_ID) {
          hasEmptyEdge = true;
        } else if (v === ID.neutronstar) {
          if (world.life[i] === 0 || world.life[j] === 0 || world.life[i] !== world.life[j]) {
            // Kilonova: two separate Neutron Stars collapse symmetrically into a Black Hole + ejecta ring
            world.grid[i] = ID.blackhole;
            world.grid[j] = ID.blackhole;
            for (let ky = -3; ky <= 3; ky++) {
              for (let kx = -3; kx <= 3; kx++) {
                const d2 = kx * kx + ky * ky;
                if (d2 < 4 || d2 > 9) continue;
                const tx = x + kx;
                const ty = y + ky;
                if (!world.inside(tx, ty)) continue;
                const kj = world.idx(tx, ty);
                if (world.grid[kj] === EMPTY_ID) {
                  world.grid[kj] = (kx + ky) & 1 ? ID.plasma : ID.radioactive;
                  world.life[kj] = world.grid[kj] === ID.plasma ? 18 : 200;
                  world.heat[kj] = 3200;
                  world.wake(tx, ty);
                }
              }
            }
            applyBlastShockwave(world, x, y, 6, 18, 6);
            world._macro?.addRipple?.(x, y, 52, 1);
            return;
          }
        } else if (v !== ID.wall && v !== ID.blackhole && v !== ID.whitedwarf) {
          world.heat[j] = Math.min(MAX_TEMP, world.heat[j] + 120);
        }
      }
    }
    if (world.particles && rng() < 0.06) {
      const a = rng() * Math.PI * 2;
      world.particles.spawn(x, y, Math.cos(a) * 3.5, Math.sin(a) * 3.5, 'neutrino', 50);
    }
    world.state[i] = (world.state[i] + 1) & 15;
    if (hasEmptyEdge && (world.state[i] & 3) === 0) {
      const theta = (world.state[i] / 16) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      for (const sign of [-1, 1]) {
        for (let d = 2; d <= 5; d++) {
          const jx = Math.round(x + cosT * d * sign);
          const jy = Math.round(y + sinT * d * sign);
          if (!world.inside(jx, jy)) break;
          const jj = world.idx(jx, jy);
          if (world.grid[jj] === EMPTY_ID) {
            world.grid[jj] = ID.plasma;
            world.life[jj] = 10;
            world.heat[jj] = 1600;
            world.wake(jx, jy);
          } else {
            const jMat = world.grid[jj];
            if (jMat === ID.wall || jMat === ID.blackhole || jMat === ID.neutronstar || jMat === ID.whitedwarf) break;
            const jDef = reg.get(jMat);
            world.heat[jj] = Math.min(MAX_TEMP, world.heat[jj] + 600);
            if (jDef && (jDef.class === 'powder' || jDef.class === 'liquid' || jDef.class === 'gas')) {
              world.grid[jj] = ID.plasma;
              world.life[jj] = 10;
              world.wake(jx, jy);
            } else {
              break;
            }
          }
        }
      }
    }
    return;
  }

  if (m === ID.whitedwarf) {
    world.heat[i] = Math.max(world.heat[i], 1200);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === ID.hydrogen || v === ID.helium) {
          // Accreting stellar fuel heats White Dwarf toward Type Ia threshold
          world.grid[j] = ID.plasma;
          world.life[j] = 12;
          world.heat[i] = Math.min(MAX_TEMP, world.heat[i] + 180);
        } else if (v !== ID.whitedwarf && v !== ID.neutronstar && v !== ID.blackhole) {
          world.heat[j] = Math.min(1400, world.heat[j] + 25);
        }
      }
    }
    if (world.heat[i] > 1800 && rng() < 0.12) {
      // Type Ia Supernova: complete detonation into Iron/Plasma + ripple + Photons
      world.grid[i] = ID.iron;
      world.heat[i] = 1100;
      applyBlastShockwave(world, x, y, 6, 18, 6);
      world._macro?.addRipple?.(x, y, 54, 1.2);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if (world.grid[j] === EMPTY_ID && rng() < 0.55) {
            world.grid[j] = ID.plasma;
            world.life[j] = 16;
            world.heat[j] = 2200;
            world.wake(xx, yy);
          }
        }
      }
      if (world.particles) {
        for (let pk = 0; pk < 6; pk++) {
          const a = (pk / 6) * Math.PI * 2;
          world.particles.spawn(x, y, Math.cos(a) * 4, Math.sin(a) * 4, 'photon', 50);
        }
      }
    }
    return;
  }

  if (m === ID.iron && world.physics?.selfGravity && world.heat[i] > 1550) {
    let coreCount = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const v = world.grid[world.idx(xx, yy)];
        if (v === ID.iron || v === ID.whitedwarf || v === ID.neutronstar) coreCount++;
      }
    }
    if (coreCount >= 10) {
      const collapseToBH = coreCount >= 22 && world.heat[i] > 1900;
      // Single-remnant guard: avoid spawning a cluster of adjacent Black Holes / Neutron Stars
      for (let ry = -4; ry <= 4; ry++) {
        for (let rx = -4; rx <= 4; rx++) {
          if (!rx && !ry) continue;
          const nx = x + rx;
          const ny = y + ry;
          if (!world.inside(nx, ny)) continue;
          const nv = world.grid[world.idx(nx, ny)];
          if (nv === ID.blackhole || (!collapseToBH && nv === ID.neutronstar)) {
            world.heat[i] = 1400;
            return;
          }
        }
      }
      world.grid[i] = collapseToBH ? ID.blackhole : ID.neutronstar;
      world.heat[i] = 1900;
      world.state[i] = 0;
      applyBlastShockwave(world, x, y, 6, 16, 6);
      world._macro?.addRipple?.(x, y, 48, 1);
      if (collapseToBH) {
        // Hypernova Gamma-Ray Burst (GRB): twin polar Photon + Plasma beams
        for (const sign of [-1, 1]) {
          for (let d = 2; d <= 7; d++) {
            const jy = y + sign * d;
            if (world.inside(x, jy) && world.grid[world.idx(x, jy)] === EMPTY_ID) {
              const pj = world.idx(x, jy);
              world.grid[pj] = ID.plasma;
              world.life[pj] = 18;
              world.heat[pj] = 3000;
              world.vy[pj] = sign * 3.8;
              world.wake(x, jy);
            }
          }
          world.particles?.spawn(x, y + sign * 2, 0, sign * 4, 'photon', 60);
        }
      }
      // Supernova nucleosynthesis seeding
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          if (Math.abs(dx) < 2 && Math.abs(dy) < 2) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if (world.grid[j] === EMPTY_ID && rng() < 0.35) {
            const r = rng();
            world.grid[j] = r < 0.4 ? ID.plasma : r < 0.7 ? ID.iron : ID.radioactive;
            world.life[j] = world.grid[j] === ID.plasma ? 16 : 0;
            world.heat[j] = 1400;
            world.wake(xx, yy);
          }
        }
      }
      return;
    } else if (coreCount >= 4 && world.heat[i] > 1650 && rng() < 0.05) {
      world.grid[i] = ID.whitedwarf;
      world.heat[i] = 1400;
      return;
    }
  }

  // Planetary Differentiation: molten Iron (>900C) sinks inward along self-gravity through Sand/Stone
  if (m === ID.iron && world.physics?.selfGravity && world.heat[i] > 900 && world._macro && rng() < 0.25) {
    const c = world._macro.cellToChunk(x, y);
    const gx = world._macro.gx[c];
    const gy = world._macro.gy[c];
    if (Math.abs(gx) + Math.abs(gy) > 0.01) {
      const sx = Math.abs(gx) >= Math.abs(gy) * 0.5 ? Math.sign(gx) : 0;
      const sy = Math.abs(gy) >= Math.abs(gx) * 0.5 ? Math.sign(gy) : 0;
      const nx = x + sx;
      const ny = y + sy;
      if (world.inside(nx, ny)) {
        const nj = world.idx(nx, ny);
        if (world.grid[nj] === ID.sand || world.grid[nj] === ID.stone) {
          world.swap(i, nj);
          world.wake(nx, ny);
          return;
        }
      }
    }
  }

  // Seismic vibration waves through non-conductive solids
  if (def.class === 'solid' && def.conductivity === 0 && world.state[i] > 0 && m !== ID.whitedwarf && m !== ID.neutronstar) {
    const pulse = world.state[i];
    if (pulse >= 2) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          const v = world.grid[j];
          const nDef = reg.get(v);
          if (nDef?.class === 'solid' && nDef.conductivity === 0 && world.state[j] === 0) {
            world.state[j] = pulse - 1;
            world.wake(xx, yy);
          } else if (v === ID.sand) {
            world.vy[j] = -1;
            world.wake(xx, yy);
          }
        }
      }
    }
    world.state[i]--;
  }

  if (m === ID.crystal) {
    if (world.heat[i] < 40 && rng() < 0.025) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if (world.grid[j] === ID.water) {
            world.grid[j] = ID.crystal;
            world.wake(xx, yy);
            return;
          }
        }
      }
    }
    return;
  }

  // Solid islands: Wood rafts float cohesively on Water; small unanchored Wood/Metal islands (3..16 cells) fall
  if ((m === ID.wood || m === ID.metal) && (world.gravity ?? 1) === 1 && !world.updated[i]) {
    const onWater = m === ID.wood && y + 1 < world.height && world.grid[world.idx(x, y + 1)] === ID.water;
    const unsupported = y + 1 < world.height && world.grid[world.idx(x, y + 1)] === EMPTY_ID;
    if (onWater || unsupported) {
      CLUSTER_BUF[0] = i;
      let len = 1;
      let anchored = false;
      let touchesWater = onWater;
      for (let q = 0; q < len && len <= 16 && !anchored; q++) {
        const ci = CLUSTER_BUF[q];
        const cx = ci % world.width;
        const cy = (ci / world.width) | 0;
        if (m === ID.wood && cy + 1 < world.height && world.grid[world.idx(cx, cy + 1)] === ID.water) {
          touchesWater = true;
        }
        for (let dy = -1; dy <= 1 && !anchored; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = cx + dx;
            const ny = cy + dy;
            if (!world.inside(nx, ny)) {
              anchored = true;
              break;
            }
            const nj = world.idx(nx, ny);
            const nv = world.grid[nj];
            if (nv === ID.wall || nv === ID.stone || nv === ID.brick) {
              anchored = true;
              break;
            }
            if (nv === ID.wood || nv === ID.metal) {
              let seen = false;
              for (let k = 0; k < len; k++) {
                if (CLUSTER_BUF[k] === nj) { seen = true; break; }
              }
              if (!seen) {
                if (len >= 17) { anchored = true; break; }
                CLUSTER_BUF[len++] = nj;
              }
            }
          }
        }
      }
      if (!anchored && touchesWater && m === ID.wood) {
        let canRise = true;
        for (let q = 0; q < len; q++) {
          const ci = CLUSTER_BUF[q];
          const cy = (ci / world.width) | 0;
          if (cy <= 0) { canRise = false; break; }
          const above = ci - world.width;
          let inCluster = false;
          for (let k = 0; k < len; k++) {
            if (CLUSTER_BUF[k] === above) { inCluster = true; break; }
          }
          if (!inCluster && world.grid[above] !== EMPTY_ID) {
            canRise = false;
            break;
          }
        }
        if (canRise) {
          const sorted = Array.from(CLUSTER_BUF.subarray(0, len)).sort((a, b) => a - b);
          for (const ci of sorted) {
            const above = ci - world.width;
            world.swap(ci, above);
            world.updated[above] = 1;
          }
          return;
        }
      } else if (!anchored && !touchesWater && len >= 3 && len <= 16) {
        let canDrop = true;
        for (let q = 0; q < len; q++) {
          const ci = CLUSTER_BUF[q];
          const cy = (ci / world.width) | 0;
          if (cy + 1 >= world.height) { canDrop = false; break; }
          const below = ci + world.width;
          let inCluster = false;
          for (let k = 0; k < len; k++) {
            if (CLUSTER_BUF[k] === below) { inCluster = true; break; }
          }
          if (!inCluster && world.grid[below] !== EMPTY_ID) {
            canDrop = false;
            break;
          }
        }
        if (canDrop) {
          const sorted = Array.from(CLUSTER_BUF.subarray(0, len)).sort((a, b) => b - a);
          for (const ci of sorted) {
            const below = ci + world.width;
            world.swap(ci, below);
            world.updated[below] = 1;
          }
          return;
        }
      }
    }
  }

  if (m === ID.salt) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === ID.water && rng() < 0.15) {
          world.grid[i] = EMPTY_ID;
          world.life[i] = 0;
          world.wake(x, y);
          return;
        }
      }
    }
    movePowder(world, x, y, i, rng);
    return;
  }

  if (m === ID.web) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        if (world.grid[world.idx(xx, yy)] === ID.water && rng() < 0.15) {
          world.grid[i] = EMPTY_ID;
          world.wake(x, y);
          return;
        }
      }
    }
    return;
  }

  if (m === ID.wood) {
    stepOrganicDecay(world, x, y, i, m, ID, rng);
    return;
  }

  if (m === ID.leaf) {
    if (stepPhotosynthesis(world, x, y, i, m, ID, rng)) return;
    if (stepOrganicDecay(world, x, y, i, m, ID, rng)) return;
    const attached =
      (x > 0 && (world.grid[i - 1] === ID.plant || world.grid[i - 1] === ID.wood)) ||
      (x + 1 < world.width && (world.grid[i + 1] === ID.plant || world.grid[i + 1] === ID.wood)) ||
      (y + 1 < world.height && (world.grid[i + world.width] === ID.plant || world.grid[i + world.width] === ID.wood || world.grid[i + world.width] === ID.leaf));
    if (attached) {
      if (world.heat[i] >= 2 && !world.nightMode && world.state[i] >= 2 && y + 1 < world.height && world.grid[i + world.width] === EMPTY_ID && rng() < 0.015) {
        const below = i + world.width;
        world.grid[below] = ID.seed;
        world.state[below] = 0;
        world.state[i]--;
        world.wake(x, y + 1);
      }
      return;
    }
    movePowder(world, x, y, i, rng);
    return;
  }

  if (def.class === 'powder' && m !== ID.seed && m !== ID.gunpowder && m !== ID.snow) {
    movePowder(world, x, y, i, rng);
    return;
  }

  if (m === ID.snow) {
    movePowder(world, x, y, i, rng);
    return;
  }

  if (def.class === 'liquid') {
    if (m === ID.bec) {
      if (world.heat[i] > -240) {
        world.grid[i] = ID.helium;
        world.wake(x, y);
        return;
      }
      // Zero-viscosity superfluid climbs adjacent Wall/Glass boundaries
      if (y > 0 && world.grid[world.idx(x, y - 1)] === EMPTY_ID) {
        let touchesWall = false;
        for (const ox of [-1, 1]) {
          if (world.inside(x + ox, y)) {
            const nid = world.grid[world.idx(x + ox, y)];
            if (nid === ID.wall || nid === ID.glass) touchesWall = true;
          }
        }
        if (touchesWall) {
          const upIdx = world.idx(x, y - 1);
          world.swap(i, upIdx);
          world.updated[upIdx] = 1;
          world.wake(x, y - 1);
          return;
        }
      }
      moveLiquid(world, x, y, i, rng);
      return;
    }

    if (m === ID.lava) {
      let solidified = false;
      world.heat[i] = Math.max(world.heat[i], 650);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          igniteCell(world, j, rng);
          world.heat[j] = Math.max(world.heat[j], world.grid[j] === ID.sand ? 500 : 240);
          if (world.grid[j] === ID.water) {
            world.grid[j] = ID.stone;
            world.grid[i] = ID.stone;
            world.soundFlags |= 2;
            solidified = true;
          }
        }
      }
      if (solidified) return;
    } else if (m === ID.acid) {
      if (world.life[i] === 0) world.life[i] = 6;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          const v = world.grid[j];
          if (
            (v === ID.metal || v === ID.copper || v === ID.iron || v === ID.steel || v === ID.wood || v === ID.stone || v === ID.brick) &&
            rng() < 0.05
          ) {
            world.grid[j] = ID.smoke;
            world.life[j] = 20;
            world.soundFlags |= 2;
            if (--world.life[i] <= 0) {
              world.grid[i] = EMPTY_ID;
              world.life[i] = 0;
              world.wake(x, y);
              return;
            }
          }
        }
      }
    } else if (m === ID.water) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          const v = world.grid[j];
          if (v === ID.fire) {
            world.grid[j] = ID.steam;
            world.life[j] = 35;
            world.soundFlags |= 2;
          } else if ((v === ID.electricity || (world.physics?.emEnabled && reg.get(v)?.conductivity > 0 && world.state[j] >= 4)) && rng() < 0.25) {
            world.grid[i] = ID.hydrogen;
            world.life[i] = 0;
            world.wake(x, y);
            // Stoichiometric H + O split when a second adjacent Water cell exists
            for (let oy = -1; oy <= 1; oy++) {
              for (let ox = -1; ox <= 1; ox++) {
                const wx = x + ox;
                const wy = y + oy;
                if (!world.inside(wx, wy)) continue;
                const wj = world.idx(wx, wy);
                if (wj !== i && world.grid[wj] === ID.water) {
                  world.grid[wj] = ID.oxygen;
                  world.life[wj] = 0;
                  world.wake(wx, wy);
                  return;
                }
              }
            }
            return;
          } else if ((v === ID.dirt || v === ID.stone) && (Math.abs(world.vx[i]) + Math.abs(world.vy[i]) > 0 || (world.physics?.pressureEnabled && world._macro && (Math.abs(world._macro.airVx[world._macro.cellToChunk(x, y)]) > 0.4 || Math.abs(world._macro.airVy[world._macro.cellToChunk(x, y)]) > 0.4))) && rng() < 0.03) {
            world.grid[j] = v === ID.dirt ? ID.sand : ID.gravel;
            world.wake(xx, yy);
          }
        }
      }
    } else if (m === ID.oobleck) {
      let highShear = Math.abs(world.vx[i]) + Math.abs(world.vy[i]) >= 2;
      for (let dy = -1; dy <= 1 && !highShear; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if (Math.abs(world.vx[j]) + Math.abs(world.vy[j]) >= 2) {
            highShear = true;
            break;
          }
        }
      }
      if (highShear) world.state[i] = 8;
      if (world.state[i] > 0) {
        world.state[i]--;
        return; // Shear-thickened solid: skip fluid spread
      }
    }
    moveLiquid(world, x, y, i, rng);
    return;
  }

  if (def.class === 'gas') {
    if (m === ID.hydrogen) {
      let starNeighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const v = world.grid[world.idx(xx, yy)];
          if (v === ID.hydrogen || v === ID.helium || v === ID.plasma) starNeighbors++;
          if (v === ID.fire || v === ID.plasma || v === ID.electricity) {
            if (world.physics?.selfGravity) {
              if (v === ID.plasma || world.heat[i] > 400) {
                world.heat[i] = Math.min(MAX_TEMP, world.heat[i] + 40);
                continue;
              }
            }
            world.grid[i] = ID.fire;
            world.life[i] = 16;
            world.heat[i] = 320;
            world.soundFlags |= 4;
            return;
          }
        }
      }
      // Adiabatic compression heating in Space/Cosmos: dense cold nebulae warm toward ignition
      if (world.physics?.selfGravity && starNeighbors >= 7 && world.heat[i] <= 420) {
        world.heat[i] = Math.min(450, world.heat[i] + 5);
      } else if (world.heat[i] <= -265 && ID.bec > 0 && rng() < 0.25) {
        world.grid[i] = ID.bec;
        world.wake(x, y);
        return;
      }
      // Stellar core fusion in Space mode: Hydrogen -> Helium (capped near 950C equilibrium)
      if (world.physics?.selfGravity && world.heat[i] > 400 && starNeighbors >= 4) {
        if (world.heat[i] < 950) world.heat[i] = Math.min(950, world.heat[i] + 18);
        if (world.heat[i] > 700 && rng() < 0.0025) {
          world.grid[i] = ID.helium;
          world.heat[i] = Math.min(MAX_TEMP, world.heat[i] + 80);
          return;
        }
        // Radiate overlay Photon / Neutrino packets from active stars
        if (world.particles && rng() < 0.04) {
          const a = rng() * Math.PI * 2;
          const kind = rng() < 0.3 ? 'neutrino' : 'photon';
          world.particles.spawn(x, y, Math.cos(a) * 4, Math.sin(a) * 4, kind, 55);
        }
        // Inverse-square radiative warming for nearby planets/ice (habitable zone)
        if (rng() < 0.25) {
          const r = 2 + Math.floor(rng() * 7); // 2..8 cells
          const angle = rng() * Math.PI * 2;
          const rx = x + Math.round(Math.cos(angle) * r);
          const ry = y + Math.round(Math.sin(angle) * r);
          if (world.inside(rx, ry)) {
            const rj = world.idx(rx, ry);
            if (world.grid[rj] !== EMPTY_ID && world.heat[rj] < 120) {
              const delta = Math.max(2, Math.round(36 / (r * r)));
              world.heat[rj] = Math.min(120, world.heat[rj] + delta);
              world.wake(rx, ry);
            }
          }
        }
        if (rng() < 0.08) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const xx = x + dx;
              const yy = y + dy;
              if (!world.inside(xx, yy)) continue;
              const j = world.idx(xx, yy);
              world.heat[j] = Math.min(MAX_TEMP, world.heat[j] + 20);
              if (world.grid[j] === EMPTY_ID && rng() < 0.3) {
                world.grid[j] = ID.plasma;
                world.life[j] = 14;
                world.heat[j] = 1200;
                return;
              }
            }
          }
        }
      }
    } else if (m === ID.helium) {
      if (world.heat[i] <= -265 && ID.bec > 0 && rng() < 0.25) {
        world.grid[i] = ID.bec;
        world.wake(x, y);
        return;
      }
      if (world.physics?.selfGravity && world.heat[i] > 900) {
        let starNeighbors = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (!world.inside(xx, yy)) continue;
            const v = world.grid[world.idx(xx, yy)];
            if (v === ID.helium || v === ID.hydrogen || v === ID.plasma) starNeighbors++;
          }
        }
        if (starNeighbors >= 4) {
          if (world.heat[i] < 1500) world.heat[i] = Math.min(1500, world.heat[i] + 25);
          if (world.heat[i] > 1300 && rng() < 0.04) {
            // Red Giant / Planetary Nebula expansion: puff outer Hydrogen shell radially outward
            for (let dy = -3; dy <= 3; dy++) {
              for (let dx = -3; dx <= 3; dx++) {
                if (dx * dx + dy * dy < 4) continue;
                const xx = x + dx;
                const yy = y + dy;
                if (!world.inside(xx, yy)) continue;
                const j = world.idx(xx, yy);
                if (world.grid[j] === ID.hydrogen) {
                  const dist = Math.hypot(dx, dy) || 1;
                  world.vx[j] = Math.max(-3, Math.min(3, world.vx[j] + (dx / dist) * 0.7));
                  world.vy[j] = Math.max(-3, Math.min(3, world.vy[j] + (dy / dist) * 0.7));
                  world.wake(xx, yy);
                }
              }
            }
          }
          if (world.heat[i] > 1400 && rng() < 0.005) {
            world.grid[i] = ID.iron;
            world.heat[i] = Math.min(MAX_TEMP, world.heat[i] + 120);
            return;
          }
        }
      }
    } else if (m === ID.co2) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if (world.grid[j] === ID.fire) {
            world.grid[j] = ID.smoke;
            world.life[j] = 20;
          }
        }
      }
    } else if (m === ID.oxygen) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if (world.grid[j] === ID.fire) {
            world.life[j] = Math.min(255, world.life[j] + 18);
            world.heat[j] = Math.max(world.heat[j], 260);
            world.grid[i] = EMPTY_ID;
            world.life[i] = 0;
            return;
          }
        }
      }
    } else if (m === ID.steam) {
      if (y < world.height * 0.25 && rng() < 0.025) {
        world.grid[i] = ID.cloud;
        world.life[i] = 180;
        world.state[i] = 0;
        return;
      }
    } else if (m === ID.cloud) {
      if (rng() < (world.physics?.emEnabled ? 0.35 : 0.15)) {
        world.state[i] = Math.min(20, world.state[i] + 1);
      }
      if (world.state[i] >= 12) {
        let rodX = -1;
        let rodY = -1;
        for (let dy = 2; dy <= 45 && rodX === -1; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const tx = x + dx;
            const ty = y + dy;
            if (!world.inside(tx, ty)) continue;
            const tv = world.grid[world.idx(tx, ty)];
            if (tv === ID.metal || tv === ID.copper || tv === ID.iron || tv === ID.steel) {
              rodX = tx;
              rodY = ty;
              break;
            }
          }
        }
        if (rodX !== -1) {
          world.state[i] = 0;
          world.soundFlags |= 1;
          for (let step = 1; step <= rodY - y; step++) {
            const bx = Math.round(x + ((rodX - x) * step) / Math.max(1, rodY - y));
            const by = y + step;
            if (!world.inside(bx, by)) break;
            const bj = world.idx(bx, by);
            if (world.grid[bj] === EMPTY_ID) {
              world.grid[bj] = ID.electricity;
              world.life[bj] = 6;
              world.heat[bj] = 400;
              world.wake(bx, by);
            } else {
              if (reg.get(world.grid[bj])?.conductivity > 0) {
                world.state[bj] = 6;
                world.wake(bx, by);
              }
              break;
            }
          }
          return;
        }
      }
      if (rng() < 0.25) {
        const dx = rng() < 0.5 ? -1 : 1;
        if (world.inside(x + dx, y) && world.grid[world.idx(x + dx, y)] === EMPTY_ID) {
          world.swap(i, world.idx(x + dx, y));
        }
      }
      return;
    }
    if (m === ID.smoke || m === ID.fog || m === ID.toxic) {
      if (world.life[i] > 0 && --world.life[i] === 0) {
        world.grid[i] = EMPTY_ID;
        return;
      }
    }
    moveGas(world, x, y, i, rng);
    return;
  }

  if (m === ID.fire || m === ID.plasma) {
    if (--world.life[i] <= 0) {
      if (m === ID.fire) {
        const dropAsh = rng() < 0.15;
        world.grid[i] = dropAsh ? ID.ash : ID.smoke;
        world.life[i] = dropAsh ? 0 : 30;
      } else {
        world.grid[i] = EMPTY_ID;
        world.life[i] = 0;
      }
      return;
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        if (!(m === ID.plasma && world.physics?.selfGravity && world.grid[j] === ID.hydrogen)) {
          igniteCell(world, j, rng);
        }
        world.heat[j] = Math.max(world.heat[j], m === ID.plasma ? 350 : 130);
        if (world.grid[j] === ID.water && rng() < 0.12) {
          world.grid[i] = ID.steam;
          world.life[i] = 25;
        }
      }
    }
    if (m === ID.fire && world.particles && rng() < 0.015) {
      const a = rng() * Math.PI * 2;
      world.particles.spawn(x, y, Math.cos(a) * 4, Math.sin(a) * 4, 'photon', 36);
    }
    if (y > 0 && world.grid[i - world.width] === EMPTY_ID && rng() < 0.25) {
      world.grid[i - world.width] = ID.smoke;
      world.life[i - world.width] = 30;
    }
    return;
  }

  if (m === ID.qgp) {
    // Quark-Gluon Plasma cools and hadronizes into Hydrogen + Photon flash
    const cool = world.physics?.vacuum ? 55 : 40;
    world.heat[i] = Math.max(world.ambientTemp ?? -270, world.heat[i] - cool);
    if (world.heat[i] < 1400 || (world.heat[i] < 1800 && rng() < 0.08)) {
      world.grid[i] = ID.hydrogen;
      world.heat[i] = 520;
      world.wake(x, y);
      if (world.particles) {
        const a = rng() * Math.PI * 2;
        world.particles.spawn(x, y, Math.cos(a) * 4, Math.sin(a) * 4, 'photon', 45);
      }
      return;
    }
    const dx = rng() < 0.5 ? -1 : 1;
    const dy = rng() < 0.5 ? -1 : 1;
    if (world.inside(x + dx, y + dy) && world.grid[world.idx(x + dx, y + dy)] === EMPTY_ID) {
      world.swap(i, world.idx(x + dx, y + dy));
      world.wake(x + dx, y + dy);
    }
    return;
  }

  if (m === ID.quark) {
    // Strong-force confinement: pull nearby quarks within 3px; 3-quark triplet confines into Proton/Neutron
    const adjQuarks = [];
    let pullTx = -1;
    let pullTy = -1;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        if (world.grid[world.idx(xx, yy)] === ID.quark) {
          if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
            adjQuarks.push(world.idx(xx, yy));
          } else if (pullTx === -1) {
            pullTx = x + Math.sign(dx);
            pullTy = y + Math.sign(dy);
          }
        }
      }
    }
    if (adjQuarks.length >= 2 && world.heat[i] < 1600) {
      world.grid[i] = rng() < 0.4 ? ID.neutron : ID.proton;
      world.heat[i] = Math.min(MAX_TEMP, world.heat[i] + 150);
      world.wake(x, y);
      for (let q = 0; q < 2; q++) {
        const qj = adjQuarks[q];
        world.grid[qj] = EMPTY_ID;
        world.wake(qj % world.width, (qj / world.width) | 0);
      }
      if (world.particles) {
        const a = rng() * Math.PI * 2;
        world.particles.spawn(x, y, Math.cos(a) * 4, Math.sin(a) * 4, 'photon', 40);
      }
      return;
    }
    if (pullTx !== -1 && world.inside(pullTx, pullTy) && world.grid[world.idx(pullTx, pullTy)] === EMPTY_ID) {
      world.swap(i, world.idx(pullTx, pullTy));
      world.wake(pullTx, pullTy);
    }
    return;
  }

  if (m === ID.strangematter) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === EMPTY_ID || v === ID.strangematter || v === ID.wall || v === ID.blackhole || v === ID.whitehole || v === ID.void || v === ID.portal) continue;
        const vDef = world.registry.get(v);
        if (!vDef || vDef.class === 'tool') continue;
        if (rng() < 0.12) {
          world.grid[j] = ID.strangematter;
          world.heat[j] = Math.min(MAX_TEMP, world.heat[j] + 40);
          world.wake(xx, yy);
        }
      }
    }
    return;
  }

  if (m === ID.monopole) {
    // Magnetic Monopole catalyzes Proton decay into Plasma + Photon flash
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        if (world.grid[j] === ID.proton && rng() < 0.08) {
          world.grid[j] = ID.plasma;
          world.life[j] = 14;
          world.heat[j] = 1400;
          world.wake(xx, yy);
          if (world.particles) {
            const a = rng() * Math.PI * 2;
            world.particles.spawn(xx, yy, Math.cos(a) * 4, Math.sin(a) * 4, 'photon', 45);
          }
          return;
        }
      }
    }
    return;
  }

  if (m === ID.proton || m === ID.electron) {
    // High-energy Proton collision shower (Particle Collider) -> QGP + Neutron + Photons
    if (m === ID.proton && Math.hypot(world.vx[i], world.vy[i]) > 2.5) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const v = world.grid[world.idx(xx, yy)];
          if (v === ID.iron || v === ID.metal || v === ID.proton) {
            world.grid[i] = ID.qgp;
            world.heat[i] = 2800;
            world.vx[i] = 0;
            world.vy[i] = 0;
            world.wake(x, y);
            if (y > 0 && world.grid[world.idx(x, y - 1)] === EMPTY_ID) {
              const ni = world.idx(x, y - 1);
              world.grid[ni] = ID.neutron;
              world.vy[ni] = -2;
              world.wake(x, y - 1);
            }
            if (world.particles) {
              for (let k = 0; k < 2; k++) {
                const a = rng() * Math.PI * 2;
                world.particles.spawn(x, y, Math.cos(a) * 4, Math.sin(a) * 4, 'photon', 45);
              }
            }
            return;
          }
        }
      }
    }
    // Recombine Proton (+) + Electron (-) below 600C into Hydrogen + Photon flash
    if (world.heat[i] < 600) {
      const partner = m === ID.proton ? ID.electron : ID.proton;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if (world.grid[j] === partner) {
            world.grid[i] = ID.hydrogen;
            world.heat[i] = Math.min(MAX_TEMP, world.heat[i] + 120);
            world.vx[i] = 0;
            world.vy[i] = 0;
            world.grid[j] = EMPTY_ID;
            world.life[j] = 0;
            world.state[j] = 0;
            world.vx[j] = 0;
            world.vy[j] = 0;
            world.wake(x, y);
            world.wake(xx, yy);
            if (world.particles) {
              const a = rng() * Math.PI * 2;
              world.particles.spawn(x, y, Math.cos(a) * 4, Math.sin(a) * 4, 'photon', 45);
            }
            return;
          }
        }
      }
    }
    // Quantum tunneling across 1-2px Wall/Glass barriers for Electrons
    if (m === ID.electron && rng() < 0.04) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const bx = x + dx;
        const by = y + dy;
        if (!world.inside(bx, by)) continue;
        const bMat = world.grid[world.idx(bx, by)];
        if (bMat === ID.wall || bMat === ID.glass) {
          for (const dist of [2, 3]) {
            const tx = x + dx * dist;
            const ty = y + dy * dist;
            if (world.inside(tx, ty) && world.grid[world.idx(tx, ty)] === EMPTY_ID) {
              world.swap(i, world.idx(tx, ty));
              world.wake(tx, ty);
              return;
            }
          }
        }
      }
    }
    if (world.vx[i] === 0 && world.vy[i] === 0 && rng() < 0.35) {
      const dx = rng() < 0.5 ? -1 : 1;
      const dy = rng() < 0.5 ? -1 : 1;
      if (world.inside(x + dx, y + dy) && world.grid[world.idx(x + dx, y + dy)] === EMPTY_ID) {
        world.swap(i, world.idx(x + dx, y + dy));
        world.wake(x + dx, y + dy);
      }
    }
    return;
  }

  if (m === ID.electricity) {
    if (--world.life[i] <= 0) {
      world.grid[i] = EMPTY_ID;
      return;
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const neighborDef = reg.get(world.grid[j]);
        if (neighborDef && neighborDef.conductivity > 0 && world.state[j] === 0) {
          world.state[j] = 6;
          world.heat[j] = Math.max(world.heat[j], 45);
          world.soundFlags |= 1;
        }
      }
    }
    return;
  }

  if (m === ID.gunpowder) {
    let triggered = world.heat[i] > 150;
    for (let dy = -1; dy <= 1 && !triggered; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === ID.fire || v === ID.plasma || v === ID.lava || v === ID.electricity || world.state[j] >= 4) {
          triggered = true;
          break;
        }
      }
    }
    if (triggered) {
      world.soundFlags |= 4;
      world.grid[i] = ID.fire;
      world.life[i] = 16;
      world.heat[i] = 280;
      for (let oy = -3; oy <= 3; oy++) {
        for (let ox = -3; ox <= 3; ox++) {
          const tx = x + ox;
          const ty = y + oy;
          if (world.inside(tx, ty) && (ox === 0 && oy === 0 || rng() < 0.65)) {
            const j = world.idx(tx, ty);
            world.grid[j] = ID.fire;
            world.life[j] = 10 + rng() * 14;
            world.heat[j] = 240;
            world.wake(tx, ty);
          }
        }
      }
      applyBlastShockwave(world, x, y, 4, 8, 3);
      if (world.physics?.pressureEnabled && world._macro) {
        world._macro.injectPressure(x, y, 10);
      }
      return;
    }
    movePowder(world, x, y, i, rng);
    return;
  }

  if (m === ID.explosive) {
    let triggered = world.heat[i] > 150;
    for (let dy = -1; dy <= 1 && !triggered; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === ID.fire || v === ID.plasma || v === ID.lava || v === ID.electricity || world.state[j] >= 4) {
          triggered = true;
          break;
        }
      }
    }
    if (triggered) {
      world.soundFlags |= 4;
      world.grid[i] = ID.fire;
      world.life[i] = 20;
      world.heat[i] = 350;
      for (let oy = -8; oy <= 8; oy++) {
        for (let ox = -8; ox <= 8; ox++) {
          const tx = x + ox;
          const ty = y + oy;
          if (world.inside(tx, ty) && ox * ox + oy * oy < 65 && ((ox === 0 && oy === 0) || rng() < 0.85)) {
            const j = world.idx(tx, ty);
            world.grid[j] = ID.fire;
            world.life[j] = 14 + rng() * 18;
            world.heat[j] = 300;
            world.wake(tx, ty);
          }
        }
      }
      applyBlastShockwave(world, x, y, 8, 14, 5);
      if (world.physics?.pressureEnabled && world._macro) {
        world._macro.injectPressure(x, y, 18);
      }
    }
    return;
  }

  if (m === ID.antimatter) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v !== EMPTY_ID && v !== ID.antimatter) {
          world.grid[i] = ID.plasma;
          world.life[i] = 20;
          world.heat[i] = 5000;
          world.grid[j] = ID.plasma;
          world.life[j] = 20;
          world.heat[j] = 5000;
          world.soundFlags |= 4;
          applyBlastShockwave(world, x, y, 5, 12, 6);
          if (world.physics?.pressureEnabled && world._macro) {
            world._macro.injectPressure(x, y, 16);
          }
          return;
        }
      }
    }
    if (rng() < 0.5) {
      const dx = rng() < 0.5 ? -1 : 1;
      const dy = rng() < 0.5 ? -1 : 1;
      const nx = x + dx;
      const ny = y + dy;
      if (world.inside(nx, ny) && world.grid[world.idx(nx, ny)] === EMPTY_ID) {
        world.swap(i, world.idx(nx, ny));
      }
    }
    return;
  }

  if (m === ID.neutron) {
    if (world.life[i] === 0) {
      world.life[i] = 55;
      world.wake(x, y);
    } else if (--world.life[i] === 0) {
      world.grid[i] = EMPTY_ID;
      return;
    }
    if (world.vx[i] === 0 && world.vy[i] === 0) {
      world.vx[i] = rng() < 0.5 ? 2 : -2;
      world.vy[i] = rng() < 0.5 ? 1 : -1;
      world.wake(x, y);
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        if (v === ID.wall) {
          world.grid[i] = EMPTY_ID;
          world.life[i] = 0;
          return;
        }
        if (v === ID.water) {
          world.state[i] = 1;
          world.vx[i] = Math.sign(world.vx[i]) || 1;
          world.vy[i] = Math.sign(world.vy[i]);
        } else if (v === ID.radioactive) {
          world.heat[j] = Math.min(MAX_TEMP, world.heat[j] + (world.state[i] ? 450 : 220));
          world.wake(xx, yy);
          let spawned = 0;
          for (let sy = -1; sy <= 1 && spawned < 2; sy++) {
            for (let sx = -1; sx <= 1 && spawned < 2; sx++) {
              const nx = xx + sx;
              const ny = yy + sy;
              if (world.inside(nx, ny) && world.grid[world.idx(nx, ny)] === EMPTY_ID) {
                const nj = world.idx(nx, ny);
                world.grid[nj] = ID.neutron;
                world.life[nj] = 55;
                world.vx[nj] = sx !== 0 ? sx * 2 : 1;
                world.vy[nj] = sy !== 0 ? sy * 2 : -1;
                world.wake(nx, ny);
                spawned++;
              }
            }
          }
          world.grid[i] = EMPTY_ID;
          world.life[i] = 0;
          return;
        }
      }
    }
    return;
  }

  if (m === ID.radioactive) {
    if (world.life[i] === 0) world.life[i] = 250;
    world.heat[i] = Math.min(MAX_TEMP, world.heat[i] + 1.5);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const v = world.grid[j];
        const neighborDef = reg.get(v);
        if (v === EMPTY_ID && rng() < 0.04) {
          world.grid[j] = ID.neutron;
          world.life[j] = 55;
          world.vx[j] = dx !== 0 ? dx * 2 : 1;
          world.vy[j] = dy !== 0 ? dy * 2 : -1;
          world.wake(xx, yy);
          if (--world.life[i] <= 1) {
            world.grid[i] = ID.ash;
            world.life[i] = 0;
            return;
          }
        } else if (neighborDef && neighborDef.conductivity > 0 && world.state[j] === 0 && rng() < 0.04) {
          world.state[j] = 6;
          world.soundFlags |= 1;
        } else if ((v === ID.seed || v === ID.plant) && rng() < 0.02) {
          world.grid[j] = rng() < 0.5 ? ID.mushroom : ID.toxic;
          world.life[j] = world.grid[j] === ID.toxic ? 80 : 0;
        } else if (neighborDef && neighborDef.flammability > 0 && rng() < 0.004) {
          world.grid[j] = ID.fire;
          world.life[j] = 24;
        }
      }
    }
    return;
  }

  if (m === ID.plant) {
    if (world.heat[i] > 80 && rng() < 0.05) {
      world.grid[i] = ID.ash;
      world.state[i] = 0;
      return;
    }
    if (stepPhotosynthesis(world, x, y, i, m, ID, rng)) return;
    if (world.heat[i] < 2 || world.nightMode) return;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        if (world.grid[j] === ID.water && world.state[i] < 8) {
          world.grid[j] = EMPTY_ID;
          world.state[i] = Math.min(8, world.state[i] + 3);
        }
      }
    }
    // Root moisture uptake through underlying Dirt
    if (world.state[i] < 6 && y + 1 < world.height && world.grid[i + world.width] === ID.dirt) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + 2;
        if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === ID.water) {
          world.grid[world.idx(xx, yy)] = EMPTY_ID;
          world.state[i] = Math.min(8, world.state[i] + 3);
          break;
        }
      }
    }
    if (world.state[i] > 0 && rng() < 0.06) {
      const mature = world.state[i] <= 2 || world.life[i] >= 3;
      if (mature) {
        const branchDir = rng() < 0.5 ? -1 : 1;
        const bx = x + branchDir;
        const by = rng() < 0.4 ? y - 1 : y;
        if (world.inside(bx, by) && world.grid[world.idx(bx, by)] === EMPTY_ID) {
          const bIdx = world.idx(bx, by);
          world.grid[bIdx] = ID.leaf;
          world.state[bIdx] = 3;
          world.state[i]--;
          world.wake(bx, by);
          return;
        }
      }
      const xx = x + (rng() < 0.34 ? -1 : rng() < 0.5 ? 1 : 0);
      const yy = y - 1;
      if (world.inside(xx, yy)) {
        const target = world.idx(xx, yy);
        if (world.grid[target] === EMPTY_ID) {
          world.grid[target] = ID.plant;
          world.state[target] = world.state[i] - 1;
          world.life[target] = Math.min(255, world.life[i] + 1);
          world.state[i]--;
        }
      }
    }
    return;
  }

  if (m === ID.algae) {
    stepPhotosynthesis(world, x, y, i, m, ID, rng);
    if (world.heat[i] < 2 || world.nightMode) return;
    if (rng() < 0.02) {
      const dx = rng() < 0.5 ? -1 : 1;
      const dy = rng() < 0.5 ? 0 : -1;
      const xx = x + dx;
      const yy = y + dy;
      if (world.inside(xx, yy)) {
        const target = world.idx(xx, yy);
        if (world.grid[target] === ID.water) {
          world.grid[target] = ID.algae;
        }
      }
    }
    return;
  }

  if (m === ID.vine) {
    if (world.heat[i] > 80 && rng() < 0.05) {
      world.grid[i] = ID.ash;
      world.state[i] = 0;
      return;
    }
    if (stepPhotosynthesis(world, x, y, i, m, ID, rng)) return;
    if (world.heat[i] < 2 || world.nightMode) return;
    const above = y > 0 ? world.grid[i - world.width] : EMPTY_ID;
    const anchored = above === ID.wall || above === ID.wood || above === ID.vine;
    if (anchored && world.state[i] < 24 && y + 1 < world.height && world.grid[i + world.width] === EMPTY_ID && rng() < 0.04) {
      const below = i + world.width;
      world.grid[below] = ID.vine;
      world.state[below] = world.state[i] + 1;
      world.wake(x, y + 1);
    }
    return;
  }

  if (m === ID.cactus) {
    if (world.heat[i] > 140 && rng() < 0.04) {
      world.grid[i] = ID.ash;
      world.state[i] = 0;
      return;
    }
    if (stepPhotosynthesis(world, x, y, i, m, ID, rng)) return;
    if (world.heat[i] < 2 || world.nightMode) return;
    const below = y + 1 < world.height ? world.grid[i + world.width] : EMPTY_ID;
    if ((below === ID.sand || below === ID.cactus) && world.state[i] < 8 && y > 0 && world.grid[i - world.width] === EMPTY_ID && rng() < 0.025) {
      const above = i - world.width;
      world.grid[above] = ID.cactus;
      world.state[above] = world.state[i] + 1;
      world.wake(x, y - 1);
    }
    return;
  }

  if (m === ID.glow_flora) {
    if (world.heat[i] > 90 && rng() < 0.05) {
      world.grid[i] = ID.ash;
      world.state[i] = 0;
      return;
    }
    if (world.heat[i] < -10) return;
    if (world.state[i] < 6 && y > 0 && world.grid[i - world.width] === EMPTY_ID && rng() < 0.03) {
      const above = i - world.width;
      world.grid[above] = ID.glow_flora;
      world.state[above] = world.state[i] + 1;
      world.wake(x, y - 1);
    } else if (y + 1 < world.height && world.grid[i + world.width] === EMPTY_ID && rng() < 0.015) {
      world.grid[i + world.width] = ID.seed;
      world.wake(x, y + 1);
    }
    return;
  }

  if (m === ID.coral) {
    if (world.heat[i] > 45) {
      world.state[i] = 1; // Bleached
      return;
    }
    if (world.state[i] === 1) return;
    let inWater = false;
    let emptyAbove = -1;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const n = world.grid[j];
        if (n === ID.water) {
          inWater = true;
          if (emptyAbove === -1 && dy < 0) emptyAbove = j;
        } else if ((n === ID.co2 || n === ID.toxic) && rng() < 0.08) {
          world.grid[j] = ID.oxygen;
          world.wake(xx, yy);
        } else if (n === EMPTY_ID && dy < 0 && emptyAbove === -1) {
          emptyAbove = j;
        }
      }
    }
    if (inWater && emptyAbove !== -1 && rng() < 0.025) {
      world.grid[emptyAbove] = ID.oxygen;
      world.wake(emptyAbove % world.width, (emptyAbove / world.width) | 0);
    }
    const below = y + 1 < world.height ? world.grid[i + world.width] : EMPTY_ID;
    const anchored = below === ID.stone || below === ID.sand || below === ID.coral;
    if (inWater && anchored && y > 0 && world.grid[i - world.width] === ID.water && rng() < 0.015) {
      world.grid[i - world.width] = ID.coral;
      world.wake(x, y - 1);
    }
    return;
  }

  if (m === ID.slime_mold) {
    let targetDx = 0;
    let targetDy = 0;
    let bestD2 = 99;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const n = world.grid[world.idx(xx, yy)];
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (n === ID.fire || n === ID.salt || n === ID.acid)) {
          world.grid[i] = EMPTY_ID;
          world.state[i] = 0;
          world.wake(x, y);
          return;
        }
        if (n === ID.seed || n === ID.mushroom || n === ID.wood) {
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) {
            bestD2 = d2;
            targetDx = Math.sign(dx);
            targetDy = Math.sign(dy);
          }
        }
      }
    }
    if (bestD2 < 99 && rng() < 0.08) {
      const gx = x + targetDx;
      const gy = y + targetDy;
      if (world.inside(gx, gy) && world.grid[world.idx(gx, gy)] === EMPTY_ID) {
        world.grid[world.idx(gx, gy)] = ID.slime_mold;
        world.wake(gx, gy);
      }
    }
    return;
  }

  if (m === ID.mushroom) {
    if (world.heat[i] < 40 && rng() < 0.01) {
      const xx = x + (rng() < 0.5 ? -1 : 1);
      const yy = y - 1;
      if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === EMPTY_ID) {
        const below = world.inside(xx, y) ? world.grid[world.idx(xx, y)] : EMPTY_ID;
        if (below === ID.dirt || below === ID.wood) {
          world.grid[world.idx(xx, yy)] = ID.mushroom;
        }
      }
    }
    return;
  }

  if (m === ID.seed) {
    const onSoil = y + 1 < world.height && (world.grid[i + world.width] === ID.dirt || world.grid[i + world.width] === ID.clay);
    if (onSoil) {
      let hydrated = world.state[i] > 0;
      if (!hydrated) {
        for (let dy = -2; dy <= 2 && !hydrated; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === ID.water) {
              hydrated = true;
              break;
            }
          }
        }
      }
      if (hydrated && rng() < 0.08) {
        world.grid[i] = ID.plant;
        world.state[i] = 4;
        return;
      }
    }
    movePowder(world, x, y, i, rng);
    return;
  }

  if (m === ID.sponge) {
    if (world.heat[i] > 60 && world.state[i] > 0) {
      for (let dy = -1; dy <= 1 && world.state[i] > 0; dy++) {
        for (let dx = -1; dx <= 1 && world.state[i] > 0; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === EMPTY_ID) {
            world.grid[world.idx(xx, yy)] = ID.water;
            world.state[i]--;
          }
        }
      }
      return;
    }
    if (world.state[i] < 10) {
      for (let dy = -1; dy <= 1 && world.state[i] < 10; dy++) {
        for (let dx = -1; dx <= 1 && world.state[i] < 10; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === ID.water && rng() < 0.25) {
            world.grid[world.idx(xx, yy)] = EMPTY_ID;
            world.state[i]++;
          }
        }
      }
    }
  }
}

export function resolvePhaseTransition(world, i, rng = Math.random) {
  const m = world.grid[i];
  if (m === EMPTY_ID) return;
  const reg = world.registry;
  const def = reg.get(m);

  // Brittle shattering under extreme pressure waves.
  if (world.physics?.pressureEnabled && world._macro) {
    const x = i % world.width;
    const y = (i / world.width) | 0;
    const localP = Math.abs(world._macro.pressure[world._macro.cellToChunk(x, y)]);
    if (localP > 12) {
      const RID = getReactionIds(reg);
      if (m === RID.glass && rng() < 0.25) {
        world.grid[i] = RID.sand;
        return;
      }
      if (m === RID.brick && rng() < 0.15) {
        world.grid[i] = RID.gravel;
        return;
      }
    }
  }

  const pc = def?.phaseChange;
  if (!pc) return;

  const temp = world.heat[i];
  if (pc.meltTemp !== undefined && temp > pc.meltTemp) {
    world.grid[i] = reg.idOf(pc.meltInto);
    return;
  }
  if (pc.freezeTemp !== undefined && temp < pc.freezeTemp) {
    world.grid[i] = reg.idOf(pc.freezeInto);
    return;
  }
  if (pc.boilTemp !== undefined) {
    let effBoil = pc.boilTemp;
    if (world.physics?.vacuum) {
      effBoil = 15;
    } else if (world.physics?.pressureEnabled && world._macro) {
      const x = i % world.width;
      const y = (i / world.width) | 0;
      const localP = world._macro.pressure[world._macro.cellToChunk(x, y)];
      effBoil = Math.max(15, Math.min(180, pc.boilTemp + localP * 4));
    }
    if (temp > effBoil) {
      world.grid[i] = reg.idOf(pc.boilInto);
      world.life[i] = 220;
      return;
    }
  }
  if (pc.igniteTemp !== undefined && temp > pc.igniteTemp) {
    world.grid[i] = reg.idOf('fire');
    world.life[i] = 20 + rng() * 20;
  }
}
