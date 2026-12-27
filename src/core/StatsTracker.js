import { EMPTY_ID } from '../materials/registry.js';

/**
 * Computes world/biosphere telemetry snapshots and maintains a fixed-size
 * ring buffer of historical samples for sparkline charts.
 */
export class StatsTracker {
  constructor(maxSamples = 60) {
    this.maxSamples = maxSamples;
    this.history = [];
    this._counts = new Int32Array(256);
  }

  clear() {
    this.history.length = 0;
  }

  collectSnapshot(world, tick = 0, macro = null) {
    const reg = world.registry;
    this._counts.fill(0);

    let totalFilled = 0;
    let heatSum = 0;
    let minTemp = Infinity;
    let maxTemp = -Infinity;

    for (let i = 0; i < world.size; i++) {
      const m = world.grid[i];
      if (m !== EMPTY_ID) {
        this._counts[m]++;
        totalFilled++;
        const h = world.heat[i];
        heatSum += h;
        if (h < minTemp) minTemp = h;
        if (h > maxTemp) maxTemp = h;
      }
    }

    const amb = world.ambientTemp ?? 20;
    const avgTemp = totalFilled > 0 ? heatSum / totalFilled : amb;
    if (totalFilled === 0) {
      minTemp = amb;
      maxTemp = amb;
    }

    let activeChunks = 0;
    for (let c = 0; c < world.activeChunks.length; c++) {
      if (world.activeChunks[c]) activeChunks++;
    }

    const topPairs = [];
    let floraTotal = 0;
    for (let id = 1; id < 256; id++) {
      const n = this._counts[id];
      if (n <= 0) continue;
      topPairs.push([id, n]);
      if (reg.get(id)?.class === 'plant') floraTotal += n;
    }
    topPairs.sort((a, b) => b[1] - a[1]);

    const topMaterials = topPairs.slice(0, 6).map(([id, count]) => {
      const def = reg.get(id);
      return {
        id,
        name: def?.name || `#${id}`,
        color: def?.color || '#94a3b8',
        count,
        pct: totalFilled > 0 ? (count / totalFilled) * 100 : 0,
      };
    });

    const coralId = reg.idOf('coral');
    let bleachedCoral = 0;
    if (coralId > 0 && this._counts[coralId] > 0) {
      for (let i = 0; i < world.size; i++) {
        if (world.grid[i] === coralId && world.state[i] === 1) bleachedCoral++;
      }
    }

    const agents = world.critters?.agents || [];
    let aliveAgents = 0;
    let dormantAgents = 0;
    let speedSum = 0;
    let heatTolSum = 0;
    let glowSum = 0;
    let energySum = 0;
    const bySpecies = {};

    for (const a of agents) {
      if (!a.alive) continue;
      aliveAgents++;
      if (a.dormant) dormantAgents++;
      const t = a.traits;
      speedSum += t.speed;
      heatTolSum += t.heatTolerance;
      glowSum += t.glow;
      energySum += a.energy;
      bySpecies[a.species] = (bySpecies[a.species] || 0) + 1;
    }

    let peakPressure = 0;
    let totalMass = 0;
    let totalCharge = 0;
    if (macro) {
      for (let c = 0; c < macro.size; c++) {
        const ap = Math.abs(macro.pressure[c]);
        if (ap > peakPressure) peakPressure = ap;
        totalMass += macro.mass[c];
        totalCharge += macro.charge[c];
      }
    }

    return {
      tick,
      totalFilled,
      fillPct: world.size > 0 ? (totalFilled / world.size) * 100 : 0,
      activeChunks,
      totalChunks: world.activeChunks.length,
      minTemp,
      avgTemp,
      maxTemp,
      topMaterials,
      gases: {
        o2: this._counts[reg.idOf('oxygen')] || 0,
        co2: this._counts[reg.idOf('co2')] || 0,
        steam: this._counts[reg.idOf('steam')] || 0,
        hydrogen: this._counts[reg.idOf('hydrogen')] || 0,
      },
      flora: {
        total: floraTotal,
        bleachedCoral,
      },
      critters: {
        total: aliveAgents,
        dormant: dormantAgents,
        bySpecies,
        avgSpeed: aliveAgents > 0 ? speedSum / aliveAgents : 0,
        avgHeatTolerance: aliveAgents > 0 ? heatTolSum / aliveAgents : 0,
        avgGlow: aliveAgents > 0 ? glowSum / aliveAgents : 0,
        avgEnergy: aliveAgents > 0 ? energySum / aliveAgents : 0,
      },
      macro: { peakPressure, totalMass, totalCharge },
      cosmic: {
        photons: world.particles?.items.reduce((n, p) => n + (p.kind === 'photon' ? 1 : 0), 0) || 0,
        neutrinos: world.particles?.items.reduce((n, p) => n + (p.kind === 'neutrino' ? 1 : 0), 0) || 0,
        ripples: macro?.ripples?.length || 0,
        qgp: this._counts[reg.idOf('qgp')] || 0,
        darkMatter: this._counts[reg.idOf('darkmatter')] || 0,
      },
    };
  }

  sample(world, tick = 0) {
    const snap = this.collectSnapshot(world, tick);
    this.history.push({
      tick,
      o2: snap.gases.o2,
      co2: snap.gases.co2,
      flora: snap.flora.total,
      agents: snap.critters.total,
      avgTemp: snap.avgTemp,
    });
    if (this.history.length > this.maxSamples) {
      this.history.shift();
    }
    return snap;
  }
}
