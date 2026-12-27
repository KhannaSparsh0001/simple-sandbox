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
export function initStatsModal({ root, world, sim, statsTracker, getFps }) {
  const statsModal = root.getElementById('statsModal');
  const statsBtn = root.getElementById('statsBtn');
  const statsKpis = root.getElementById('statsKpis');
  const statsChart = root.getElementById('statsChart');
  const statsMaterials = root.getElementById('statsMaterials');
  const statsBiosphere = root.getElementById('statsBiosphere');

  function renderStatsModal() {
    if (!statsModal || !statsKpis) return;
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
