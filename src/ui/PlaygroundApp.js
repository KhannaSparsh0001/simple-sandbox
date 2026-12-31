import { ERASER_ID } from '../materials/registry.js';
import { createDefaultRegistry } from '../materials/definitions.js';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, World } from '../core/World.js';
import { Simulation } from '../core/Simulation.js';
import { TimelineBuffer } from '../core/TimelineBuffer.js';
import { StatsTracker } from '../core/StatsTracker.js';
import { PRESETS, loadPreset } from '../core/presets.js';
import { Renderer } from '../rendering/Renderer.js';
import { collectCursorTags } from '../rendering/tagLabels.js';
import { applyTornado, paintGalaxy, predictOrbit, triggerEarthquake } from '../behaviours/tools.js';
import { SoundEngine } from '../audio/soundEngine.js';
import { MusicEngine } from '../audio/musicEngine.js';
import { EngineHost } from '../engines/EngineHost.js';
import { SandboxEngine } from '../engines/sandbox/SandboxEngine.js';
import { CosmosEngine, buildBridgeTarget } from '../engines/cosmos/CosmosEngine.js';
import { QuantumEngine } from '../engines/quantum/QuantumEngine.js';
import { initPresetModal } from './modals/presetModal.js';
import { initStatsModal } from './modals/statsModal.js';
import { initHelpModal } from './modals/helpModal.js';
import { initCustomModal } from './modals/customModal.js';
import { decodeEnvelopeShareHash, decodeWorldShareHash, deserializeStamp, encodeEnvelopeShareHash, encodeWorldShareHash, loadWorldData, parseEnvelope, serializeEnvelope, serializeStamp, serializeWorld } from '../persistence/worldStorage.js';

export function mountPlayground(root = document) {
  const canvas = root.getElementById('world');
  const previewCanvas = root.getElementById('preview');
  const previewCtx = previewCanvas.getContext('2d');
  const tagsCanvas = root.getElementById('tags');
  const tagsCtx = tagsCanvas.getContext('2d');
  const registry = createDefaultRegistry();
  const world = new World(registry, DEFAULT_WIDTH, DEFAULT_HEIGHT);
  const sim = new Simulation(world);
  const renderer = new Renderer(canvas, world);
  const timeline = new TimelineBuffer(120);
  const statsTracker = new StatsTracker(60);
  const engineHost = new EngineHost();
  const sandboxEngine = new SandboxEngine({
    registry,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    canvas,
    world,
    sim,
    renderer,
  });
  sandboxEngine.timeline = timeline;
  sandboxEngine.stats = statsTracker;
  engineHost.registerEngine(sandboxEngine);
  const cosmosEngine = new CosmosEngine();
  engineHost.registerEngine(cosmosEngine);
  const quantumEngine = new QuantumEngine();
  engineHost.registerEngine(quantumEngine);
  let activeEngine = engineHost.active;
  let cosmosSelectedId = 'planet';
  let quantumSelectedId = 'electron';
  let bridgeReturnLabel = '';
  const engineLabels = { cosmos: [], quantum: [] };

  function getActiveLabels() {
    return activeEngine.id === 'sandbox' ? world.labels : (engineLabels[activeEngine.id] ||= []);
  }
  function addActiveLabel(x, y, text) {
    if (activeEngine.id === 'sandbox') return world.addLabel(x, y, text);
    const clean = String(text || '').trim().slice(0, 32);
    if (!clean || !world.inside(x, y)) return null;
    const list = getActiveLabels();
    const existing = list.find((l) => Math.abs(l.x - x) <= 6 && Math.abs(l.y - y) <= 6);
    if (existing) {
      existing.x = x;
      existing.y = y;
      existing.text = clean;
      return existing;
    }
    const entry = { x, y, text: clean };
    list.push(entry);
    return entry;
  }
  function removeActiveLabelNear(x, y, radius = 6) {
    if (activeEngine.id === 'sandbox') return world.removeLabelNear(x, y, radius);
    const list = getActiveLabels();
    const r2 = radius * radius;
    for (let i = list.length - 1; i >= 0; i--) {
      const dx = list[i].x - x;
      const dy = list[i].y - y;
      if (dx * dx + dy * dy <= r2) list.splice(i, 1);
    }
  }
  function clearActiveLabels() {
    if (activeEngine.id === 'sandbox') world.labels = [];
    else engineLabels[activeEngine.id] = [];
  }
  const canvasB = root.getElementById('worldB');
  const worldB = new World(registry, DEFAULT_WIDTH, DEFAULT_HEIGHT);
  const simB = new Simulation(worldB);
  const rendererB = canvasB ? new Renderer(canvasB, worldB) : null;
  let splitEnabled = false;
  const sound = new SoundEngine();
  const music = new MusicEngine();

  let paused = false;
  let hiddenPaused = false;
  let selected = registry.idOf('sand');
  const SPEED_STEPS = [0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 10, 20];
  let brush = 5;
  let speed = 2;
  let speedAccum = 0;
  let painting = false;
  let last = -1;
  let inspect = false;
  let shapeMode = 'circle'; // 'circle' | 'square' | 'line' | 'rect' | 'fill' | 'select' | 'paste'
  let strokeStart = null;
  let selection = null;
  let clipboard = null;
  let lastPresetId = '';
  let hoverCell = null;
  let tagsEnabled = false;
  let activeCategory = 'all';
  let rafId = 0;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let panning = false;
  let panStart = null;
  let spaceDown = false;
  let placeDir = 0; // 0: Right/Up, 1: Down/Right, 2: Left/Down, 3: Up/Left
  const dirLabels = ['Right', 'Down', 'Left', 'Up'];
  const pistonDirLabels = ['Up', 'Right', 'Down', 'Left'];
  const directionalKeys = new Set(['conveyor', 'fan', 'piston']);

  const statusEl = root.getElementById('status');
  const selectedLabelEl = root.getElementById('selectedLabel');
  const hudStatsEl = root.getElementById('hudStats');
  const modeEl = root.getElementById('mode');
  const inspectInfoEl = root.getElementById('inspectInfo');
  const materialHintEl = root.getElementById('materialHint');
  const labBannerEl = root.getElementById('labBanner');
  const labBannerTextEl = root.getElementById('labBannerText');
  const canvasWrap = root.querySelector('.canvas-wrap');
  const canvasStage = root.getElementById('canvasStage');
  let bannerDismissed = false;

  function syncLabBanner() {
    const text = (world.notes || '').trim();
    if (!text || bannerDismissed) {
      labBannerEl.hidden = true;
    } else {
      labBannerTextEl.textContent = text;
      labBannerEl.hidden = false;
    }
  }

  let fastForwardRemaining = 0;
  const FF_CHUNK = 16;

  function syncFastForwardBtn() {
    const btn = root.getElementById('fastForward');
    if (!btn) return;
    btn.classList.toggle('is-active', fastForwardRemaining > 0);
    btn.textContent = fastForwardRemaining > 0 ? `⏩ ${fastForwardRemaining}` : '⏩ +500';
  }

  function applyTransform() {
    canvasStage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  }

  function renderPreview() {
    previewCtx.clearRect(0, 0, world.width, world.height);
    renderTags();
    if (!hoverCell || panning || spaceDown) return;

    const { x, y } = hoverCell;
    previewCtx.fillStyle = 'rgba(143, 200, 255, 0.45)';

    if (painting && strokeStart && shapeMode === 'line') {
      const dx = x - strokeStart.x;
      const dy = y - strokeStart.y;
      const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (let k = 0; k <= steps; k++) {
        const px = Math.round(strokeStart.x + (dx * k) / steps);
        const py = Math.round(strokeStart.y + (dy * k) / steps);
        previewCtx.fillRect(px, py, 1, 1);
      }
      return;
    }

    if (painting && strokeStart && shapeMode === 'throw') {
      const r = activeEngine.id === 'sandbox' ? Math.max(1, brush) : 3;
      previewCtx.strokeStyle = 'rgba(255, 200, 90, 0.92)';
      previewCtx.lineWidth = 1;
      previewCtx.beginPath();
      previewCtx.arc(strokeStart.x + 0.5, strokeStart.y + 0.5, r, 0, Math.PI * 2);
      previewCtx.stroke();
      previewCtx.beginPath();
      previewCtx.moveTo(strokeStart.x + 0.5, strokeStart.y + 0.5);
      previewCtx.lineTo(x + 0.5, y + 0.5);
      previewCtx.stroke();
      previewCtx.fillStyle = 'rgba(255, 200, 90, 0.95)';
      previewCtx.fillRect(x, y, 1, 1);

      if (activeEngine.id === 'quantum') return;
      const vx = Math.max(-4, Math.min(4, (x - strokeStart.x) * 0.15));
      const vy = Math.max(-4, Math.min(4, (y - strokeStart.y) * 0.15));
      const pts = activeEngine.id === 'cosmos'
        ? cosmosEngine.predictOrbit(strokeStart.x, strokeStart.y, vx, vy, 54, world.width, world.height)
        : predictOrbit(world, sim.macro, strokeStart.x, strokeStart.y, vx, vy, 54);
      previewCtx.fillStyle = 'rgba(96, 220, 255, 0.92)';
      for (let k = 0; k < pts.length; k += 2) {
        previewCtx.fillRect(Math.round(pts[k].x), Math.round(pts[k].y), 1, 1);
      }
      return;
    }

    if (shapeMode === 'galaxy') {
      const gr = Math.max(8, brush * 2);
      previewCtx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
      previewCtx.lineWidth = 1;
      previewCtx.beginPath();
      previewCtx.arc(x + 0.5, y + 0.5, gr, 0, Math.PI * 2);
      previewCtx.stroke();
      previewCtx.fillStyle = 'rgba(167, 139, 250, 0.9)';
      previewCtx.fillRect(x, y, 1, 1);
      return;
    }

    if (shapeMode === 'earthquake') {
      const er = Math.max(14, brush * 3);
      previewCtx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
      previewCtx.lineWidth = 1;
      previewCtx.setLineDash([3, 3]);
      previewCtx.beginPath();
      previewCtx.arc(x + 0.5, y + 0.5, er, 0, Math.PI * 2);
      previewCtx.stroke();
      previewCtx.setLineDash([]);
      return;
    }

    if (shapeMode === 'tornado') {
      const tr = Math.max(8, brush * 2);
      const topY = y - tr * 2.2;
      const botY = y + tr * 1.1;
      previewCtx.strokeStyle = 'rgba(148, 210, 255, 0.85)';
      previewCtx.lineWidth = 1;
      previewCtx.beginPath();
      previewCtx.moveTo(x - tr * 1.4, topY);
      previewCtx.lineTo(x + tr * 1.4, topY);
      previewCtx.lineTo(x + tr * 0.45, botY);
      previewCtx.lineTo(x - tr * 0.45, botY);
      previewCtx.closePath();
      previewCtx.stroke();
      return;
    }

    if (painting && strokeStart && (shapeMode === 'rect' || shapeMode === 'select')) {
      const minX = Math.min(strokeStart.x, x);
      const maxX = Math.max(strokeStart.x, x);
      const minY = Math.min(strokeStart.y, y);
      const maxY = Math.max(strokeStart.y, y);
      previewCtx.fillStyle = shapeMode === 'select' ? 'rgba(100, 230, 170, 0.18)' : 'rgba(143, 200, 255, 0.2)';
      previewCtx.fillRect(minX, minY, maxX - minX + 1, maxY - minY + 1);
      previewCtx.strokeStyle = shapeMode === 'select' ? 'rgba(100, 230, 170, 0.95)' : 'rgba(143, 200, 255, 0.9)';
      previewCtx.lineWidth = 1;
      previewCtx.strokeRect(minX + 0.5, minY + 0.5, maxX - minX, maxY - minY);
      return;
    }

    if (!painting && shapeMode === 'select' && selection) {
      previewCtx.strokeStyle = 'rgba(100, 230, 170, 0.85)';
      previewCtx.lineWidth = 1;
      previewCtx.strokeRect(
        selection.x0 + 0.5,
        selection.y0 + 0.5,
        selection.x1 - selection.x0,
        selection.y1 - selection.y0
      );
      return;
    }

    if (shapeMode === 'paste' && clipboard) {
      previewCtx.fillStyle = 'rgba(143, 200, 255, 0.18)';
      previewCtx.fillRect(x, y, clipboard.width, clipboard.height);
      previewCtx.strokeStyle = 'rgba(143, 200, 255, 0.9)';
      previewCtx.lineWidth = 1;
      previewCtx.strokeRect(x + 0.5, y + 0.5, Math.max(1, clipboard.width - 1), Math.max(1, clipboard.height - 1));
      return;
    }

    if (shapeMode === 'fill' || inspect) {
      previewCtx.fillRect(x, y, 1, 1);
      return;
    }

    const strokeColor = selected === ERASER_ID ? 'rgba(255, 110, 110, 0.92)' : 'rgba(143, 200, 255, 0.85)';

    if (selected === registry.idOf('blackhole')) {
      previewCtx.save();
      previewCtx.strokeStyle = 'rgba(216, 150, 255, 0.45)';
      previewCtx.lineWidth = 1;
      previewCtx.setLineDash([2, 2]);
      previewCtx.beginPath();
      previewCtx.arc(x + 0.5, y + 0.5, 6, 0, Math.PI * 2);
      previewCtx.stroke();
      previewCtx.restore();
    }

    if (shapeMode === 'square') {
      const r = Math.max(1, brush);
      previewCtx.strokeStyle = strokeColor;
      previewCtx.lineWidth = 1;
      previewCtx.strokeRect(x - r + 0.5, y - r + 0.5, r * 2, r * 2);
      return;
    }

    // Default circle / line-start brush outline
    const r = Math.max(1, brush);
    previewCtx.strokeStyle = strokeColor;
    previewCtx.lineWidth = 1;
    previewCtx.beginPath();
    previewCtx.arc(x + 0.5, y + 0.5, r, 0, Math.PI * 2);
    previewCtx.stroke();
  }

  function describeMaterial(def) {
    if (!def) return 'Empty space';
    const tags = [def.class, `density ${def.density}`];
    if (def.flammability > 0) tags.push('flammable');
    if (def.conductivity > 0) tags.push('conductive');
    return tags.join(' · ');
  }

  let fps = 60;
  let fpsFrames = 0;
  let fpsLastTime = performance.now();
  let hudCounter = 0;
  const matCounts = new Int32Array(256);

  function updateStatus() {
    if (activeEngine.id === 'cosmos') {
      const st = cosmosEngine.getStats();
      statusEl.textContent = `${paused ? 'Paused' : 'Running'} · ${fps} FPS · ${st.bodyCount} bodies`;
      if (hudStatsEl && (hudCounter++ % 15 === 0 || paused)) {
        hudStatsEl.textContent = `Bodies:${st.bodyCount} · E:${st.totalEnergy.toFixed(1)} · L:${st.angularMomentum.toFixed(1)} · Ripples:${st.ripples}`;
      }
      const inspEl = root.getElementById('cosmosInspector');
      const inspTextEl = root.getElementById('cosmosInspectorText');
      const bridgeBtnEl = root.getElementById('bridgeBtn');
      const bridgeBackEl = root.getElementById('bridgeBackBtn');
      if (bridgeBackEl) bridgeBackEl.hidden = true;
      if (inspEl && inspTextEl) {
        const info = cosmosEngine.getSelectedBodyInfo();
        if (info) {
          inspEl.hidden = false;
          inspTextEl.textContent = `${info.kindName} #${info.idx} · m=${info.mass.toFixed(1)} · v=${info.speed.toFixed(2)} · T=${Math.round(info.temp)}K · r=${info.radius.toFixed(1)}${info.fuel > 0 ? ` · fuel=${info.fuel.toFixed(0)}` : ''}`;
          if (bridgeBtnEl) {
            const target = buildBridgeTarget(info);
            bridgeBtnEl.hidden = !target;
            if (target) bridgeBtnEl.textContent = target.label;
          }
        } else {
          inspEl.hidden = true;
          if (bridgeBtnEl) bridgeBtnEl.hidden = true;
        }
      }
      return;
    }
    const inspEl = root.getElementById('cosmosInspector');
    const inspTextEl = root.getElementById('cosmosInspectorText');
    const bridgeBtnEl = root.getElementById('bridgeBtn');
    const bridgeBackEl = root.getElementById('bridgeBackBtn');
    if (inspEl) {
      if (bridgeReturnLabel) {
        inspEl.hidden = false;
        if (inspTextEl) inspTextEl.textContent = bridgeReturnLabel;
        if (bridgeBtnEl) bridgeBtnEl.hidden = true;
        if (bridgeBackEl) bridgeBackEl.hidden = false;
      } else {
        inspEl.hidden = true;
        if (bridgeBackEl) bridgeBackEl.hidden = true;
      }
    }
    if (activeEngine.id === 'quantum') {
      const st = quantumEngine.getStats();
      statusEl.textContent = `${paused ? 'Paused' : 'Running'} · ${fps} FPS · ${st.particleCount} particles`;
      if (hudStatsEl && (hudCounter++ % 15 === 0 || paused)) {
        hudStatsEl.textContent = `Particles:${st.particleCount} · Flashes:${st.flashes} · Elements:${st.elements}`;
      }
      return;
    }
    const count = world.countActiveCells();
    statusEl.textContent = `${paused ? 'Paused' : 'Running'} · ${fps} FPS · ${count.toLocaleString()} cells · ${world.width}×${world.height}`;
    if (hudStatsEl && (hudCounter++ % 15 === 0 || paused)) {
      matCounts.fill(0);
      for (let i = 0; i < world.size; i++) {
        const m = world.grid[i];
        if (m) matCounts[m]++;
      }
      const top = [];
      for (let id = 1; id < 256; id++) {
        if (matCounts[id] > 0) top.push([id, matCounts[id]]);
      }
      top.sort((a, b) => b[1] - a[1]);
      const baseStats = top
        .slice(0, 4)
        .map(([id, n]) => `${registry.get(id)?.name || id}: ${n.toLocaleString()}`)
        .join(' · ');
      const o2Count = matCounts[registry.idOf('oxygen')] || 0;
      const co2Count = matCounts[registry.idOf('co2')] || 0;
      let floraCount = 0;
      for (const [id, n] of top) {
        if (registry.get(id)?.class === 'plant') floraCount += n;
      }
      const agentCount = world.critters?.agents.filter((a) => a.alive).length || 0;
      const bioParts = [];
      if (o2Count || co2Count) bioParts.push(`O₂:${o2Count} CO₂:${co2Count}`);
      if (floraCount) bioParts.push(`Flora:${floraCount}`);
      if (agentCount) bioParts.push(`Agents:${agentCount}`);
      hudStatsEl.textContent = bioParts.length ? `${baseStats} | ${bioParts.join(' ')}` : baseStats;
    }
  }

  function renderTags() {
    const cw = canvasStage.clientWidth;
    const ch = canvasStage.clientHeight;
    if (!cw || !ch) return;
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(cw * dpr);
    const ph = Math.round(ch * dpr);
    if (tagsCanvas.width !== pw || tagsCanvas.height !== ph) {
      tagsCanvas.width = pw;
      tagsCanvas.height = ph;
    }
    tagsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tagsCtx.clearRect(0, 0, cw, ch);

    const sx = cw / world.width;
    const sy = ch / world.height;

    // Render persistent lab callout labels for the active engine only.
    const activeLabels = getActiveLabels();
    if (activeLabels.length > 0) {
      tagsCtx.font = '600 11px system-ui, Segoe UI, sans-serif';
      tagsCtx.textBaseline = 'middle';
      for (const lbl of activeLabels) {
        const lx = (lbl.x + 0.5) * sx;
        const ly = (lbl.y + 0.5) * sy;
        const tw = tagsCtx.measureText(lbl.text).width;
        const bw = tw + 14;
        const bh = 18;
        const bx = Math.max(4, Math.min(cw - bw - 4, lx - bw / 2));
        const by = Math.max(4, Math.min(ch - bh - 4, ly - bh / 2));

        tagsCtx.fillStyle = 'rgba(18, 22, 30, 0.86)';
        tagsCtx.strokeStyle = 'rgba(255, 200, 90, 0.72)';
        tagsCtx.lineWidth = 1;
        tagsCtx.beginPath();
        tagsCtx.roundRect(bx, by, bw, bh, 5);
        tagsCtx.fill();
        tagsCtx.stroke();

        tagsCtx.fillStyle = '#ffe29a';
        tagsCtx.fillText(lbl.text, bx + 7, by + bh / 2);
      }
    }

    if (!tagsEnabled || !hoverCell || panning || spaceDown) return;

    const radius = 25;
    const cx = (hoverCell.x + 0.5) * sx;
    const cy = (hoverCell.y + 0.5) * sy;

    tagsCtx.save();
    tagsCtx.strokeStyle = 'rgba(143, 200, 255, 0.38)';
    tagsCtx.lineWidth = 1;
    tagsCtx.setLineDash([4, 4]);
    tagsCtx.beginPath();
    tagsCtx.ellipse(cx, cy, radius * sx, radius * sy, 0, 0, Math.PI * 2);
    tagsCtx.stroke();
    tagsCtx.restore();

    let tags = [];
    if (activeEngine.id === 'sandbox') {
      tags = collectCursorTags(world, hoverCell.x, hoverCell.y, radius, 8);
    } else if (activeEngine.id === 'cosmos') {
      const kindNames = ['Dust', 'Asteroid', 'Planet', 'Gas Giant', 'Star', 'White Dwarf', 'Neutron Star', 'Black Hole', 'Dark Matter'];
      const kindColors = ['#cbd5e1', '#94a3b8', '#60a5fa', '#f59e0b', '#fde047', '#e0f2fe', '#7dd3fc', '#7c3aed', '#a855f7'];
      const store = cosmosEngine.store;
      const showDM = renderer.overlayMode === 'fields';
      const candidates = [];
      for (let i = 0; i < store.count; i++) {
        if (!store.alive[i]) continue;
        const k = store.kind[i];
        if (k === 8 && !showDM) continue;
        const scr = cosmosEngine.renderer.worldToScreen(store.x[i], store.y[i], world.width, world.height);
        const d2 = (scr.sx - hoverCell.x) ** 2 + (scr.sy - hoverCell.y) ** 2;
        if (d2 <= radius * radius) {
          candidates.push({ x: scr.sx, y: scr.sy, name: kindNames[k] || 'Body', color: kindColors[k] || '#94a3b8', d2 });
        }
      }
      candidates.sort((a, b) => a.d2 - b.d2);
      tags = candidates.slice(0, 8);
    } else if (activeEngine.id === 'quantum') {
      const qNames = ['Electron (e⁻)', 'Positron (e⁺)', 'Proton (p⁺)', 'Neutron (n⁰)', 'Photon (γ)', 'Neutrino (ν)', 'Quark', 'Muon'];
      const qColors = ['#38bdf8', '#fb7185', '#ef4444', '#cbd5e1', '#facc15', '#34d399', '#c084fc', '#f97316'];
      const store = quantumEngine.store;
      const candidates = [];
      for (let i = 0; i < store.count; i++) {
        if (!store.alive[i]) continue;
        const d2 = (store.x[i] - hoverCell.x) ** 2 + (store.y[i] - hoverCell.y) ** 2;
        if (d2 <= radius * radius) {
          const k = store.kind[i];
          candidates.push({ x: store.x[i], y: store.y[i], name: qNames[k] || 'Particle', color: qColors[k] || '#94a3b8', d2 });
        }
      }
      const elNames = { dipoleMagnet: 'Dipole Magnet', target: 'Heavy Target', barrierWall: 'WKB Barrier', detectorRing: 'Detector Ring', rfCavity: 'RF Cavity', solenoidRing: 'Solenoid', parallelPlate: 'Parallel Plate' };
      for (const el of quantumEngine.field.elements) {
        const d2 = (el.x - hoverCell.x) ** 2 + (el.y - hoverCell.y) ** 2;
        if (d2 <= radius * radius) {
          candidates.push({ x: el.x, y: el.y, name: elNames[el.type] || el.type, color: '#94a3b8', d2 });
        }
      }
      candidates.sort((a, b) => a.d2 - b.d2);
      tags = candidates.slice(0, 8);
    }
    if (tags.length === 0) return;

    tagsCtx.font = '600 11px system-ui, Segoe UI, sans-serif';
    tagsCtx.textBaseline = 'middle';
    const placedBoxes = [];

    for (const tag of tags) {
      const ax = (tag.x + 0.5) * sx;
      const ay = (tag.y + 0.5) * sy;
      const tw = tagsCtx.measureText(tag.name).width;
      const bw = tw + 22;
      const bh = 18;
      let bx = ax + 12;
      if (bx + bw > cw - 4) bx = ax - bw - 12;
      bx = Math.max(4, Math.min(cw - bw - 4, bx));
      let by = Math.max(4, Math.min(ch - bh - 4, ay - bh / 2));

      for (let tries = 0; tries < 6; tries++) {
        const hit = placedBoxes.some(
          (b) => bx < b.x + b.w + 4 && bx + bw + 4 > b.x && by < b.y + b.h + 3 && by + bh + 3 > b.y
        );
        if (!hit) break;
        by = Math.min(ch - bh - 4, by + bh + 4);
      }
      placedBoxes.push({ x: bx, y: by, w: bw, h: bh });

      tagsCtx.strokeStyle = 'rgba(143, 200, 255, 0.55)';
      tagsCtx.lineWidth = 1;
      tagsCtx.beginPath();
      tagsCtx.moveTo(ax, ay);
      tagsCtx.lineTo(bx + (bx > ax ? 0 : bw), by + bh / 2);
      tagsCtx.stroke();

      tagsCtx.fillStyle = 'rgba(14, 18, 24, 0.88)';
      tagsCtx.strokeStyle = 'rgba(143, 200, 255, 0.45)';
      tagsCtx.beginPath();
      tagsCtx.roundRect(bx, by, bw, bh, 5);
      tagsCtx.fill();
      tagsCtx.stroke();

      tagsCtx.fillStyle = tag.color;
      tagsCtx.beginPath();
      tagsCtx.arc(bx + 9, by + bh / 2, 3.5, 0, Math.PI * 2);
      tagsCtx.fill();

      tagsCtx.fillStyle = '#e8edf3';
      tagsCtx.fillText(tag.name, bx + 16, by + bh / 2);
    }
  }

  function renderFrame() {
    activeEngine.render(canvas.getContext('2d'), world.width, world.height, {
      overlayMode: renderer.overlayMode,
      nightMode: renderer.nightMode,
      showDarkMatter: renderer.overlayMode === 'fields',
    });
    updateStatus();
    renderTags();
  }

  function renderEnginePalette() {
    const wrap = root.getElementById('enginePaletteWrap');
    const container = root.getElementById('enginePalette');
    const titleEl = root.getElementById('enginePaletteTitle');
    const headerEl = root.getElementById('sandboxPaletteHeader');
    const searchEl = root.getElementById('search');
    const tabsEl = root.getElementById('catTabs');
    const scrollEl = root.querySelector('.palette-scroll');
    const isSandbox = activeEngine.id === 'sandbox';

    if (headerEl) headerEl.hidden = !isSandbox;
    if (searchEl) searchEl.hidden = !isSandbox;
    if (tabsEl) tabsEl.hidden = !isSandbox;
    if (scrollEl) scrollEl.hidden = !isSandbox;
    if (!wrap || !container) return;
    wrap.hidden = isSandbox;
    if (isSandbox) return;

    if (titleEl) titleEl.textContent = activeEngine.id === 'cosmos' ? 'Cosmos Bodies' : 'Quantum Particles';
    const items = activeEngine.getPalette();
    const curId = activeEngine.id === 'cosmos' ? cosmosSelectedId : quantumSelectedId;
    container.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tool${item.id === curId ? ' active' : ''}`;
      btn.innerHTML = `<span class="swatch" style="background:${item.color}"></span><span>${item.name}</span>`;
      btn.onclick = () => {
        if (activeEngine.id === 'cosmos') cosmosSelectedId = item.id;
        else quantumSelectedId = item.id;
        selectedLabelEl.textContent = item.name;
        materialHintEl.textContent = activeEngine.id === 'cosmos' ? `mass ${item.mass ?? '-'} · r ${item.radius ?? '-'}` : 'charged/quantum particle';
        container.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b === btn));
      };
      container.appendChild(btn);
    }
    const activeItem = items.find((i) => i.id === curId) || items[0];
    if (activeItem) {
      selectedLabelEl.textContent = activeItem.name;
      materialHintEl.textContent = activeEngine.id === 'cosmos' ? `mass ${activeItem.mass ?? '-'} · r ${activeItem.radius ?? '-'}` : 'charged/quantum particle';
    }
  }

  function switchEngine(engineId) {
    const next = engineHost.getEngine(engineId);
    const engineSelectEl = root.getElementById('engineSelect');
    if (!next) {
      if (inspectInfoEl) {
        inspectInfoEl.textContent = `Engine "${engineId}" is not available yet.`;
      }
      if (engineSelectEl) engineSelectEl.value = activeEngine.id;
      return false;
    }
    paused = true;
    worldEpoch++;
    workerPending = false;
    const pauseBtn = root.getElementById('pause');
    if (pauseBtn) {
      pauseBtn.textContent = '▶';
      pauseBtn.classList.add('is-active');
    }
    activeEngine = engineHost.setActive(engineId);
    const isSandbox = activeEngine.id === 'sandbox';
    const modeSelectEl = root.getElementById('modeSelect');
    const gravEl = root.getElementById('gravity');
    const tempWrapEl = root.querySelector('.tb-temp-wrap');
    const ambManualEl = root.getElementById('ambientManualWrap');
    const physBtnEl = root.getElementById('physicsBtn');
    if (modeSelectEl?.parentElement) modeSelectEl.parentElement.hidden = !isSandbox;
    if (gravEl?.parentElement) gravEl.parentElement.hidden = !isSandbox;
    if (tempWrapEl) tempWrapEl.hidden = !isSandbox;
    if (!isSandbox && ambManualEl) ambManualEl.hidden = true;
    if (physBtnEl) physBtnEl.hidden = !isSandbox;
    const rainEl = root.getElementById('rain');
    const customEl = root.getElementById('custom');
    const splitEl = root.getElementById('splitBtn');
    const workerEl = root.getElementById('workerBtn');
    const undoEl = root.getElementById('undo');
    const redoEl = root.getElementById('redo');
    const timelineBarEl = root.querySelector('.timeline-bar');
    const stampEl = root.getElementById('stampSelect');
    const shapeEl = root.getElementById('shape');
    if (rainEl) rainEl.hidden = !isSandbox;
    if (customEl) customEl.hidden = !isSandbox;
    if (splitEl) splitEl.hidden = !isSandbox;
    if (workerEl) workerEl.hidden = !isSandbox;
    if (undoEl) undoEl.hidden = !isSandbox;
    if (redoEl) redoEl.hidden = !isSandbox;
    if (timelineBarEl) timelineBarEl.hidden = !isSandbox;
    if (stampEl) stampEl.hidden = !isSandbox;
    if (shapeEl) {
      const allowed = isSandbox
        ? null
        : activeEngine.id === 'cosmos'
          ? new Set(['circle', 'throw', 'galaxy', 'label'])
          : new Set(['circle', 'throw', 'label']);
      for (const opt of shapeEl.options) {
        opt.hidden = allowed ? !allowed.has(opt.value) : false;
      }
      if (allowed && !allowed.has(shapeMode)) {
        shapeMode = 'circle';
        shapeEl.value = 'circle';
      }
    }
    if (engineSelectEl) engineSelectEl.value = activeEngine.id;
    music.setScene(activeEngine.id, world.physics?.mode || 'earth', paused);
    renderEnginePalette();
    renderFrame();
    return true;
  }

  const engineSelectEl = root.getElementById('engineSelect');
  if (engineSelectEl) {
    engineSelectEl.addEventListener('change', (e) => {
      bridgeReturnLabel = '';
      switchEngine(e.target.value);
    });
  }

  const bridgeBtnEl = root.getElementById('bridgeBtn');
  if (bridgeBtnEl) {
    bridgeBtnEl.addEventListener('click', () => {
      const info = cosmosEngine.getSelectedBodyInfo();
      const target = buildBridgeTarget(info);
      if (!target) return;
      bridgeReturnLabel = `Inspecting ${info.kindName} #${info.idx} (${target.engine === 'sandbox' ? 'Surface' : 'Core'})`;
      switchEngine(target.engine);
      if (target.engine === 'sandbox') {
        world.resetPhysics();
        world.clear(false);
        world.gravity = target.gravity;
        world.ambientTemp = target.ambientTemp;
        world.heat.fill(target.ambientTemp);
        const crustId = registry.idOf(target.presetHint === 'ice' ? 'snow' : target.presetHint === 'volcanic' ? 'stone' : 'dirt');
        const fluidId = registry.idOf(target.presetHint === 'ice' ? 'snow' : target.presetHint === 'volcanic' ? 'lava' : 'water');
        for (let y = 155; y < world.height; y++) {
          for (let x = 0; x < world.width; x++) {
            world.setCell(x, y, y < 170 && x > 110 && x < 220 ? fluidId : crustId);
          }
        }
        syncPhysicsUI();
      } else if (target.engine === 'quantum') {
        quantumEngine.clear();
        quantumEngine.field.uniformBz = target.uniformBz;
        quantumEngine.field.addElement({ type: 'detectorRing', x: 165, y: 100, r: 72 });
        for (let k = 0; k < target.particleCount; k++) {
          const a = (k / target.particleCount) * Math.PI * 2;
          const kind = k % 3 === 0 ? 4 : k % 2 === 0 ? 2 : 0; // photon, proton, electron
          quantumEngine.store.addParticle({
            x: 165 + Math.cos(a) * 14,
            y: 100 + Math.sin(a) * 14,
            vx: Math.cos(a) * 3.5,
            vy: Math.sin(a) * 3.5,
            kind,
            energyMeV: target.energyMeV,
          });
        }
      }
      renderFrame();
    });
  }

  const bridgeBackEl = root.getElementById('bridgeBackBtn');
  if (bridgeBackEl) {
    bridgeBackEl.addEventListener('click', () => {
      bridgeReturnLabel = '';
      switchEngine('cosmos');
    });
  }

  const cosmosInspCloseEl = root.getElementById('cosmosInspectorClose');
  if (cosmosInspCloseEl) {
    cosmosInspCloseEl.addEventListener('click', () => {
      if (activeEngine.id === 'cosmos') {
        cosmosEngine.renderer.selectedBody = -1;
      } else {
        bridgeReturnLabel = '';
      }
      renderFrame();
    });
  }

  let simWorker = null;
  let workerEnabled = false;
  let workerPending = false;
  let worldEpoch = 0;
  let mediaRecorder = null;
  let recordedChunks = [];

  function syncPhysicsUI() {
    root.getElementById('modeSelect').value = world.physics.mode || 'earth';
    root.getElementById('gravity').value = String(world.gravity);
    root.getElementById('ambientTemp').value = String(world.ambientTemp);
    root.getElementById('ambientVal').textContent = `${world.ambientTemp}°`;
    filterPalette();
  }

  function dispatchSoundFlags(flags) {
    if (sound.enabled && flags) {
      if (flags & 1) sound.playSpark();
      if (flags & 2) sound.playSizzle();
      if (flags & 4) sound.playPop();
    }
  }

  function loop(now = performance.now()) {
    fpsFrames++;
    if (now - fpsLastTime >= 500) {
      fps = Math.round((fpsFrames * 1000) / (now - fpsLastTime));
      fpsFrames = 0;
      fpsLastTime = now;
    }
    if (fastForwardRemaining > 0 && !hiddenPaused) {
      const batch = Math.min(FF_CHUNK, fastForwardRemaining);
      for (let n = 0; n < batch; n++) {
        activeEngine.step(1);
        if (activeEngine.id === 'sandbox') {
          if (sim.tick % 20 === 0) timeline.record(world, sim.tick);
          if (sim.tick % 30 === 0) statsTracker.sample(world, sim.tick);
          if (splitEnabled) simB.step();
        }
      }
      fastForwardRemaining -= batch;
      syncFastForwardBtn();
      if (fastForwardRemaining > 0) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      const scrub = root.getElementById('timelineScrub');
      const tVal = root.getElementById('timelineVal');
      if (scrub && tVal && timeline.length > 0) {
        scrub.max = String(timeline.length - 1);
        scrub.value = String(timeline.length - 1);
        tVal.textContent = `${timeline.length}/${timeline.length}`;
      }
      dispatchSoundFlags(world.soundFlags);
      world.soundFlags = 0;
    } else if (!paused && !hiddenPaused) {
      speedAccum += speed;
      const stepsToRun = Math.floor(speedAccum);
      speedAccum -= stepsToRun;
      if (stepsToRun > 0) {
        if (workerEnabled && simWorker && activeEngine.id === 'sandbox') {
          if (!workerPending && !painting) {
            workerPending = true;
            simWorker.postMessage({
              type: 'step',
              epoch: worldEpoch,
              steps: stepsToRun,
              grid: world.grid,
              life: world.life,
              state: world.state,
              heat: world.heat,
              vx: world.vx,
              vy: world.vy,
              rx: world.rx,
              ry: world.ry,
              gravity: world.gravity,
              ambientTemp: world.ambientTemp,
              nightMode: Boolean(world.nightMode),
              physics: { ...world.physics },
              machines: world.machines.serialize(),
              critters: world.critters.serialize(),
              particles: world.particles ? world.particles.items : [],
            });
          }
        } else {
          const timelineStep = Math.max(2, Math.round(speed * 2));
          for (let n = 0; n < stepsToRun; n++) {
            activeEngine.step(1);
            if (activeEngine.id === 'sandbox') {
              if (sim.tick % timelineStep === 0) timeline.record(world, sim.tick);
              if (sim.tick % 30 === 0) statsTracker.sample(world, sim.tick);
              if (splitEnabled) simB.step();
            }
          }
          const scrub = root.getElementById('timelineScrub');
          const tVal = root.getElementById('timelineVal');
          if (scrub && tVal && timeline.length > 0) {
            scrub.max = String(timeline.length - 1);
            scrub.value = String(timeline.length - 1);
            tVal.textContent = `${timeline.length}/${timeline.length}`;
          }
          dispatchSoundFlags(world.soundFlags);
          world.soundFlags = 0;
        }
      }
    }
    renderFrame();
    if (statsModalCtrl.isOpen() && hudCounter % 15 === 0) statsModalCtrl.renderStatsModal();
    if (splitEnabled && rendererB) rendererB.render(simB.tick, simB.macro);
    rafId = requestAnimationFrame(loop);
  }

  function point(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(world.width - 1, Math.floor(((e.clientX - r.left) / r.width) * world.width))),
      y: Math.max(0, Math.min(world.height - 1, Math.floor(((e.clientY - r.top) / r.height) * world.height))),
    };
  }

  function paint(e) {
    const p = point(e);
    const key = world.idx(p.x, p.y);
    if (shapeMode === 'spray') {
      world.paintSpray(p.x, p.y, selected, brush, 0.15);
      last = key;
      return;
    }
    if (key !== last) {
      let dir = placeDir;
      if (last >= 0 && directionalKeys.has(registry.get(selected)?.key)) {
        const lx = last % world.width;
        const ly = (last / world.width) | 0;
        const dx = p.x - lx;
        const dy = p.y - ly;
        if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
          dir = registry.get(selected)?.key === 'piston' ? (dx > 0 ? 1 : 3) : (dx > 0 ? 0 : 2);
        } else if (dy !== 0) {
          dir = registry.get(selected)?.key === 'piston' ? (dy > 0 ? 2 : 0) : (dy > 0 ? 1 : 3);
        }
      }
      world.paintBrush(p.x, p.y, selected, brush, shapeMode, Math.random, dir);
      last = key;
    }
  }

  function renderButtonLabel(b, def) {
    const safeName = def.name.replace(/[<>&"]/g, '');
    const editBadge = def.isCustom ? '<span class="edit-custom" title="Edit custom material">✎</span>' : '';
    b.innerHTML = `<i class="swatch" style="background:${def.color}"></i>${safeName}${editBadge}`;
    if (def.isCustom) {
      b.querySelector('.edit-custom').addEventListener('click', (ev) => {
        ev.stopPropagation();
        openCustomModal(def);
      });
    }
  }

  const hybridEntityKeys = new Set(['ant', 'fish', 'firefly', 'worm', 'frog', 'bee', 'spider', 'tardigrade', 'piston', 'door', 'conveyor']);
  let entitySpawnMode = 'cell'; // 'cell' | 'entity'
  const entityModeBtn = root.getElementById('entityModeBtn');
  if (entityModeBtn) {
    entityModeBtn.addEventListener('click', () => {
      entitySpawnMode = entitySpawnMode === 'cell' ? 'entity' : 'cell';
      entityModeBtn.textContent = `Spawn: ${entitySpawnMode === 'entity' ? 'Entity' : 'Cell'}`;
    });
  }

  function syncEntityModeVisibility(def) {
    if (!entityModeBtn) return;
    entityModeBtn.hidden = !def || !hybridEntityKeys.has(def.key);
    const rotBtn = root.getElementById('rotateBtn');
    if (rotBtn) rotBtn.hidden = !def || !directionalKeys.has(def.key);
  }

  function addToolButton(def, host, selectIt = false) {
    if (def.class === 'critter') hybridEntityKeys.add(def.key);
    const b = document.createElement('button');
    b.dataset.m = def.key;
    b.dataset.name = def.name.toLowerCase();
    b.dataset.matId = String(def.id);
    renderButtonLabel(b, def);
    if (def.key === 'sand') b.classList.add('active');
    b.addEventListener('mouseenter', () => {
      materialHintEl.textContent = describeMaterial(def);
    });
    b.addEventListener('click', () => {
      root.querySelectorAll('.tools button').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      selected = def.id;
      const dirHint = directionalKeys.has(def.key)
        ? ` · dir: ${(def.key === 'piston' ? pistonDirLabels : dirLabels)[placeDir]} (R to rotate)`
        : '';
      selectedLabelEl.textContent = `Selected: ${def.name}${dirHint} · click or drag to place`;
      materialHintEl.textContent = describeMaterial(def);
      syncEntityModeVisibility(def);
    });
    host.appendChild(b);
    if (selectIt) b.click();
  }

  for (const def of registry.ordered) {
    const host = root.getElementById(def.category);
    if (host) addToolButton(def, host, false);
  }

  const eraser = document.createElement('button');
  eraser.innerHTML = '<i class="swatch" style="background:#e1e7ee"></i>Eraser';
  eraser.addEventListener('click', () => {
    root.querySelectorAll('.tools button').forEach((x) => x.classList.remove('active'));
    eraser.classList.add('active');
    selected = ERASER_ID;
    syncEntityModeVisibility(null);
    selectedLabelEl.textContent = 'Selected: Eraser · click or drag to clear';
  });
  root.getElementById('special').appendChild(eraser);

  const starterOverlayEl = root.getElementById('starterOverlay');
  function dismissStarterOverlay() {
    if (starterOverlayEl && !starterOverlayEl.hidden) {
      starterOverlayEl.hidden = true;
      try { localStorage.setItem('simple-sandbox-onboarded', '1'); } catch {}
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    dismissStarterOverlay();
    hoverCell = point(e);
    if (e.button === 1 || (e.button === 0 && spaceDown)) {
      e.preventDefault();
      panning = true;
      panStart = { x: e.clientX - panX, y: e.clientY - panY };
      canvas.setPointerCapture(e.pointerId);
      renderPreview();
      return;
    }
    if (shapeMode === 'label') {
      openLabelModal(hoverCell.x, hoverCell.y);
      return;
    }
    if (activeEngine.id === 'cosmos' || activeEngine.id === 'quantum') {
      painting = true;
      canvas.setPointerCapture(e.pointerId);
      strokeStart = hoverCell;
      if (shapeMode !== 'throw') {
        activeEngine.handlePointer('down', hoverCell, {
          cosmosItem: cosmosSelectedId,
          quantumItem: quantumSelectedId,
          shapeMode,
          brush,
          inspect,
          width: world.width,
          height: world.height,
        });
        renderFrame();
      }
      renderPreview();
      return;
    }
    const switchId = registry.idOf('switch');
    if (selected !== ERASER_ID && selected !== switchId) {
      let swX = -1;
      let swY = -1;
      let bestD2 = 9;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const xx = hoverCell.x + dx;
          const yy = hoverCell.y + dy;
          if (!world.inside(xx, yy)) continue;
          if (world.grid[world.idx(xx, yy)] === switchId) {
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) {
              bestD2 = d2;
              swX = xx;
              swY = yy;
            }
          }
        }
      }
      if (swX !== -1) {
        world.pushUndo();
        // Toggle the Switch cell and any adjacent Switch block cells together
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = swX + dx;
            const yy = swY + dy;
            if (world.inside(xx, yy) && world.grid[world.idx(xx, yy)] === switchId) {
              world.state[world.idx(xx, yy)] ^= 128;
              world.wake(xx, yy);
            }
          }
        }
        sound.playSwitch();
        renderFrame();
        return;
      }
    }
    const cpuId = registry.idOf('cpu');
    if (selected === cpuId) {
      const existing = world.machines.findAt(hoverCell.x, hoverCell.y);
      if (existing && existing.type === 'cpu') {
        openCpuModal(existing);
      } else {
        world.pushUndo();
        world.machines.addMachine(world, 'cpu', hoverCell.x, hoverCell.y, { dir: placeDir });
        renderFrame();
      }
      return;
    }
    if (entitySpawnMode === 'entity') {
      const selDef = registry.get(selected);
      if (selDef && hybridEntityKeys.has(selDef.key)) {
        world.pushUndo();
        if (selDef.class === 'critter') {
          world.critters.spawn(selDef.key, hoverCell.x, hoverCell.y, {
            energy: 120,
            ...(selDef.genome != null ? { genome: selDef.genome } : {}),
          });
        } else {
          world.machines.addMachine(world, selDef.key, hoverCell.x, hoverCell.y, { dir: placeDir });
        }
        renderFrame();
        return;
      }
    }
    painting = true;
    canvas.setPointerCapture(e.pointerId);
    last = -1;
    strokeStart = hoverCell;
    if (shapeMode === 'select') {
      renderPreview();
      return;
    }
    world.pushUndo();
    if (shapeMode === 'paste') {
      if (clipboard) {
        world.pasteRegion(strokeStart.x, strokeStart.y, clipboard);
        renderFrame();
      }
      painting = false;
      strokeStart = null;
      renderPreview();
      return;
    }
    if (shapeMode === 'fill') {
      world.floodFill(strokeStart.x, strokeStart.y, selected);
      renderFrame();
      painting = false;
      strokeStart = null;
      renderPreview();
      return;
    }
    if (shapeMode === 'galaxy') {
      paintGalaxy(world, strokeStart.x, strokeStart.y, selected, Math.max(8, brush * 2));
      renderFrame();
      painting = false;
      strokeStart = null;
      renderPreview();
      return;
    }
    if (shapeMode === 'earthquake') {
      const n = triggerEarthquake(world, strokeStart.x, strokeStart.y, Math.max(14, brush * 3));
      sound.playPop();
      inspectInfoEl.textContent = `Earthquake! Shook ${n.toLocaleString()} cells.`;
      renderFrame();
      painting = false;
      strokeStart = null;
      renderPreview();
      return;
    }
    if (shapeMode === 'tornado') {
      applyTornado(world, sim.macro, strokeStart.x, strokeStart.y, Math.max(8, brush * 2));
      sound.playSizzle();
      renderFrame();
      renderPreview();
      return;
    }
    if (shapeMode !== 'line' && shapeMode !== 'rect' && shapeMode !== 'throw') paint(e);
    renderPreview();
  });

  canvas.addEventListener('pointermove', (e) => {
    hoverCell = point(e);
    if (panning && panStart) {
      if (activeEngine.id === 'cosmos') {
        const rect = canvas.getBoundingClientRect();
        const scaleX = world.width / Math.max(1, rect.width);
        const scaleY = world.height / Math.max(1, rect.height);
        cosmosEngine.panBy((e.clientX - panStart.x) * scaleX, (e.clientY - panStart.y) * scaleY);
        panStart = { x: e.clientX, y: e.clientY };
        renderFrame();
      } else {
        panX = e.clientX - panStart.x;
        panY = e.clientY - panStart.y;
        applyTransform();
      }
      renderPreview();
      return;
    }
    if (activeEngine.id === 'cosmos' || activeEngine.id === 'quantum') {
      if (painting && shapeMode === 'throw' && strokeStart) {
        const vx = Math.max(-6, Math.min(6, (hoverCell.x - strokeStart.x) * 0.15));
        const vy = Math.max(-6, Math.min(6, (hoverCell.y - strokeStart.y) * 0.15));
        inspectInfoEl.textContent = `Slingshot: (${strokeStart.x}, ${strokeStart.y}) · v=(${vx.toFixed(2)}, ${vy.toFixed(2)})`;
      } else if (painting && ((activeEngine.id === 'cosmos' && cosmosSelectedId === 'eraser') || (activeEngine.id === 'quantum' && quantumSelectedId === 'eraser'))) {
        if (activeEngine.handlePointer('move', hoverCell, {
          cosmosItem: cosmosSelectedId,
          quantumItem: quantumSelectedId,
          shapeMode,
          brush,
          inspect,
          width: world.width,
          height: world.height,
        })) {
          renderFrame();
        }
      } else if (inspect) {
        if (activeEngine.id === 'cosmos') {
          const { wx, wy } = cosmosEngine.renderer.screenToWorld(hoverCell.x, hoverCell.y, world.width, world.height);
          const idx = cosmosEngine.renderer.pickBodyAt(cosmosEngine.store, wx, wy, 10 / cosmosEngine.renderer.zoom);
          if (idx !== -1) {
            const st = cosmosEngine.store;
            const kindNames = ['Dust', 'Asteroid', 'Planet', 'Gas Giant', 'Star', 'White Dwarf', 'Neutron Star', 'Black Hole', 'Dark Matter'];
            const spd = Math.hypot(st.vx[idx], st.vy[idx]);
            inspectInfoEl.textContent = `${kindNames[st.kind[idx]] || 'Body'} #${idx} · m=${st.mass[idx].toFixed(1)} · v=${spd.toFixed(2)} · T=${Math.round(st.temp[idx])}K · r=${st.radius[idx].toFixed(1)}`;
          } else {
            inspectInfoEl.textContent = `Cosmos · (${wx.toFixed(1)}, ${wy.toFixed(1)})`;
          }
        } else {
          const qNames = ['Electron (e⁻)', 'Positron (e⁺)', 'Proton (p⁺)', 'Neutron (n⁰)', 'Photon (γ)', 'Neutrino (ν)', 'Quark', 'Muon'];
          const st = quantumEngine.store;
          let best = -1;
          let bestD2 = 64;
          for (let i = 0; i < st.count; i++) {
            if (!st.alive[i]) continue;
            const d2 = (st.x[i] - hoverCell.x) ** 2 + (st.y[i] - hoverCell.y) ** 2;
            if (d2 < bestD2) { bestD2 = d2; best = i; }
          }
          if (best !== -1) {
            const spd = Math.hypot(st.vx[best], st.vy[best]);
            inspectInfoEl.textContent = `${qNames[st.kind[best]] || 'Particle'} #${best} · q=${st.q[best].toFixed(2)} · m=${st.m[best].toFixed(2)} · v=${spd.toFixed(2)}${st.energyMeV[best] ? ` · E=${st.energyMeV[best].toFixed(2)} MeV` : ''}`;
          } else {
            inspectInfoEl.textContent = `Quantum · (${hoverCell.x}, ${hoverCell.y})`;
          }
        }
      }
      renderPreview();
      return;
    }
    if (painting) {
      if (shapeMode === 'tornado') {
        applyTornado(world, sim.macro, hoverCell.x, hoverCell.y, Math.max(8, brush * 2));
        renderFrame();
      } else if (shapeMode !== 'line' && shapeMode !== 'rect' && shapeMode !== 'select' && shapeMode !== 'throw') {
        paint(e);
      } else if (strokeStart) {
        if (shapeMode === 'throw') {
          const vx = Math.max(-4, Math.min(4, (hoverCell.x - strokeStart.x) * 0.15));
          const vy = Math.max(-4, Math.min(4, (hoverCell.y - strokeStart.y) * 0.15));
          inspectInfoEl.textContent = `Slingshot: (${strokeStart.x}, ${strokeStart.y}) · v=(${vx.toFixed(1)}, ${vy.toFixed(1)})`;
        } else {
          const label = shapeMode === 'rect' ? 'Rect' : shapeMode === 'select' ? 'Select' : 'Line';
          inspectInfoEl.textContent = `${label}: (${strokeStart.x}, ${strokeStart.y}) → (${hoverCell.x}, ${hoverCell.y})`;
        }
      }
    } else if (inspect) {
      const i = world.idx(hoverCell.x, hoverCell.y);
      const def = registry.get(world.grid[i]);
      let info = `${def?.name || 'Empty'} · cell ${hoverCell.x}, ${hoverCell.y} · temperature ${world.heat[i].toFixed(1)}°`;
      if (def?.class === 'plant') {
        if (def.key === 'coral') {
          info += world.state[i] === 1 ? ' · bleached' : ' · healthy';
        } else {
          const dormant = world.heat[i] < 2 || (world.nightMode && def.key !== 'glow_flora');
          info += ` · hydration ${world.state[i]} · stage ${world.life[i]}${dormant ? ' · dormant' : ''}`;
        }
      }
      if (world.critters?.agents.length) {
        const nearAgent = world.critters.agents.find(
          (a) => a.alive && Math.abs(a.x - hoverCell.x) <= 4 && Math.abs(a.y - hoverCell.y) <= 4,
        );
        if (nearAgent) {
          const t = nearAgent.traits;
          const spDef = registry.get(registry.idOf(nearAgent.species));
          const customMeta = spDef?.isCustom ? ` [${spDef.habitat || 'land'}/${spDef.diet || 'herbivore'}]` : '';
          const dormantTag = nearAgent.dormant ? ' · DORMANT' : '';
          info = `${spDef?.name || nearAgent.species}${customMeta} agent · E:${Math.round(nearAgent.energy)} · age:${nearAgent.age} · spd:${t.speed.toFixed(2)} · heat≤${t.heatTolerance}° · glow:${t.glow} · 0x${nearAgent.genome.toString(16).toUpperCase()}${dormantTag}`;
        }
      }
      inspectInfoEl.textContent = info;
    }
    renderPreview();
  });

  canvas.addEventListener('pointerup', (e) => {
    if (panning) {
      panning = false;
      panStart = null;
      renderPreview();
      return;
    }
    if (painting && shapeMode === 'throw' && strokeStart && (activeEngine.id === 'cosmos' || activeEngine.id === 'quantum')) {
      const end = point(e);
      const vx = Math.max(-6, Math.min(6, (end.x - strokeStart.x) * 0.15));
      const vy = Math.max(-6, Math.min(6, (end.y - strokeStart.y) * 0.15));
      activeEngine.handlePointer('up', strokeStart, {
        cosmosItem: cosmosSelectedId,
        quantumItem: quantumSelectedId,
        shapeMode: 'throw',
        vx,
        vy,
        width: world.width,
        height: world.height,
      });
      painting = false;
      strokeStart = null;
      renderFrame();
      renderPreview();
      return;
    }
    if (painting && shapeMode === 'line' && strokeStart) {
      const end = point(e);
      const dx = end.x - strokeStart.x;
      const dy = end.y - strokeStart.y;
      const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (let k = 0; k <= steps; k++) {
        world.paintBrush(
          Math.round(strokeStart.x + (dx * k) / steps),
          Math.round(strokeStart.y + (dy * k) / steps),
          selected,
          brush,
          'circle'
        );
      }
    } else if (painting && shapeMode === 'rect' && strokeStart) {
      const end = point(e);
      world.paintRect(strokeStart.x, strokeStart.y, end.x, end.y, selected);
    } else if (painting && shapeMode === 'throw' && strokeStart) {
      const end = point(e);
      const vx = Math.max(-4, Math.min(4, (end.x - strokeStart.x) * 0.15));
      const vy = Math.max(-4, Math.min(4, (end.y - strokeStart.y) * 0.15));
      world.paintBrush(strokeStart.x, strokeStart.y, selected, brush, 'circle');
      const r = Math.max(0, brush - 1);
      const r2 = r * r;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r2) continue;
          const xx = strokeStart.x + dx;
          const yy = strokeStart.y + dy;
          if (!world.inside(xx, yy)) continue;
          const j = world.idx(xx, yy);
          if (world.grid[j] !== 0) {
            world.vx[j] = vx;
            world.vy[j] = vy;
            world.wake(xx, yy);
          }
        }
      }
    } else if (painting && shapeMode === 'select' && strokeStart) {
      const end = point(e);
      selection = {
        x0: Math.min(strokeStart.x, end.x),
        y0: Math.min(strokeStart.y, end.y),
        x1: Math.max(strokeStart.x, end.x),
        y1: Math.max(strokeStart.y, end.y),
      };
      const w = selection.x1 - selection.x0 + 1;
      const h = selection.y1 - selection.y0 + 1;
      root.getElementById('copyBtn').disabled = false;
      root.getElementById('saveStampBtn').disabled = false;
      inspectInfoEl.textContent = `Selected ${w}×${h} · Click Copy or Save stamp`;
    }
    painting = false;
    last = -1;
    strokeStart = null;
    renderFrame();
    renderPreview();
  });

  canvas.addEventListener('pointerleave', () => {
    if (!painting) {
      hoverCell = null;
      renderPreview();
    }
  });

  canvas.addEventListener('pointercancel', () => {
    painting = false;
    panning = false;
    panStart = null;
    last = -1;
    strokeStart = null;
    hoverCell = null;
    renderPreview();
  });

  canvasWrap.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    if (activeEngine.id === 'cosmos') {
      const p = point(e);
      cosmosEngine.zoomAt(factor, p.x, p.y, world.width, world.height);
      renderFrame();
      return;
    }
    const stageRect = canvasStage.getBoundingClientRect();
    const dx = e.clientX - stageRect.left;
    const dy = e.clientY - stageRect.top;
    const prevZoom = zoom;
    zoom = Math.max(1, Math.min(8, zoom * factor));
    if (zoom === 1) {
      panX = 0;
      panY = 0;
    } else {
      panX += dx * (1 - zoom / prevZoom);
      panY += dy * (1 - zoom / prevZoom);
    }
    applyTransform();
  }, { passive: false });

  function filterPalette() {
    const q = root.getElementById('search').value.trim().toLowerCase();
    const showAll = Boolean(root.getElementById('showAllMats')?.checked);
    const mode = world.physics.mode || 'earth';
    const hideCosmic = !showAll && (mode === 'earth' || mode === 'pressure');
    const cosmicTab = root.querySelector('#catTabs .cat-tab[data-cat="cosmic"]');
    if (cosmicTab) cosmicTab.hidden = hideCosmic;
    if (hideCosmic && activeCategory === 'cosmic') {
      activeCategory = 'all';
      root.querySelectorAll('#catTabs .cat-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.cat === 'all');
      });
    }
    root.querySelectorAll('.category').forEach((cat) => {
      if (hideCosmic && cat.dataset.cat === 'cosmic') {
        cat.style.display = 'none';
        return;
      }
      const catMatch = activeCategory === 'all' || cat.dataset.cat === activeCategory;
      if (!catMatch) {
        cat.style.display = 'none';
        return;
      }
      let visibleCount = 0;
      cat.querySelectorAll('.tools button').forEach((btn) => {
        const match = !q || (btn.dataset.name || '').includes(q) || (btn.dataset.m || '').includes(q) || btn.textContent.toLowerCase().includes(q);
        btn.style.display = match ? '' : 'none';
        if (match) visibleCount++;
      });
      cat.style.display = visibleCount > 0 ? '' : 'none';
    });
  }

  root.getElementById('showAllMats')?.addEventListener('change', filterPalette);
  root.getElementById('search').addEventListener('input', filterPalette);
  root.querySelectorAll('#catTabs .cat-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      root.querySelectorAll('#catTabs .cat-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeCategory = tab.dataset.cat;
      filterPalette();
    });
  });

  root.getElementById('brush').addEventListener('input', (e) => {
    brush = Number(e.target.value);
    root.getElementById('brushVal').textContent = String(brush);
  });

  root.getElementById('speed').addEventListener('input', (e) => {
    const idx = Math.max(0, Math.min(SPEED_STEPS.length - 1, Number(e.target.value)));
    speed = SPEED_STEPS[idx];
    root.getElementById('speedVal').textContent = `${speed}×`;
  });

  root.getElementById('pause').onclick = () => {
    paused = !paused;
    const pauseBtn = root.getElementById('pause');
    pauseBtn.textContent = paused ? '▶' : '⏸';
    pauseBtn.classList.toggle('is-active', paused);
    modeEl.textContent = paused || hiddenPaused ? 'PAUSED' : 'RUNNING';
    music.setPaused(paused);
    updateStatus();
  };

  root.getElementById('step').onclick = () => {
    if (paused) {
      activeEngine.step(1);
      renderFrame();
    }
  };

  root.getElementById('fastForward').onclick = () => {
    if (fastForwardRemaining > 0) {
      fastForwardRemaining = 0;
      syncFastForwardBtn();
      renderFrame();
    } else {
      fastForwardRemaining = 500;
      syncFastForwardBtn();
    }
  };

  const notesModal = root.getElementById('notesModal');
  const notesForm = root.getElementById('notesForm');
  const notesInput = root.getElementById('notesInput');
  const clearLabelsBtn = root.getElementById('clearLabelsBtn');

  function openNotesModal() {
    notesInput.value = world.notes || '';
    clearLabelsBtn.hidden = getActiveLabels().length === 0;
    notesModal.showModal();
    notesInput.focus();
  }

  root.getElementById('notesBtn').onclick = openNotesModal;
  root.getElementById('labBannerEdit').onclick = openNotesModal;
  root.getElementById('labBannerHide').onclick = () => {
    bannerDismissed = true;
    syncLabBanner();
  };
  root.getElementById('notesClose').onclick = () => notesModal.close();
  root.getElementById('notesCancel').onclick = () => notesModal.close();
  notesModal.addEventListener('click', (e) => {
    if (e.target === notesModal) notesModal.close();
  });
  clearLabelsBtn.onclick = () => {
    clearActiveLabels();
    renderTags();
    clearLabelsBtn.hidden = true;
  };
  notesForm.addEventListener('submit', (e) => {
    e.preventDefault();
    world.notes = notesInput.value.trim();
    bannerDismissed = false;
    syncLabBanner();
    notesModal.close();
  });

  const labelModal = root.getElementById('labelModal');
  const labelForm = root.getElementById('labelForm');
  const labelInput = root.getElementById('labelInput');
  const labelDeleteBtn = root.getElementById('labelDeleteBtn');
  let labelTarget = { x: 0, y: 0 };

  function openLabelModal(x, y) {
    labelTarget = { x, y };
    const existing = getActiveLabels().find((l) => Math.abs(l.x - x) <= 6 && Math.abs(l.y - y) <= 6);
    labelInput.value = existing ? existing.text : '';
    labelDeleteBtn.hidden = !existing;
    labelModal.showModal();
    labelInput.focus();
  }

  root.getElementById('labelClose').onclick = () => labelModal.close();
  root.getElementById('labelCancel').onclick = () => labelModal.close();
  labelModal.addEventListener('click', (e) => {
    if (e.target === labelModal) labelModal.close();
  });
  labelDeleteBtn.onclick = () => {
    removeActiveLabelNear(labelTarget.x, labelTarget.y, 6);
    renderTags();
    labelModal.close();
  };
  labelForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = labelInput.value.trim();
    if (text) addActiveLabel(labelTarget.x, labelTarget.y, text);
    else removeActiveLabelNear(labelTarget.x, labelTarget.y, 6);
    renderTags();
    labelModal.close();
  });

  function resetTimelineUI(recordInitial = false) {
    timeline.clear();
    statsTracker.clear();
    if (recordInitial) statsTracker.sample(world, sim.tick);
    const scrub = root.getElementById('timelineScrub');
    const tVal = root.getElementById('timelineVal');
    if (recordInitial) {
      timeline.record(world, sim.tick);
      if (scrub) {
        scrub.max = '0';
        scrub.value = '0';
      }
      if (tVal) tVal.textContent = '1/1';
      return;
    }
    if (scrub) {
      scrub.max = '0';
      scrub.value = '0';
    }
    if (tVal) tVal.textContent = '0/0';
  }

  root.getElementById('clear').onclick = () => {
    worldEpoch++;
    workerPending = false;
    activeEngine.clear(true);
    clearActiveLabels();
    resetTimelineUI();
    syncLabBanner();
    renderFrame();
  };

  root.getElementById('reset').onclick = () => {
    worldEpoch++;
    workerPending = false;
    speedAccum = 0;
    if (activeEngine.id === 'sandbox') {
      sim.tick = 0;
      world.resetPhysics();
      world.clear(true);
      sim.macro.resetFields();
      resetTimelineUI();
      syncPhysicsUI();
      syncLabBanner();
    } else {
      activeEngine.clear();
      clearActiveLabels();
      labBannerEl.hidden = true;
    }
    paused = false;
    music.setPaused(false);
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform();
    lastPresetId = '';
    if (presetBtn) presetBtn.title = 'Browse curated presets';
    replayPresetBtn.disabled = true;
    replayPresetBtn.title = 'Replay last loaded preset';
    root.getElementById('pause').textContent = '⏸';
    root.getElementById('pause').classList.remove('is-active');
    modeEl.textContent = hiddenPaused ? 'PAUSED' : 'RUNNING';
    renderFrame();
  };

  root.getElementById('rain').onclick = () => {
    world.pushUndo();
    const waterId = registry.idOf('water');
    for (let x = 0; x < world.width; x += 2) {
      for (let y = 0; y < 12; y++) {
        if (Math.random() < 0.8) {
          world.setCell(x + Math.floor(Math.random() * 2), y, waterId);
        }
      }
    }
    renderFrame();
  };

  const replayPresetBtn = root.getElementById('replayPreset');

  function applyPresetAtZero(id) {
    worldEpoch++;
    workerPending = false;
    speedAccum = 0;
    const presetsList = activeEngine.getPresets();
    const activePreset = presetsList.find((p) => p.id === id);

    if (activeEngine.id === 'sandbox') {
      sim.tick = 0;
      sim.macro.resetFields();
      loadPreset(world, id);
      resetTimelineUI(true);
      if (splitEnabled) syncWorldAtoB();
      if (!world.notes && activePreset?.description) {
        world.notes = activePreset.description;
      }
      syncLabBanner();
      syncPhysicsUI();
    } else {
      activeEngine.loadPreset(id);
      bannerDismissed = false;
      if (activePreset?.description) {
        labBannerTextEl.textContent = activePreset.description;
        labBannerEl.hidden = false;
      } else {
        labBannerEl.hidden = true;
      }
    }

    paused = true;
    const pauseBtn = root.getElementById('pause');
    pauseBtn.textContent = '▶';
    pauseBtn.classList.add('is-active');
    modeEl.textContent = 'PAUSED (T=0)';
    if (presetBtn && activePreset) {
      presetBtn.title = `Active preset: ${activePreset.label}`;
    }
    replayPresetBtn.disabled = false;
    if (activePreset) {
      replayPresetBtn.title = `Replay "${activePreset.label}" at T=0`;
    }
    renderFrame();
    inspectInfoEl.textContent = 'Paused at T=0 — press Space or ▶ to run';
  }

  const { presetBtn } = initPresetModal({
    root,
    PRESETS,
    getPresets: () => activeEngine.getPresets(),
    isSandbox: () => activeEngine.id === 'sandbox',
    getLastPresetId: () => lastPresetId,
    onSelectPreset: (id) => {
      lastPresetId = id;
      applyPresetAtZero(id);
    },
  });

  replayPresetBtn.onclick = () => {
    if (!lastPresetId) return;
    applyPresetAtZero(lastPresetId);
  };

  const splitBtn = root.getElementById('splitBtn');
  const modeBWrap = root.getElementById('modeBWrap');
  const modeSelectB = root.getElementById('modeSelectB');
  const syncSplitBtn = root.getElementById('syncSplitBtn');

  function syncWorldAtoB(autoPickMode = false) {
    worldB.grid.set(world.grid);
    worldB.life.set(world.life);
    worldB.state.set(world.state);
    worldB.heat.set(world.heat);
    worldB.vx.set(world.vx);
    worldB.vy.set(world.vy);
    worldB.rx.set(world.rx);
    worldB.ry.set(world.ry);
    worldB.machines.deserialize(world.machines.serialize());
    worldB.critters.deserialize(world.critters.serialize());
    simB.macro.resetFields();
    if (autoPickMode && modeSelectB) {
      modeSelectB.value = world.physics.mode === 'space' ? 'earth' : 'space';
    }
    const targetMode = modeSelectB ? modeSelectB.value : (world.physics.mode === 'space' ? 'earth' : 'space');
    worldB.setMode(targetMode);
    if (targetMode !== 'space') worldB.ambientTemp = world.ambientTemp;
    worldB.wakeAll();
    if (rendererB) rendererB.render(simB.tick, simB.macro);
  }

  if (splitBtn && canvasB) {
    splitBtn.addEventListener('click', () => {
      splitEnabled = !splitEnabled;
      splitBtn.classList.toggle('is-active', splitEnabled);
      canvasB.hidden = !splitEnabled;
      if (modeBWrap) modeBWrap.hidden = !splitEnabled;
      if (syncSplitBtn) syncSplitBtn.hidden = !splitEnabled;
      if (splitEnabled) {
        syncWorldAtoB(true);
      }
    });
  }
  if (modeSelectB) {
    modeSelectB.addEventListener('change', () => {
      worldB.setMode(modeSelectB.value);
      worldB.wakeAll();
      if (rendererB) rendererB.render(simB.tick, simB.macro);
    });
  }
  if (syncSplitBtn) {
    syncSplitBtn.addEventListener('click', () => syncWorldAtoB(false));
  }

  const timelineScrub = root.getElementById('timelineScrub');
  const timelineVal = root.getElementById('timelineVal');
  if (timelineScrub && timelineVal) {
    timelineScrub.addEventListener('input', () => {
      const idx = Number(timelineScrub.value);
      paused = true;
      worldEpoch++;
      workerPending = false;
      root.getElementById('pause').textContent = '▶';
      root.getElementById('pause').classList.add('is-active');
      root.getElementById('mode').textContent = 'PAUSED (TIMELINE)';
      timeline.restore(world, idx);
      sim.macro.resetFields();
      syncPhysicsUI();
      syncLabBanner();
      timelineVal.textContent = `${idx + 1}/${timeline.length}`;
      renderFrame();
    });
  }

  root.getElementById('save').onclick = () => {
    const a = document.createElement('a');
    a.download = 'simple-sandbox.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  root.getElementById('fullscreen').onclick = async () => {
    const target = root.querySelector('.stage');
    if (!document.fullscreenElement) await target.requestFullscreen?.();
    else await document.exitFullscreen?.();
  };

  function afterHistoryRestore() {
    worldEpoch++;
    workerPending = false;
    sim.macro.resetFields();
    syncPhysicsUI();
    syncLabBanner();
    renderFrame();
  }

  root.getElementById('undo').onclick = () => {
    if (world.undo()) afterHistoryRestore();
  };

  root.getElementById('redo').onclick = () => {
    if (world.redo()) afterHistoryRestore();
  };

  const fieldsLegend = root.getElementById('fieldsLegend');
  root.getElementById('overlay').addEventListener('change', (e) => {
    renderer.overlayMode = e.target.value;
    if (fieldsLegend) fieldsLegend.hidden = renderer.overlayMode !== 'fields';
    renderFrame();
    renderTags();
  });

  root.getElementById('inspect').onclick = (e) => {
    inspect = !inspect;
    e.target.classList.toggle('is-active', inspect);
    inspectInfoEl.textContent = inspect
      ? 'Move over a cell to inspect its material and temperature.'
      : 'Tip: pause to inspect a stable scene. Ctrl/Cmd+Z undo · Ctrl/Cmd+Y redo · Wheel zoom · Space+drag pan.';
  };

  root.getElementById('tagsBtn').onclick = (e) => {
    tagsEnabled = !tagsEnabled;
    e.target.classList.toggle('is-active', tagsEnabled);
    renderTags();
  };

  root.getElementById('sound').onclick = async (e) => {
    const on = sound.toggle();
    e.target.classList.toggle('is-active', on);
    if (on) {
      await sound.ctx?.resume?.();
      sound.playSwitch();
    }
  };

  const musicBtnEl = root.getElementById('musicBtn');
  const loadMusicBtnEl = root.getElementById('loadMusicBtn');
  const clearMusicBtnEl = root.getElementById('clearMusicBtn');
  const musicFileEl = root.getElementById('musicFile');
  if (musicBtnEl) {
    musicBtnEl.onclick = () => {
      music.setScene(activeEngine.id, world.physics?.mode || 'earth', paused);
      const on = music.toggle();
      musicBtnEl.classList.toggle('is-active', on);
    };
  }
  if (loadMusicBtnEl && musicFileEl) {
    loadMusicBtnEl.onclick = () => musicFileEl.click();
    musicFileEl.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      if (music.loadTrack(url, file.name)) {
        if (musicBtnEl) musicBtnEl.classList.add('is-active');
        if (clearMusicBtnEl) clearMusicBtnEl.hidden = false;
        inspectInfoEl.textContent = `Playing music track: "${file.name}"`;
      }
      musicFileEl.value = '';
    });
  }
  if (clearMusicBtnEl) {
    clearMusicBtnEl.onclick = () => {
      music.clearTrack({ resumeProcedural: true });
      clearMusicBtnEl.hidden = true;
      inspectInfoEl.textContent = 'Switched back to procedural ambient music.';
    };
  }

  const statsModalCtrl = initStatsModal({
    root,
    world,
    sim,
    statsTracker,
    getFps: () => fps,
    getEngine: () => activeEngine,
  });

  root.getElementById('nightBtn').onclick = (e) => {
    renderer.nightMode = !renderer.nightMode;
    world.nightMode = renderer.nightMode;
    e.target.classList.toggle('is-active', renderer.nightMode);
    renderFrame();
  };

  const cpuModal = root.getElementById('cpuModal');
  const cpuForm = root.getElementById('cpuForm');
  const cpuRuleInput = root.getElementById('cpuRuleInput');
  const cpuDirSelect = root.getElementById('cpuDirSelect');
  const cpuError = root.getElementById('cpuError');
  let activeCpuMachine = null;

  function openCpuModal(machine) {
    if (!cpuModal) return;
    activeCpuMachine = machine;
    cpuRuleInput.value = machine.rule || 'A && temp > 100';
    cpuDirSelect.value = String(machine.dir & 3);
    cpuError.textContent = '';
    cpuModal.showModal();
    cpuRuleInput.focus();
  }

  if (cpuModal) {
    root.getElementById('cpuClose').onclick = () => cpuModal.close();
    root.getElementById('cpuCancel').onclick = () => cpuModal.close();
    cpuModal.addEventListener('click', (e) => {
      if (e.target === cpuModal) cpuModal.close();
    });
    root.getElementById('cpuDelete').onclick = () => {
      if (activeCpuMachine) {
        world.pushUndo();
        world.machines.removeMachine(world, activeCpuMachine.id);
        renderFrame();
      }
      cpuModal.close();
    };
    cpuForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const rule = cpuRuleInput.value.trim();
      if (!rule) {
        cpuError.textContent = 'Enter a condition rule (e.g. A && temp > 100).';
        return;
      }
      if (activeCpuMachine) {
        activeCpuMachine.rule = rule;
        activeCpuMachine.dir = Number(cpuDirSelect.value) & 3;
        world.machines.stampBase(world, activeCpuMachine);
        renderFrame();
      }
      cpuModal.close();
    });
  }

  initHelpModal({ root });

  root.getElementById('recordBtn').onclick = (e) => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      e.target.textContent = 'Record';
      return;
    }
    if (typeof canvas.captureStream !== 'function' || typeof globalThis.MediaRecorder !== 'function') {
      inspectInfoEl.textContent = 'Video recording is not supported in this browser.';
      return;
    }
    try {
      recordedChunks = [];
      const stream = canvas.captureStream(30);
      mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunks.push(ev.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: 'video/webm' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'simple-sandbox-timelapse.webm';
        a.click();
        URL.revokeObjectURL(a.href);
        inspectInfoEl.textContent = 'Saved simple-sandbox-timelapse.webm!';
      };
      mediaRecorder.start();
      e.target.textContent = 'Stop rec';
      inspectInfoEl.textContent = 'Recording timelapse... click Stop rec to download.';
    } catch (err) {
      inspectInfoEl.textContent = 'Could not start recording: ' + err.message;
    }
  };

  root.getElementById('workerBtn').onclick = (e) => {
    if (typeof globalThis.Worker !== 'function') {
      inspectInfoEl.textContent = 'Web Workers are not supported in this browser.';
      return;
    }
    workerEnabled = !workerEnabled;
    if (workerEnabled) {
      if (!simWorker) {
        simWorker = new Worker('./src/core/sim.worker.js', { type: 'module' });
        simWorker.onmessage = (ev) => {
          const d = ev.data;
          if (d?.type === 'frame') {
            if (!painting && d.epoch === worldEpoch) {
              world.grid.set(d.grid);
              world.life.set(d.life);
              world.state.set(d.state);
              world.heat.set(d.heat);
              world.vx.set(d.vx);
              world.vy.set(d.vy);
              if (d.rx) world.rx.set(d.rx);
              if (d.ry) world.ry.set(d.ry);
              if (Array.isArray(d.machines)) world.machines.deserialize(d.machines);
              if (Array.isArray(d.critters)) world.critters.deserialize(d.critters);
              if (Array.isArray(d.particles) && world.particles) {
                world.particles.items = d.particles;
              }
              world.laserBeams = Array.isArray(d.laserBeams) ? d.laserBeams : [];
              if (d.macro) sim.macro.importSnapshot(d.macro);
              sim.tick = d.tick;
              dispatchSoundFlags(d.soundFlags);
            }
            workerPending = false;
          }
        };
      }
      simWorker.postMessage({
        type: 'init',
        width: world.width,
        height: world.height,
        customMaterials: registry.customMaterials,
      });
      workerPending = false;
      e.target.textContent = 'Worker: on';
      inspectInfoEl.textContent = 'Simulation offloaded to Web Worker.';
    } else {
      e.target.textContent = 'Worker: off';
      workerPending = false;
      inspectInfoEl.textContent = 'Simulation running on main thread.';
    }
  };

  root.getElementById('share').onclick = async () => {
    try {
      const token = encodeEnvelopeShareHash(activeEngine);
      window.location.hash = 'w=' + token;
      await navigator.clipboard?.writeText(window.location.href);
      inspectInfoEl.textContent = 'Share link copied to clipboard!';
    } catch (err) {
      inspectInfoEl.textContent = 'Share URL updated in address bar.';
    }
  };

  function rotateDirection() {
    placeDir = (placeDir + 1) % 4;
    const selDef = registry.get(selected);
    if (selDef && directionalKeys.has(selDef.key)) {
      const label = (selDef.key === 'piston' ? pistonDirLabels : dirLabels)[placeDir];
      selectedLabelEl.textContent = `Selected: ${selDef.name} · dir: ${label} (R to rotate)`;
    } else {
      inspectInfoEl.textContent = `Tool direction set to ${dirLabels[placeDir]}`;
    }
  }

  function copyCurrentSelection() {
    if (!selection) return;
    clipboard = world.copyRegion(selection.x0, selection.y0, selection.x1, selection.y1);
    inspectInfoEl.textContent = `Copied ${clipboard.width}×${clipboard.height} region · Ctrl/Cmd+V or Paste tool to stamp`;
  }

  root.getElementById('rotateBtn').onclick = rotateDirection;
  root.getElementById('copyBtn').onclick = copyCurrentSelection;

  const STAMP_STORAGE_KEY = 'simple-sandbox-stamps-v1';
  const stampSelect = root.getElementById('stampSelect');
  let savedStamps = [];
  try {
    const raw = globalThis.localStorage?.getItem(STAMP_STORAGE_KEY);
    if (raw) savedStamps = JSON.parse(raw).map(deserializeStamp);
  } catch {
    savedStamps = [];
  }

  function refreshStampSelect() {
    stampSelect.innerHTML = '<option value="">Stamps...</option>';
    savedStamps.forEach((st, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${st.name} (${st.width}×${st.height})`;
      stampSelect.appendChild(opt);
    });
  }
  refreshStampSelect();

  root.getElementById('saveStampBtn').onclick = () => {
    if (!selection) return;
    const clip = world.copyRegion(selection.x0, selection.y0, selection.x1, selection.y1);
    const label = `Stamp ${savedStamps.length + 1}`;
    const stamp = deserializeStamp(serializeStamp(label, clip));
    savedStamps.push(stamp);
    try {
      globalThis.localStorage?.setItem(STAMP_STORAGE_KEY, JSON.stringify(savedStamps.map((s) => serializeStamp(s.name, s))));
    } catch {
      // Ignore storage quota errors.
    }
    refreshStampSelect();
    clipboard = clip;
    inspectInfoEl.textContent = `Saved "${label}" (${clip.width}×${clip.height})!`;
  };

  stampSelect.addEventListener('change', () => {
    if (!stampSelect.value) return;
    const st = savedStamps[Number(stampSelect.value)];
    if (st) {
      clipboard = st;
      shapeMode = 'paste';
      root.getElementById('shape').value = 'paste';
      renderPreview();
      inspectInfoEl.textContent = `Loaded stamp "${st.name}" — click canvas to paste`;
    }
    stampSelect.value = '';
  });

  root.getElementById('shape').addEventListener('change', (e) => {
    shapeMode = e.target.value;
    const isSelect = shapeMode === 'select';
    root.getElementById('copyBtn').hidden = !isSelect;
    root.getElementById('saveStampBtn').hidden = !isSelect;
    renderPreview();
  });

  root.getElementById('modeSelect').addEventListener('change', (e) => {
    world.setMode(e.target.value);
    music.setScene(activeEngine.id, e.target.value, paused);
    syncPhysicsUI();
  });

  const physicsModal = root.getElementById('physicsModal');
  const phMode = root.getElementById('phMode');
  const phThermal = root.getElementById('phThermal');
  const phThermalVal = root.getElementById('phThermalVal');
  const phGravStrength = root.getElementById('phGravStrength');
  const phGravVal = root.getElementById('phGravVal');
  const phHubbleWrap = root.getElementById('phHubbleWrap');
  const phHubble = root.getElementById('phHubble');
  const phHubbleVal = root.getElementById('phHubbleVal');
  const phVacuum = root.getElementById('phVacuum');
  const phSelfGrav = root.getElementById('phSelfGrav');
  const phPressure = root.getElementById('phPressure');
  const phEM = root.getElementById('phEM');

  function syncPhysicsModal() {
    phMode.value = world.physics.mode || 'earth';
    phThermal.value = String(world.physics.thermalScale ?? 1);
    phThermalVal.textContent = `${phThermal.value}×`;
    phGravStrength.value = String(world.physics.selfGravityStrength ?? 1);
    phGravVal.textContent = `${phGravStrength.value}×`;
    const isCosmos = world.physics.mode === 'cosmos';
    if (phHubbleWrap) phHubbleWrap.hidden = !isCosmos;
    if (phHubble && phHubbleVal) {
      phHubble.value = String(world.physics.hubbleRate ?? 0.3);
      phHubbleVal.textContent = `${phHubble.value}×`;
    }
    phVacuum.checked = Boolean(world.physics.vacuum);
    phSelfGrav.checked = Boolean(world.physics.selfGravity);
    phPressure.checked = Boolean(world.physics.pressureEnabled);
    phEM.checked = Boolean(world.physics.emEnabled);
  }

  root.getElementById('physicsBtn').onclick = () => {
    syncPhysicsModal();
    physicsModal.showModal();
  };
  root.getElementById('physicsClose').onclick = () => physicsModal.close();
  root.getElementById('physicsDone').onclick = () => physicsModal.close();
  physicsModal.addEventListener('click', (e) => {
    if (e.target === physicsModal) physicsModal.close();
  });
  phMode.addEventListener('change', () => {
    world.setMode(phMode.value);
    syncPhysicsUI();
    syncPhysicsModal();
  });
  phThermal.addEventListener('input', () => {
    world.physics.thermalScale = Number(phThermal.value);
    phThermalVal.textContent = `${phThermal.value}×`;
    world.wakeAll();
  });
  phGravStrength.addEventListener('input', () => {
    world.physics.selfGravityStrength = Number(phGravStrength.value);
    phGravVal.textContent = `${phGravStrength.value}×`;
    world.wakeAll();
  });
  phHubble?.addEventListener('input', () => {
    world.physics.hubbleRate = Number(phHubble.value);
    phHubbleVal.textContent = `${phHubble.value}×`;
    world.wakeAll();
  });
  phVacuum.addEventListener('change', () => { world.physics.vacuum = phVacuum.checked; world.wakeAll(); });
  phSelfGrav.addEventListener('change', () => { world.physics.selfGravity = phSelfGrav.checked; world.wakeAll(); });
  phPressure.addEventListener('change', () => { world.physics.pressureEnabled = phPressure.checked; world.wakeAll(); });
  phEM.addEventListener('change', () => { world.physics.emEnabled = phEM.checked; world.wakeAll(); });
  root.getElementById('physicsReset').onclick = () => {
    world.resetPhysics();
    syncPhysicsUI();
    syncPhysicsModal();
  };

  root.getElementById('gravity').addEventListener('change', (e) => {
    world.gravity = Number(e.target.value);
    world.wakeAll();
  });

  const ambientEditBtn = root.getElementById('ambientEditBtn');
  const ambientManualWrap = root.getElementById('ambientManualWrap');
  const ambientInput = root.getElementById('ambientInput');
  const ambientApplyBtn = root.getElementById('ambientApplyBtn');

  function applyAmbientTempValue(raw) {
    const val = Math.max(-270, Math.min(10000, Math.round(Number(raw))));
    if (!Number.isFinite(val)) return;
    world.ambientTemp = val;
    root.getElementById('ambientVal').textContent = `${val}°`;
    root.getElementById('ambientTemp').value = String(Math.max(-200, Math.min(600, val)));
    if (ambientInput) ambientInput.value = String(val);
    world.wakeAll();
  }

  root.getElementById('ambientTemp').addEventListener('input', (e) => {
    applyAmbientTempValue(e.target.value);
  });

  if (ambientEditBtn && ambientManualWrap && ambientInput && ambientApplyBtn) {
    ambientEditBtn.addEventListener('click', () => {
      ambientManualWrap.hidden = !ambientManualWrap.hidden;
      if (!ambientManualWrap.hidden) {
        ambientInput.value = String(world.ambientTemp);
        ambientInput.focus();
        ambientInput.select();
      }
    });
    ambientApplyBtn.addEventListener('click', () => {
      applyAmbientTempValue(ambientInput.value);
      ambientManualWrap.hidden = true;
    });
    ambientInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyAmbientTempValue(ambientInput.value);
        ambientManualWrap.hidden = true;
      } else if (e.key === 'Escape') {
        ambientManualWrap.hidden = true;
      }
    });
    ambientManualWrap.querySelectorAll('.temp-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        applyAmbientTempValue(chip.dataset.temp);
        ambientManualWrap.hidden = true;
      });
    });
  }

  root.getElementById('resetView').onclick = () => {
    if (activeEngine.id === 'cosmos') {
      cosmosEngine.renderer.camX = 0;
      cosmosEngine.renderer.camY = 0;
      cosmosEngine.renderer.zoom = 1.3;
      renderFrame();
      return;
    }
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  };

  root.getElementById('saveWorld').onclick = () => {
    const payload = serializeEnvelope(activeEngine);
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${activeEngine.id}-world.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  root.getElementById('loadWorld').onclick = () => root.getElementById('worldFile').click();

  root.getElementById('worldFile').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const env = parseEnvelope(data);
      if (!switchEngine(env.engine)) {
        throw new Error(`Unsupported engine "${env.engine}".`);
      }
      if (env.engine === 'sandbox') {
        loadWorldData(world, env.state, (cm) => addToolButton(cm, root.getElementById('special'), false));
        resetTimelineUI();
        bannerDismissed = false;
        syncPhysicsUI();
        syncLabBanner();
      } else {
        activeEngine.deserialize(env.state);
      }
      worldEpoch++;
      workerPending = false;
      renderFrame();
    } catch (err) {
      alert('Could not load world: ' + err.message);
    }
    e.target.value = '';
  };

  const { openCustomModal } = initCustomModal({
    root,
    world,
    registry,
    hybridEntityKeys,
    getSelected: () => selected,
    addToolButton,
    renderButtonLabel,
    filterPalette,
    renderFrame,
    selectedLabelEl,
    materialHintEl,
    describeMaterial,
  });

  if (starterOverlayEl) {
    let onboarded = false;
    try { onboarded = localStorage.getItem('simple-sandbox-onboarded') === '1'; } catch {}
    const hasHash = typeof window !== 'undefined' && window.location.hash.startsWith('#w=');
    if (!onboarded && !hasHash) starterOverlayEl.hidden = false;

    const starterDismiss = root.getElementById('starterDismiss');
    if (starterDismiss) {
      starterDismiss.addEventListener('click', () => {
        dismissStarterOverlay();
        if (inspectInfoEl) inspectInfoEl.textContent = 'Draw on the canvas or open Presets… to explore.';
      });
    }
    starterOverlayEl.querySelectorAll('.starter-card').forEach((card) => {
      card.addEventListener('click', () => {
        const kind = card.dataset.starter;
        dismissStarterOverlay();
        if (kind === 'cosmos') {
          switchEngine('cosmos');
          cosmosEngine.loadPreset('solar_system');
        } else if (kind === 'quantum') {
          switchEngine('quantum');
          quantumEngine.loadPreset('ee_collider');
        } else {
          switchEngine('sandbox');
          loadPreset(world, 'terrarium');
          sim.macro.resetFields();
        }
        paused = false;
        music.setPaused(false);
        const pauseBtn = root.getElementById('pause');
        if (pauseBtn) {
          pauseBtn.textContent = '⏸';
          pauseBtn.classList.remove('is-active');
        }
        modeEl.textContent = hiddenPaused ? 'PAUSED' : 'RUNNING';
        renderFrame();
      });
    });
  }

  const labMenuEl = root.getElementById('labMenu');
  if (labMenuEl) {
    document.addEventListener('pointerdown', (e) => {
      if (labMenuEl.open && !labMenuEl.contains(e.target)) labMenuEl.open = false;
    });
  }

  const sidebarToggleEl = root.getElementById('sidebarToggle');
  const layoutEl = root.querySelector('.layout');
  if (sidebarToggleEl && layoutEl) {
    sidebarToggleEl.addEventListener('click', () => {
      const collapsed = layoutEl.classList.toggle('is-sidebar-collapsed');
      sidebarToggleEl.setAttribute('aria-expanded', String(!collapsed));
      sidebarToggleEl.classList.toggle('is-active', collapsed);
    });
  }

  const onKeyDown = (e) => {
    if (e.code === 'Space' && root.activeElement?.tagName !== 'INPUT') {
      spaceDown = true;
      canvas.style.cursor = 'grab';
    }
    if (e.key.toLowerCase() === 'r' && root.activeElement?.tagName !== 'INPUT') {
      rotateDirection();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selection) {
      e.preventDefault();
      copyCurrentSelection();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboard) {
      e.preventDefault();
      shapeMode = 'paste';
      root.getElementById('shape').value = 'paste';
      if (hoverCell) {
        world.pushUndo();
        world.pasteRegion(hoverCell.x, hoverCell.y, clipboard);
        renderFrame();
      }
      renderPreview();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey ? world.redo() : world.undo()) afterHistoryRestore();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      if (world.redo()) afterHistoryRestore();
    }
  };

  const onKeyUp = (e) => {
    if (e.code === 'Space') {
      spaceDown = false;
      canvas.style.cursor = 'crosshair';
    }
  };

  const onVisibilityChange = () => {
    hiddenPaused = document.hidden;
    modeEl.textContent = paused || hiddenPaused ? 'PAUSED' : 'RUNNING';
  };

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (typeof window !== 'undefined' && window.location.hash.startsWith('#w=')) {
    try {
      const decoded = decodeEnvelopeShareHash(window.location.hash.slice(3));
      if (decoded.engine !== 'sandbox') {
        switchEngine(decoded.engine);
        activeEngine.deserialize(decoded.state);
      } else {
        decodeWorldShareHash(world, decoded.legacyToken ?? window.location.hash.slice(3), (cm) =>
          addToolButton(cm, root.getElementById('special'), false)
        );
        syncPhysicsUI();
        syncLabBanner();
      }
    } catch {
      // Ignore malformed share hash on startup.
    }
  }

  filterPalette();
  renderFrame();
  rafId = requestAnimationFrame(loop);

  return {
    world,
    sim,
    registry,
    destroy() {
      cancelAnimationFrame(rafId);
      simWorker?.terminate();
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    },
  };
}
