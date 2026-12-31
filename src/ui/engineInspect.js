const COSMOS_KIND_NAMES = ['Dust', 'Asteroid', 'Planet', 'Gas Giant', 'Star', 'White Dwarf', 'Neutron Star', 'Black Hole', 'Dark Matter'];
const QUANTUM_NAMES = ['Electron (e⁻)', 'Positron (e⁺)', 'Proton (p⁺)', 'Neutron (n⁰)', 'Photon (γ)', 'Neutrino (ν)', 'Quark', 'Muon'];

/**
 * Formats hover-inspect status text for Cosmos and Quantum engines.
 */
export function formatEngineInspect({ engineId, cosmosEngine, quantumEngine, hoverCell, width, height }) {
  if (engineId === 'cosmos') {
    const { wx, wy } = cosmosEngine.renderer.screenToWorld(hoverCell.x, hoverCell.y, width, height);
    const idx = cosmosEngine.renderer.pickBodyAt(cosmosEngine.store, wx, wy, 10 / cosmosEngine.renderer.zoom);
    if (idx === -1) return `Cosmos · (${wx.toFixed(1)}, ${wy.toFixed(1)})`;
    const st = cosmosEngine.store;
    const spd = Math.hypot(st.vx[idx], st.vy[idx]);
    return `${COSMOS_KIND_NAMES[st.kind[idx]] || 'Body'} #${idx} · m=${st.mass[idx].toFixed(1)} · v=${spd.toFixed(2)} · T=${Math.round(st.temp[idx])}K · r=${st.radius[idx].toFixed(1)}`;
  }

  const st = quantumEngine.store;
  let best = -1;
  let bestD2 = 64;
  for (let i = 0; i < st.count; i++) {
    if (!st.alive[i]) continue;
    const d2 = (st.x[i] - hoverCell.x) ** 2 + (st.y[i] - hoverCell.y) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  if (best === -1) return `Quantum · (${hoverCell.x}, ${hoverCell.y})`;
  const spd = Math.hypot(st.vx[best], st.vy[best]);
  return `${QUANTUM_NAMES[st.kind[best]] || 'Particle'} #${best} · q=${st.q[best].toFixed(2)} · m=${st.m[best].toFixed(2)} · v=${spd.toFixed(2)}${st.energyMeV[best] ? ` · E=${st.energyMeV[best].toFixed(2)} MeV` : ''}`;
}
