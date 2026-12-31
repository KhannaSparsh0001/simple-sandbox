import { collectCursorTags } from './tagLabels.js';

const COSMOS_KIND_NAMES = ['Dust', 'Asteroid', 'Planet', 'Gas Giant', 'Star', 'White Dwarf', 'Neutron Star', 'Black Hole', 'Dark Matter'];
const COSMOS_KIND_COLORS = ['#cbd5e1', '#94a3b8', '#60a5fa', '#f59e0b', '#fde047', '#e0f2fe', '#7dd3fc', '#7c3aed', '#a855f7'];
const QUANTUM_NAMES = ['Electron (e⁻)', 'Positron (e⁺)', 'Proton (p⁺)', 'Neutron (n⁰)', 'Photon (γ)', 'Neutrino (ν)', 'Quark', 'Muon'];
const QUANTUM_COLORS = ['#38bdf8', '#fb7185', '#ef4444', '#cbd5e1', '#facc15', '#34d399', '#c084fc', '#f97316'];
const QUANTUM_ELEMENT_NAMES = {
  dipoleMagnet: 'Dipole Magnet',
  target: 'Heavy Target',
  barrierWall: 'WKB Barrier',
  detectorRing: 'Detector Ring',
  rfCavity: 'RF Cavity',
  solenoidRing: 'Solenoid',
  parallelPlate: 'Parallel Plate',
};

/**
 * Renders persistent callout labels and Cursor X-Ray tags across Sandbox, Cosmos, and Quantum.
 */
export function renderTagsOverlay({
  canvasStage,
  tagsCanvas,
  tagsCtx,
  world,
  activeEngine,
  cosmosEngine,
  quantumEngine,
  overlayMode,
  activeLabels,
  tagsEnabled,
  hoverCell,
  panning,
  spaceDown,
}) {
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
    const store = cosmosEngine.store;
    const showDM = overlayMode === 'fields';
    const candidates = [];
    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      const k = store.kind[i];
      if (k === 8 && !showDM) continue;
      const scr = cosmosEngine.renderer.worldToScreen(store.x[i], store.y[i], world.width, world.height);
      const d2 = (scr.sx - hoverCell.x) ** 2 + (scr.sy - hoverCell.y) ** 2;
      if (d2 <= radius * radius) {
        candidates.push({ x: scr.sx, y: scr.sy, name: COSMOS_KIND_NAMES[k] || 'Body', color: COSMOS_KIND_COLORS[k] || '#94a3b8', d2 });
      }
    }
    candidates.sort((a, b) => a.d2 - b.d2);
    tags = candidates.slice(0, 8);
  } else if (activeEngine.id === 'quantum') {
    const store = quantumEngine.store;
    const candidates = [];
    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      const d2 = (store.x[i] - hoverCell.x) ** 2 + (store.y[i] - hoverCell.y) ** 2;
      if (d2 <= radius * radius) {
        const k = store.kind[i];
        candidates.push({ x: store.x[i], y: store.y[i], name: QUANTUM_NAMES[k] || 'Particle', color: QUANTUM_COLORS[k] || '#94a3b8', d2 });
      }
    }
    for (const el of quantumEngine.field.elements) {
      const d2 = (el.x - hoverCell.x) ** 2 + (el.y - hoverCell.y) ** 2;
      if (d2 <= radius * radius) {
        candidates.push({ x: el.x, y: el.y, name: QUANTUM_ELEMENT_NAMES[el.type] || el.type, color: '#94a3b8', d2 });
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
