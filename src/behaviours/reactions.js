import { EMPTY_ID } from '../materials/registry.js';
import { moveGas, moveLiquid, movePowder } from './movement.js';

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

export function updateMaterialCell(world, x, y, rng = Math.random) {
  const i = world.idx(x, y);
  const m = world.grid[i];
  if (m === EMPTY_ID) return;

  const reg = world.registry;
  const def = reg.get(m);
  if (!def || def.class === 'tool') return;

  const ID = {
    snow: reg.idOf('snow'),
    water: reg.idOf('water'),
    lava: reg.idOf('lava'),
    acid: reg.idOf('acid'),
    stone: reg.idOf('stone'),
    salt: reg.idOf('salt'),
    sand: reg.idOf('sand'),
    smoke: reg.idOf('smoke'),
    steam: reg.idOf('steam'),
    fog: reg.idOf('fog'),
    toxic: reg.idOf('toxic'),
    hydrogen: reg.idOf('hydrogen'),
    co2: reg.idOf('co2'),
    fire: reg.idOf('fire'),
    plasma: reg.idOf('plasma'),
    electricity: reg.idOf('electricity'),
    gunpowder: reg.idOf('gunpowder'),
    explosive: reg.idOf('explosive'),
    radioactive: reg.idOf('radioactive'),
    plant: reg.idOf('plant'),
    mushroom: reg.idOf('mushroom'),
    algae: reg.idOf('algae'),
    seed: reg.idOf('seed'),
    dirt: reg.idOf('dirt'),
    clay: reg.idOf('clay'),
    sponge: reg.idOf('sponge'),
    metal: reg.idOf('metal'),
    copper: reg.idOf('copper'),
    iron: reg.idOf('iron'),
    steel: reg.idOf('steel'),
    wood: reg.idOf('wood'),
    brick: reg.idOf('brick'),
  };

  if (m === ID.salt) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === ID.water && rng() < 0.15) {
          world.grid[i] = EMPTY_ID;
          world.life[i] = 0;
          return;
        }
      }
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
            if (--world.life[i] <= 0) {
              world.grid[i] = EMPTY_ID;
              world.life[i] = 0;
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
          if (world.grid[j] === ID.fire) {
            world.grid[j] = ID.steam;
            world.life[j] = 35;
          }
        }
      }
    }
    moveLiquid(world, x, y, i, rng);
    return;
  }

  if (def.class === 'gas') {
    if (m === ID.hydrogen) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (!world.inside(xx, yy)) continue;
          const v = world.grid[world.idx(xx, yy)];
          if (v === ID.fire || v === ID.plasma || v === ID.electricity) {
            world.grid[i] = ID.fire;
            world.life[i] = 16;
            world.heat[i] = 320;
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
    }
    if (m === ID.smoke || m === ID.steam || m === ID.fog || m === ID.toxic) {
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
      world.grid[i] = m === ID.fire ? ID.smoke : EMPTY_ID;
      world.life[i] = m === ID.fire ? 30 : 0;
      return;
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        igniteCell(world, j, rng);
        world.heat[j] = Math.max(world.heat[j], m === ID.plasma ? 350 : 130);
        if (world.grid[j] === ID.water && rng() < 0.12) {
          world.grid[i] = ID.steam;
          world.life[i] = 25;
        }
      }
    }
    if (y > 0 && world.grid[i - world.width] === EMPTY_ID && rng() < 0.25) {
      world.grid[i - world.width] = ID.smoke;
      world.life[i - world.width] = 30;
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
        if (neighborDef && neighborDef.conductivity > 0 && rng() < 0.12) {
          world.heat[j] = Math.max(world.heat[j], 100);
          if (rng() < 0.08) {
            world.grid[j] = ID.electricity;
            world.life[j] = 2;
          }
        }
      }
    }
    return;
  }

  if (m === ID.gunpowder) {
    let triggered = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === ID.fire) {
          triggered = true;
        }
      }
    }
    if (triggered) {
      for (let oy = -3; oy <= 3; oy++) {
        for (let ox = -3; ox <= 3; ox++) {
          const tx = x + ox;
          const ty = y + oy;
          if (world.inside(tx, ty) && rng() < 0.6) {
            const j = world.idx(tx, ty);
            world.grid[j] = ID.fire;
            world.life[j] = 8 + rng() * 12;
          }
        }
      }
      return;
    }
    movePowder(world, x, y, i, rng);
    return;
  }

  if (m === ID.explosive) {
    let triggered = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === ID.fire) {
          triggered = true;
        }
      }
    }
    if (triggered) {
      for (let oy = -8; oy <= 8; oy++) {
        for (let ox = -8; ox <= 8; ox++) {
          const tx = x + ox;
          const ty = y + oy;
          if (world.inside(tx, ty) && ox * ox + oy * oy < 65 && rng() < 0.8) {
            const j = world.idx(tx, ty);
            world.grid[j] = ID.fire;
            world.life[j] = 12 + rng() * 16;
          }
        }
      }
    }
    return;
  }

  if (m === ID.radioactive) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const neighborDef = reg.get(world.grid[j]);
        if (neighborDef && neighborDef.flammability > 0 && rng() < 0.001) {
          world.grid[j] = ID.fire;
        }
      }
    }
    return;
  }

  if (m === ID.plant || m === ID.mushroom || m === ID.algae) {
    if (rng() < 0.001) {
      const xx = x + (rng() < 0.5 ? -1 : 1);
      const yy = y - 1;
      if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === EMPTY_ID && rng() < 0.5) {
        world.grid[world.idx(xx, yy)] = m;
      }
    }
    return;
  }

  if (m === ID.seed) {
    if (y + 1 < world.height && (world.grid[i + world.width] === ID.dirt || world.grid[i + world.width] === ID.clay) && rng() < 0.03) {
      world.grid[i] = ID.plant;
      return;
    }
    movePowder(world, x, y, i, rng);
    return;
  }

  if (m === ID.sponge) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === ID.water && rng() < 0.1) {
          world.grid[world.idx(xx, yy)] = EMPTY_ID;
        }
      }
    }
  }
}

export function resolvePhaseTransition(world, i, rng = Math.random) {
  const m = world.grid[i];
  if (m === EMPTY_ID) return;
  const def = world.registry.get(m);
  const pc = def?.phaseChange;
  if (!pc) return;

  const temp = world.heat[i];
  if (pc.meltTemp !== undefined && temp > pc.meltTemp) {
    world.grid[i] = world.registry.idOf(pc.meltInto);
    return;
  }
  if (pc.freezeTemp !== undefined && temp < pc.freezeTemp) {
    world.grid[i] = world.registry.idOf(pc.freezeInto);
    return;
  }
  if (pc.boilTemp !== undefined && temp > pc.boilTemp) {
    world.grid[i] = world.registry.idOf(pc.boilInto);
    world.life[i] = 35;
    return;
  }
  if (pc.igniteTemp !== undefined && temp > pc.igniteTemp) {
    world.grid[i] = world.registry.idOf('fire');
    world.life[i] = 20 + rng() * 20;
  }
}
