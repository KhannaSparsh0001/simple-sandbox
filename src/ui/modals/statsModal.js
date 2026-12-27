function drawSparkline(ctx, w, h, series, color, maxVal) {
  if (series.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const denom = Math.max(1, maxVal);
  for (let i = 0; i < series.length; i++) {
    const px = (i / (series.length - 1)) * (w - 8) + 4;
    const py = h - 6 - Math.min(1, Math.max(0, series[i] / denom)) * (h - 14);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

/**
 * World & Biosphere Stats Modal: KPIs, Canvas 2D sparklines, top materials, and evolution metrics.
 */
export function initStatsModal({ root, world, sim, statsTracker, getFps, getEngine }) {
  const statsModal = root.getElementById('statsModal');
  const statsBtn = root.getElementById('statsBtn');
  const statsKpis = root.getElementById('statsKpis');
  const statsChart = root.getElementById('statsChart');
  const statsMaterials = root.getElementById('statsMaterials');
  const statsBiosphere = root.getElementById('statsBiosphere');

  function renderEngineStatsModal(engine) {
    const st = engine.getStats();
    if (engine.id === 'cosmos') {
      const store = engine.store;
      let totalMass = 0;
      const counts = {};
      const kindNames = ['Dust', 'Asteroid', 'Planet', 'Gas Giant', 'Star', 'White Dwarf', 'Neutron Star', 'Black Hole', 'Dark Matter'];
      const kindColors = ['#cbd5e1', '#94a3b8', '#60a5fa', '#f59e0b', '#fde047', '#e0f2fe', '#7dd3fc', '#7c3aed', '#a855f7'];
      for (let i = 0; i < store.count; i++) {
        if (!store.alive[i]) continue;
        totalMass += store.mass[i];
        const k = store.kind[i];
        counts[k] = (counts[k] || 0) + 1;
      }
      statsKpis.innerHTML = `
        <div class="stats-kpi"><span>Tick · FPS</span><strong>${st.tick.toLocaleString()} · ${getFps()}</strong></div>
        <div class="stats-kpi"><span>Bodies · Ripples</span><strong>${st.bodyCount} · ${st.ripples}</strong></div>
        <div class="stats-kpi"><span>Total Mass</span><strong>${totalMass.toFixed(1)}</strong></div>
        <div class="stats-kpi"><span>Energy · L</span><strong>${st.totalEnergy.toFixed(1)} · ${st.angularMomentum.toFixed(1)}</strong></div>
      `;
      if (statsChart) statsChart.getContext('2d').clearRect(0, 0, statsChart.width, statsChart.height);
      const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      if (statsMaterials) {
        statsMaterials.innerHTML = entries.length === 0
          ? '<div class="stats-bio-row"><span>Cosmos is empty</span><strong>0</strong></div>'
          : entries.map(([k, n]) => {
            const pct = (n / Math.max(1, st.bodyCount)) * 100;
            return `<div class="stats-bar-row"><div class="stats-bar-head"><span>${kindNames[k] || k}</span><span>${n} (${pct.toFixed(1)}%)</span></div><div class="stats-bar-track"><div class="stats-bar-fill" style="width:${Math.max(3, pct)}%;background:${kindColors[k] || '#94a3b8'}"></div></div></div>`;
          }).join('');
      }
      if (statsBiosphere) {
        statsBiosphere.innerHTML = `
          <div class="stats-bio-row"><span>Linear Momentum |P|</span><strong>${st.momentum.toFixed(2)}</strong></div>
          <div class="stats-bio-row"><span>Hubble Expansion H₀</span><strong>${engine.config.hubbleRate.toFixed(3)}</strong></div>
          <div class="stats-bio-row"><span>GW Damping</span><strong>${engine.config.gwDamping.toFixed(3)}</strong></div>
        `;
      }
      return;
    }

    if (engine.id === 'quantum') {
      const store = engine.store;
      const counts = {};
      const qNames = ['Electron (e⁻)', 'Positron (e⁺)', 'Proton (p⁺)', 'Neutron (n⁰)', 'Photon (γ)', 'Neutrino (ν)', 'Quark', 'Muon'];
      const qColors = ['#38bdf8', '#fb7185', '#ef4444', '#cbd5e1', '#facc15', '#34d399', '#c084fc', '#f97316'];
      let totalQ = 0;
      for (let i = 0; i < store.count; i++) {
        if (!store.alive[i]) continue;
        totalQ += store.q[i];
        const k = store.kind[i];
        counts[k] = (counts[k] || 0) + 1;
      }
      statsKpis.innerHTML = `
        <div class="stats-kpi"><span>Tick · FPS</span><strong>${st.tick.toLocaleString()} · ${getFps()}</strong></div>
        <div class="stats-kpi"><span>Particles</span><strong>${st.particleCount}</strong></div>
        <div class="stats-kpi"><span>Flashes · Elements</span><strong>${st.flashes} · ${st.elements}</strong></div>
        <div class="stats-kpi"><span>Net Charge Q</span><strong>${totalQ.toFixed(2)}</strong></div>
      `;
      if (statsChart) statsChart.getContext('2d').clearRect(0, 0, statsChart.width, statsChart.height);
      const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      if (statsMaterials) {
        statsMaterials.innerHTML = entries.length === 0
          ? '<div class="stats-bio-row"><span>Collider is empty</span><strong>0</strong></div>'
          : entries.map(([k, n]) => {
            const pct = (n / Math.max(1, st.particleCount)) * 100;
            return `<div class="stats-bar-row"><div class="stats-bar-head"><span>${qNames[k] || k}</span><span>${n} (${pct.toFixed(1)}%)</span></div><div class="stats-bar-track"><div class="stats-bar-fill" style="width:${Math.max(3, pct)}%;background:${qColors[k] || '#94a3b8'}"></div></div></div>`;
          }).join('');
      }
      if (statsBiosphere) {
        statsBiosphere.innerHTML = `
          <div class="stats-bio-row"><span>Uniform Bz</span><strong>${engine.field.uniformBz.toFixed(2)}</strong></div>
          <div class="stats-bio-row"><span>Coulomb k</span><strong>${engine.config.kCoulomb.toFixed(2)}</strong></div>
          <div class="stats-bio-row"><span>Bounds</span><strong>${engine.config.bounceBounds ? 'Bounce' : engine.config.wrapBounds ? 'Wrap' : 'Open'}</strong></div>
        `;
      }
    }
  }

  function renderStatsModal() {
    if (!statsModal || !statsKpis) return;
    const engine = getEngine?.();
    if (engine && engine.id !== 'sandbox') {
      renderEngineStatsModal(engine);
      return;
    }
    const snap = statsTracker.collectSnapshot(world, sim.tick, sim.macro);
    statsKpis.innerHTML = `
      <div class="stats-kpi"><span>Tick · FPS</span><strong>${snap.tick.toLocaleString()} · ${getFps()}</strong></div>
      <div class="stats-kpi"><span>Filled · Chunks</span><strong>${snap.fillPct.toFixed(1)}% · ${snap.activeChunks}/${snap.totalChunks}</strong></div>
      <div class="stats-kpi"><span>Temp (Min/Avg/Max)</span><strong>${Math.round(snap.minTemp)}° / ${Math.round(snap.avgTemp)}° / ${Math.round(snap.maxTemp)}°</strong></div>
      <div class="stats-kpi"><span>Peak P · Mass</span><strong>${snap.macro.peakPressure.toFixed(1)} · ${Math.round(snap.macro.totalMass).toLocaleString()}</strong></div>
    `;

    if (statsChart) {
      const ctx = statsChart.getContext('2d');
      const w = statsChart.width;
      const h = statsChart.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();

      const hist = statsTracker.history;
      if (hist.length >= 2) {
        const gasMax = Math.max(10, ...hist.map((s) => Math.max(s.o2, s.co2)));
        const bioMax = Math.max(10, ...hist.map((s) => Math.max(s.flora, s.agents)));
        drawSparkline(ctx, w, h, hist.map((s) => s.o2), '#60a5fa', gasMax);
        drawSparkline(ctx, w, h, hist.map((s) => s.co2), '#94a3b8', gasMax);
        drawSparkline(ctx, w, h, hist.map((s) => s.flora), '#4ade80', bioMax);
        drawSparkline(ctx, w, h, hist.map((s) => s.agents * 4), '#facc15', bioMax);
        drawSparkline(ctx, w, h, hist.map((s) => s.avgTemp + 200), '#fb7185', 800);
      }
    }

    if (statsMaterials) {
      if (snap.topMaterials.length === 0) {
        statsMaterials.innerHTML = '<div class="stats-bio-row"><span>Grid is empty</span><strong>0</strong></div>';
      } else {
        statsMaterials.innerHTML =
          snap.topMaterials
            .map(
              (m) => `
          <div class="stats-bar-row">
            <div class="stats-bar-head"><span>${m.name}</span><span>${m.count.toLocaleString()} (${m.pct.toFixed(1)}%)</span></div>
            <div class="stats-bar-track"><div class="stats-bar-fill" style="width:${Math.max(3, m.pct)}%;background:${m.color}"></div></div>
          </div>`
            )
            .join('') +
          `<div class="stats-bio-row"><span>O₂ / CO₂ / Steam / H₂</span><strong>${snap.gases.o2} / ${snap.gases.co2} / ${snap.gases.steam} / ${snap.gases.hydrogen}</strong></div>`;
      }
    }

    if (statsBiosphere) {
      const spSummary =
        Object.entries(snap.critters.bySpecies)
          .map(([k, n]) => `${k}:${n}`)
          .join(' · ') || 'None';
      statsBiosphere.innerHTML = `
        <div class="stats-bio-row"><span>Flora cells</span><strong>${snap.flora.total.toLocaleString()}</strong></div>
        <div class="stats-bio-row"><span>Bleached Coral</span><strong>${snap.flora.bleachedCoral}</strong></div>
        <div class="stats-bio-row"><span>CritterAgents (Dormant)</span><strong>${snap.critters.total} (${snap.critters.dormant})</strong></div>
        <div class="stats-bio-row"><span>Avg Energy</span><strong>${snap.critters.avgEnergy.toFixed(1)}</strong></div>
        <div class="stats-bio-row"><span>Avg Speed</span><strong>${snap.critters.avgSpeed.toFixed(2)}</strong></div>
        <div class="stats-bio-row"><span>Avg Heat Tol / Glow</span><strong>${Math.round(snap.critters.avgHeatTolerance)}° / ${snap.critters.avgGlow.toFixed(1)}</strong></div>
        <div class="stats-bio-row"><span>Photons / Neutrinos / GW Ripples</span><strong>${snap.cosmic.photons} / ${snap.cosmic.neutrinos} / ${snap.cosmic.ripples}</strong></div>
        <div class="stats-bio-row"><span>QGP / Dark Matter</span><strong>${snap.cosmic.qgp} / ${snap.cosmic.darkMatter}</strong></div>
        <div class="stats-bio-row"><span>Species</span><strong>${spSummary}</strong></div>
      `;
    }
  }

  if (statsBtn && statsModal) {
    statsBtn.onclick = () => {
      renderStatsModal();
      statsModal.showModal();
    };
    root.getElementById('statsClose').onclick = () => statsModal.close();
    statsModal.addEventListener('click', (e) => {
      if (e.target === statsModal) statsModal.close();
    });
  }

  return {
    renderStatsModal,
    isOpen: () => Boolean(statsModal?.open),
  };
}
