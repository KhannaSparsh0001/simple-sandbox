import { EMPTY_ID } from '../materials/registry.js';

export function decodeGenome(genome) {
  const g = genome & 0xffff;
  const speedBits = g & 0x7; // 3 bits (0..7)
  const heatBits = (g >> 3) & 0xf; // 4 bits (0..15)
  const dietBits = (g >> 7) & 0x3; // 2 bits (0..3)
  const glowBits = (g >> 9) & 0x7; // 3 bits (0..7)
  const aggrBits = (g >> 12) & 0xf; // 4 bits (0..15)
  return {
    speed: 0.5 + speedBits * 0.25,
    heatTolerance: 40 + heatBits * 10,
    diet: dietBits,
    glow: glowBits,
    aggression: aggrBits,
  };
}

export function encodeGenome({ speed = 1, heatTolerance = 100, diet = 0, glow = 2, aggression = 2 } = {}) {
  const speedBits = Math.max(0, Math.min(7, Math.round((speed - 0.5) / 0.25))) & 0x7;
  const heatBits = Math.max(0, Math.min(15, Math.round((heatTolerance - 40) / 10))) & 0xf;
  const dietBits = Math.max(0, Math.min(3, diet | 0)) & 0x3;
  const glowBits = Math.max(0, Math.min(7, glow | 0)) & 0x7;
  const aggrBits = Math.max(0, Math.min(15, aggression | 0)) & 0xf;
  return (speedBits | (heatBits << 3) | (dietBits << 7) | (glowBits << 9) | (aggrBits << 12)) & 0xffff;
}

export function mutateGenome(genome, rng = Math.random, flips = 1) {
  let g = genome & 0xffff;
  for (let k = 0; k < flips; k++) {
    const bit = Math.floor(rng() * 16) & 15;
    g ^= (1 << bit);
  }
  return g & 0xffff;
}

export const SPECIES_DEFAULT_GENOME = {
  ant: 0b0010_000_01_0010_011,
  fish: 0b0001_001_00_0001_010,
  worm: 0b0000_000_10_0011_001,
  firefly: 0b0001_111_00_0010_100,
  frog: 0b0011_001_01_0011_100,
  bee: 0b0010_011_00_0010_101,
  spider: 0b0100_010_01_0010_100,
  tardigrade: 0b0001_000_11_1111_010,
};

/**
 * Continuous (x, y, vx, vy) artificial-life agent with energy, aging, and 16-bit genome.
 */
export class CritterAgent {
  constructor({ id, species = 'ant', x = 0, y = 0, vx = 0, vy = 0, energy = 100, maxEnergy = 200, age = 0, maxAge = 2400, genome = null }) {
    this.id = id;
    this.species = species;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.energy = energy;
    this.maxEnergy = maxEnergy;
    this.age = age;
    this.maxAge = maxAge;
    this.genome = genome ?? SPECIES_DEFAULT_GENOME[species] ?? 0x1234;
    this.dormant = false;
    this.alive = true;
  }

  get traits() {
    return decodeGenome(this.genome);
  }

  step(world, rng = Math.random, allAgents = null) {
    if (!this.alive) return null;
    const traits = this.traits;
    const ix = Math.max(0, Math.min(world.width - 1, Math.round(this.x)));
    const iy = Math.max(0, Math.min(world.height - 1, Math.round(this.y)));
    const curIdx = world.idx(ix, iy);
    const localHeat = world.heat[curIdx];
    const reg = world.registry;
    const customDef = reg.get(reg.idOf(this.species));
    const habitat = customDef?.class === 'critter' ? (customDef.habitat || 'land') : null;
    const customDiet = customDef?.class === 'critter' ? (customDef.diet || 'herbivore') : null;
    const isExtremophile = this.species === 'tardigrade' || customDiet === 'extremophile';
    const waterId = reg.idOf('water');
    const inWater = world.grid[curIdx] === waterId;

    // Tardigrade / custom extremophile cryptobiosis: survives -200C vacuum & radiation dormant, wakes in warm water
    if (isExtremophile) {
      if (localHeat < -15 || (world.physics?.vacuum && !inWater)) {
        this.dormant = true;
        this.vx = 0;
        this.vy = 0;
        return null;
      }
      if (inWater && localHeat >= 0) {
        this.dormant = false;
      }
    }

    this.age++;
    this.energy -= 0.25 + 0.08 * traits.speed;

    if (!isExtremophile && (localHeat > traits.heatTolerance || localHeat < -15)) {
      this.energy -= (localHeat > traits.heatTolerance ? (localHeat - traits.heatTolerance) * 0.2 : 1.5);
    }

    if (this.energy <= 0 || this.age >= this.maxAge) {
      this.alive = false;
      return null;
    }

    const foodIds = new Set([
      reg.idOf('plant'),
      reg.idOf('seed'),
      reg.idOf('leaf'),
      reg.idOf('algae'),
      reg.idOf('mushroom'),
    ]);
    if (this.species === 'worm' || customDiet === 'mineral') {
      foodIds.add(reg.idOf('dirt'));
      if (customDiet === 'mineral') {
        foodIds.add(reg.idOf('sand'));
        foodIds.add(reg.idOf('stone'));
      }
    }
    if (this.species === 'bee') foodIds.add(reg.idOf('honey'));
    const radId = reg.idOf('radioactive');
    const toxicId = reg.idOf('toxic');
    const cactusId = reg.idOf('cactus');
    const plantId = reg.idOf('plant');
    const leafId = reg.idOf('leaf');
    const seedId = reg.idOf('seed');
    const woodId = reg.idOf('wood');
    const wallId = reg.idOf('wall');
    const webId = reg.idOf('web');
    const honeyId = reg.idOf('honey');
    const antId = reg.idOf('ant');
    const fireflyId = reg.idOf('firefly');

    // Web trap slows/stops flying insects
    if ((this.species === 'firefly' || this.species === 'bee') && world.grid[curIdx] === webId) {
      this.vx = 0;
      this.vy = 0;
      return null;
    }

    // Frog & custom predator: hunt nearby CritterAgents
    if ((this.species === 'frog' || customDiet === 'predator') && Array.isArray(allAgents) && this.energy < this.maxEnergy) {
      for (const other of allAgents) {
        if (!other.alive || other === this) continue;
        if (this.species === 'frog' && other.species !== 'ant' && other.species !== 'firefly') continue;
        if (customDiet === 'predator' && other.species === this.species) continue;
        if (Math.hypot(other.x - this.x, other.y - this.y) <= 2.2) {
          other.alive = false;
          this.energy = Math.min(this.maxEnergy, this.energy + 60);
          break;
        }
      }
    }

    // Check 3x3 neighborhood for food, radiation mutations, and hazards
    let ate = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = ix + dx;
        const yy = iy + dy;
        if (!world.inside(xx, yy)) continue;
        const j = world.idx(xx, yy);
        const m = world.grid[j];
        if (m === cactusId) {
          this.energy -= 6;
        } else if (m === radId || m === toxicId) {
          if (rng() < 0.25) {
            this.genome = mutateGenome(this.genome, rng, 1);
          }
        } else if (this.species === 'frog' && (m === antId || m === fireflyId) && this.energy < this.maxEnergy) {
          world.grid[j] = EMPTY_ID;
          world.wake(xx, yy);
          this.energy = Math.min(this.maxEnergy, this.energy + 60);
          ate = true;
        } else if (this.species === 'bee' && (m === plantId || m === leafId)) {
          if (rng() < 0.25 && yy + 1 < world.height && world.grid[world.idx(xx, yy + 1)] === EMPTY_ID) {
            world.grid[world.idx(xx, yy + 1)] = seedId;
            world.wake(xx, yy + 1);
          }
          if (!ate && this.energy < this.maxEnergy) {
            this.energy = Math.min(this.maxEnergy, this.energy + 25);
            ate = true;
          }
        } else if (this.species === 'bee' && m === woodId && this.energy >= 110 && rng() < 0.12) {
          if (yy + 1 < world.height && world.grid[world.idx(xx, yy + 1)] === EMPTY_ID) {
            world.grid[world.idx(xx, yy + 1)] = honeyId;
            world.wake(xx, yy + 1);
            this.energy -= 15;
          }
        } else if (this.species === 'spider' && (m === wallId || m === woodId) && rng() < 0.08) {
          if (yy + 1 < world.height && world.grid[world.idx(xx, yy + 1)] === EMPTY_ID) {
            world.grid[world.idx(xx, yy + 1)] = webId;
            world.wake(xx, yy + 1);
          }
        } else if (!ate && this.species !== 'frog' && foodIds.has(m) && this.energy < (this.species === 'bee' && m === honeyId ? 80 : this.maxEnergy)) {
          world.grid[j] = EMPTY_ID;
          world.wake(xx, yy);
          this.energy = Math.min(this.maxEnergy, this.energy + 45);
          ate = true;
        }
      }
    }

    // Continuous steering and gravity
    const g = world.gravity ?? 1;
    if (this.species === 'firefly' || this.species === 'bee' || habitat === 'air') {
      this.vx = Math.max(-traits.speed, Math.min(traits.speed, this.vx + (rng() - 0.5) * 0.6));
      this.vy = Math.max(-traits.speed, Math.min(traits.speed, this.vy + (rng() - 0.5) * 0.6));
    } else if (this.species === 'frog') {
      if (inWater) {
        this.vx = Math.max(-traits.speed, Math.min(traits.speed, this.vx + (rng() - 0.5) * 0.5));
        this.vy = Math.max(-0.8, Math.min(0.8, this.vy + (rng() - 0.5) * 0.35));
      } else {
        if (Math.abs(this.vx) < 0.15 || rng() < 0.08) {
          this.vx = (rng() < 0.5 ? -1 : 1) * traits.speed * 0.8;
        }
        if (rng() < 0.12 && this.vy >= 0) {
          this.vy = -1.2 * g;
        } else {
          this.vy += 0.25 * g;
        }
      }
    } else if (this.species === 'fish' || habitat === 'water') {
      if (inWater) {
        this.vx = Math.max(-traits.speed, Math.min(traits.speed, this.vx + (rng() - 0.5) * 0.5));
        this.vy = Math.max(-0.8, Math.min(0.8, this.vy + (rng() - 0.5) * 0.35));
      } else {
        this.vy += 0.2 * g;
      }
    } else {
      if (Math.abs(this.vx) < 0.15 || rng() < 0.08) {
        this.vx = (rng() < 0.5 ? -1 : 1) * traits.speed * 0.7;
      }
      this.vy += 0.25 * g;
    }

    const nx = Math.max(0, Math.min(world.width - 1, this.x + this.vx));
    const ny = Math.max(0, Math.min(world.height - 1, this.y + this.vy));
    const nix = Math.round(nx);
    const niy = Math.round(ny);
    const nIdx = world.idx(nix, niy);
    const nMat = world.grid[nIdx];
    const nDef = reg.get(nMat);

    const passable =
      nMat === EMPTY_ID ||
      nDef?.class === 'liquid' ||
      nDef?.class === 'gas' ||
      ((this.species === 'spider' || this.species === 'firefly' || this.species === 'bee') && nMat === webId) ||
      ((this.species === 'worm' || habitat === 'burrow') && (nMat === reg.idOf('dirt') || nMat === reg.idOf('sand')));

    if (passable) {
      this.x = nx;
      this.y = ny;
      world.wake(nix, niy);
    } else {
      this.vx = -this.vx * 0.5;
      this.vy = 0;
    }

    // Reproduce when energy is high
    if (this.energy >= 160) {
      this.energy -= 70;
      return {
        species: this.species,
        x: this.x,
        y: this.y,
        vx: -this.vx,
        vy: this.vy,
        energy: 80,
        genome: mutateGenome(this.genome, rng, 1),
      };
    }
    return null;
  }
}
