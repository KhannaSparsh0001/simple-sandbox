import { CritterAgent } from './CritterAgent.js';

/**
 * Manages continuous evolvable critter agents alongside the pixel grid.
 */
export class CritterManager {
  constructor(maxAgents = 120) {
    this.agents = [];
    this.nextId = 1;
    this.maxAgents = maxAgents;
  }

  clear() {
    this.agents = [];
    this.nextId = 1;
  }

  spawn(species, x, y, opts = {}) {
    if (this.agents.length >= this.maxAgents) return null;
    const agent = new CritterAgent({
      id: this.nextId++,
      species,
      x,
      y,
      ...opts,
    });
    this.agents.push(agent);
    return agent;
  }

  step(world, tick, rng = Math.random) {
    const newborns = [];
    for (const agent of this.agents) {
      const childSpec = agent.step(world, rng, this.agents);
      if (childSpec && this.agents.length + newborns.length < this.maxAgents) {
        newborns.push(childSpec);
      }
    }
    for (const spec of newborns) {
      this.spawn(spec.species, spec.x, spec.y, spec);
    }
    this.agents = this.agents.filter((a) => a.alive);
  }

  serialize() {
    return this.agents.map((a) => ({
      id: a.id,
      species: a.species,
      x: a.x,
      y: a.y,
      vx: a.vx,
      vy: a.vy,
      energy: a.energy,
      maxEnergy: a.maxEnergy,
      age: a.age,
      maxAge: a.maxAge,
      genome: a.genome,
    }));
  }

  deserialize(list) {
    this.agents = Array.isArray(list)
      ? list.map((a) => new CritterAgent(a))
      : [];
    this.nextId = this.agents.reduce((max, a) => Math.max(max, (a.id || 0) + 1), 1);
  }
}
