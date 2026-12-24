import { ERASER_ID } from '../materials/registry.js';
import { createDefaultRegistry } from '../materials/definitions.js';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, World } from '../core/World.js';
import { Simulation } from '../core/Simulation.js';
import { TimelineBuffer } from '../core/TimelineBuffer.js';
import { StatsTracker } from '../core/StatsTracker.js';
import { PRESETS, loadPreset } from '../core/presets.js';
import { Renderer } from '../rendering/Renderer.js';
import { collectCursorTags } from '../rendering/tagLabels.js';
import { SoundEngine } from '../audio/soundEngine.js';
import { decodeGenome, encodeGenome } from '../entities/CritterAgent.js';
import { decodeWorldShareHash, deserializeStamp, encodeWorldShareHash, loadWorldData, serializeStamp, serializeWorld } from '../persistence/worldStorage.js';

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
  const canvasB = root.getElementById('worldB');
  const worldB = new World(registry, DEFAULT_WIDTH, DEFAULT_HEIGHT);
  const simB = new Simulation(worldB);
  const rendererB = canvasB ? new Renderer(canvasB, worldB) : null;
  let splitEnabled = false;
  const sound = new SoundEngine();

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
      const r = Math.max(1, brush);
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

    // Render persistent lab callout labels on canvas.
    if (world.labels.length > 0) {
      tagsCtx.font = '600 11px system-ui, Segoe UI, sans-serif';
      tagsCtx.textBaseline = 'middle';
      for (const lbl of world.labels) {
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

    const tags = collectCursorTags(world, hoverCell.x, hoverCell.y, radius, 8);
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
    renderer.render(sim.tick, sim.macro);
    updateStatus();
    renderTags();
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
    if (!paused && !hiddenPaused) {
      speedAccum += speed;
      const stepsToRun = Math.floor(speedAccum);
      speedAccum -= stepsToRun;
      if (stepsToRun > 0) {
        if (workerEnabled && simWorker) {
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
            });
          }
        } else {
          const timelineStep = Math.max(2, Math.round(speed * 2));
          for (let n = 0; n < stepsToRun; n++) {
            sim.step();
            if (sim.tick % timelineStep === 0) timeline.record(world, sim.tick);
            if (sim.tick % 30 === 0) statsTracker.sample(world, sim.tick);
            if (splitEnabled) simB.step();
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
    if (statsModal?.open && hudCounter % 15 === 0) renderStatsModal();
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

  canvas.addEventListener('pointerdown', (e) => {
    hoverCell = point(e);
    if (e.button === 1 || (e.button === 0 && spaceDown)) {
      e.preventDefault();
      panning = true;
      panStart = { x: e.clientX - panX, y: e.clientY - panY };
      canvas.setPointerCapture(e.pointerId);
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
    if (shapeMode === 'label') {
      openLabelModal(hoverCell.x, hoverCell.y);
      return;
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
    if (shapeMode !== 'line' && shapeMode !== 'rect' && shapeMode !== 'throw') paint(e);
    renderPreview();
  });

  canvas.addEventListener('pointermove', (e) => {
    hoverCell = point(e);
    if (panning && panStart) {
      panX = e.clientX - panStart.x;
      panY = e.clientY - panStart.y;
      applyTransform();
      renderPreview();
      return;
    }
    if (painting) {
      if (shapeMode !== 'line' && shapeMode !== 'rect' && shapeMode !== 'select' && shapeMode !== 'throw') {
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
    const stageRect = canvasStage.getBoundingClientRect();
    const dx = e.clientX - stageRect.left;
    const dy = e.clientY - stageRect.top;
    const prevZoom = zoom;
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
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
    root.querySelectorAll('.category').forEach((cat) => {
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
    updateStatus();
  };

  root.getElementById('step').onclick = () => {
    if (paused) {
      sim.step();
      renderFrame();
    }
  };

  const notesModal = root.getElementById('notesModal');
  const notesForm = root.getElementById('notesForm');
  const notesInput = root.getElementById('notesInput');
  const clearLabelsBtn = root.getElementById('clearLabelsBtn');

  function openNotesModal() {
    notesInput.value = world.notes || '';
    clearLabelsBtn.hidden = world.labels.length === 0;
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
    world.labels = [];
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
    const existing = world.labels.find((l) => Math.abs(l.x - x) <= 6 && Math.abs(l.y - y) <= 6);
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
    world.removeLabelNear(labelTarget.x, labelTarget.y, 6);
    renderTags();
    labelModal.close();
  };
  labelForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = labelInput.value.trim();
    if (text) world.addLabel(labelTarget.x, labelTarget.y, text);
    else world.removeLabelNear(labelTarget.x, labelTarget.y, 6);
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
    world.clear(true);
    sim.macro.resetFields();
    resetTimelineUI();
    syncLabBanner();
    renderFrame();
  };

  root.getElementById('reset').onclick = () => {
    worldEpoch++;
    workerPending = false;
    speedAccum = 0;
    sim.tick = 0;
    world.resetPhysics();
    world.clear(true);
    sim.macro.resetFields();
    resetTimelineUI();
    paused = false;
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
    syncPhysicsUI();
    syncLabBanner();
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

  const presetBtn = root.getElementById('presetBtn');
  const replayPresetBtn = root.getElementById('replayPreset');
  const presetModal = root.getElementById('presetModal');
  const presetSearch = root.getElementById('presetSearch');
  const presetGrid = root.getElementById('presetGrid');
  const presetCatTabs = root.getElementById('presetCatTabs');
  let activePresetCategory = 'all';

  const presetCategoryLabels = {
    biosphere: 'Biosphere',
    space: 'Space & Gravity',
    circuits: 'Circuits & Logic',
    physics: 'Physics & Chem',
  };

  function renderPresetCards() {
    if (!presetGrid) return;
    const q = (presetSearch?.value || '').trim().toLowerCase();
    presetGrid.innerHTML = '';
    const filtered = PRESETS.filter((p) => {
      const catMatch = activePresetCategory === 'all' || p.category === activePresetCategory;
      const textMatch = !q || p.label.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'preset-empty';
      empty.textContent = 'No presets match that filter.';
      presetGrid.appendChild(empty);
      return;
    }
    for (const p of filtered) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `preset-card${p.id === lastPresetId ? ' is-active' : ''}`;
      card.innerHTML = `
        <div class="preset-card-head">
          <strong>${p.label}</strong>
          <span class="preset-badge">${presetCategoryLabels[p.category] || 'Scene'}</span>
        </div>
        <p>${p.description}</p>
      `;
      card.onclick = () => {
        lastPresetId = p.id;
        applyPresetAtZero(p.id);
        presetModal?.close();
      };
      presetGrid.appendChild(card);
    }
  }

  function applyPresetAtZero(id) {
    worldEpoch++;
    workerPending = false;
    speedAccum = 0;
    sim.tick = 0;
    sim.macro.resetFields();
    loadPreset(world, id);
    resetTimelineUI(true);
    if (splitEnabled) syncWorldAtoB();
    paused = true;
    const pauseBtn = root.getElementById('pause');
    pauseBtn.textContent = '▶';
    pauseBtn.classList.add('is-active');
    modeEl.textContent = 'PAUSED (T=0)';
    bannerDismissed = false;
    const activePreset = PRESETS.find((p) => p.id === id);
    if (!world.notes && activePreset?.description) {
      world.notes = activePreset.description;
    }
    syncLabBanner();
    if (presetBtn && activePreset) {
      presetBtn.title = `Active preset: ${activePreset.label}`;
    }
    replayPresetBtn.disabled = false;
    if (activePreset) {
      replayPresetBtn.title = `Replay "${activePreset.label}" at T=0`;
    }
    syncPhysicsUI();
    renderFrame();
    inspectInfoEl.textContent = 'Paused at T=0 — press Space or ▶ to run';
  }

  if (presetBtn && presetModal) {
    presetBtn.onclick = () => {
      renderPresetCards();
      presetModal.showModal();
      presetSearch?.focus();
    };
    root.getElementById('presetClose').onclick = () => presetModal.close();
    presetModal.addEventListener('click', (e) => {
      if (e.target === presetModal) presetModal.close();
    });
    presetSearch?.addEventListener('input', renderPresetCards);
    presetCatTabs?.querySelectorAll('.cat-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activePresetCategory = tab.dataset.pcat;
        presetCatTabs.querySelectorAll('.cat-tab').forEach((t) => t.classList.toggle('active', t === tab));
        renderPresetCards();
      });
    });
    root.getElementById('presetRandomBtn').onclick = () => {
      const pick = PRESETS[Math.floor(Math.random() * PRESETS.length)];
      if (!pick) return;
      lastPresetId = pick.id;
      applyPresetAtZero(pick.id);
      presetModal.close();
    };
  }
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

  root.getElementById('overlay').addEventListener('change', (e) => {
    renderer.overlayMode = e.target.value;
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

  const statsModal = root.getElementById('statsModal');
  const statsBtn = root.getElementById('statsBtn');
  const statsKpis = root.getElementById('statsKpis');
  const statsChart = root.getElementById('statsChart');
  const statsMaterials = root.getElementById('statsMaterials');
  const statsBiosphere = root.getElementById('statsBiosphere');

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

  function renderStatsModal() {
    if (!statsModal || !statsKpis) return;
    const snap = statsTracker.collectSnapshot(world, sim.tick, sim.macro);
    statsKpis.innerHTML = `
      <div class="stats-kpi"><span>Tick · FPS</span><strong>${snap.tick.toLocaleString()} · ${fps}</strong></div>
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
        statsMaterials.innerHTML = snap.topMaterials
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
      const spSummary = Object.entries(snap.critters.bySpecies)
        .map(([k, n]) => `${k}:${n}`)
        .join(' · ') || 'None';
      statsBiosphere.innerHTML = `
        <div class="stats-bio-row"><span>Flora cells</span><strong>${snap.flora.total.toLocaleString()}</strong></div>
        <div class="stats-bio-row"><span>Bleached Coral</span><strong>${snap.flora.bleachedCoral}</strong></div>
        <div class="stats-bio-row"><span>CritterAgents (Dormant)</span><strong>${snap.critters.total} (${snap.critters.dormant})</strong></div>
        <div class="stats-bio-row"><span>Avg Energy</span><strong>${snap.critters.avgEnergy.toFixed(1)}</strong></div>
        <div class="stats-bio-row"><span>Avg Speed</span><strong>${snap.critters.avgSpeed.toFixed(2)}</strong></div>
        <div class="stats-bio-row"><span>Avg Heat Tol / Glow</span><strong>${Math.round(snap.critters.avgHeatTolerance)}° / ${snap.critters.avgGlow.toFixed(1)}</strong></div>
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

  const guideModal = root.getElementById('guideModal');
  const guideSearch = root.getElementById('guideSearch');
  const guideCatTabs = root.getElementById('guideCatTabs');
  let activeGuideCategory = 'all';

  function filterGuide() {
    const q = guideSearch.value.trim().toLowerCase();
    root.querySelectorAll('#guideList .guide-group').forEach((group) => {
      const catMatch = activeGuideCategory === 'all' || group.dataset.gcat === activeGuideCategory;
      let visible = 0;
      group.querySelectorAll('.guide-item').forEach((item) => {
        const match = catMatch && (!q || item.textContent.toLowerCase().includes(q));
        item.style.display = match ? '' : 'none';
        if (match) visible++;
      });
      group.style.display = visible > 0 ? '' : 'none';
    });
  }

  root.getElementById('guideBtn').onclick = () => {
    guideSearch.value = '';
    activeGuideCategory = 'all';
    guideCatTabs?.querySelectorAll('.cat-tab').forEach((t) => t.classList.toggle('active', t.dataset.gcat === 'all'));
    filterGuide();
    guideModal.showModal();
    guideSearch.focus();
  };
  root.getElementById('guideClose').onclick = () => guideModal.close();
  guideModal.addEventListener('click', (e) => {
    if (e.target === guideModal) guideModal.close();
  });
  guideSearch.addEventListener('input', filterGuide);
  guideCatTabs?.querySelectorAll('.cat-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeGuideCategory = tab.dataset.gcat;
      guideCatTabs.querySelectorAll('.cat-tab').forEach((t) => t.classList.toggle('active', t === tab));
      filterGuide();
    });
  });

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
      const token = encodeWorldShareHash(world);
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
    syncPhysicsUI();
  });

  const physicsModal = root.getElementById('physicsModal');
  const phMode = root.getElementById('phMode');
  const phThermal = root.getElementById('phThermal');
  const phThermalVal = root.getElementById('phThermalVal');
  const phGravStrength = root.getElementById('phGravStrength');
  const phGravVal = root.getElementById('phGravVal');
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
  }

  root.getElementById('resetView').onclick = () => {
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  };

  root.getElementById('saveWorld').onclick = () => {
    const payload = serializeWorld(world);
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sandbox-world.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  root.getElementById('loadWorld').onclick = () => root.getElementById('worldFile').click();

  root.getElementById('worldFile').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      loadWorldData(world, data, (cm) => addToolButton(cm, root.getElementById('special'), false));
      worldEpoch++;
      workerPending = false;
      resetTimelineUI();
      bannerDismissed = false;
      syncPhysicsUI();
      syncLabBanner();
      renderFrame();
    } catch (err) {
      alert('Could not load world: ' + err.message);
    }
    e.target.value = '';
  };

  const customModal = root.getElementById('customModal');
  const customForm = root.getElementById('customForm');
  const customModalTitle = root.getElementById('customModalTitle');
  const cmSubmit = root.getElementById('cmSubmit');
  const cmDelete = root.getElementById('cmDelete');
  const cmName = root.getElementById('cmName');
  const cmSwatch = root.getElementById('cmSwatch');
  const cmHexInput = root.getElementById('cmHexInput');
  const cmSwatches = root.getElementById('cmSwatches');
  const cmHue = root.getElementById('cmHue');
  const cmClass = root.getElementById('cmClass');
  const cmThermal = root.getElementById('cmThermal');
  const cmDensity = root.getElementById('cmDensity');
  const cmDensityVal = root.getElementById('cmDensityVal');
  const cmViscosityWrap = root.getElementById('cmViscosityWrap');
  const cmViscosity = root.getElementById('cmViscosity');
  const cmViscosityVal = root.getElementById('cmViscosityVal');
  const cmCritterWrap = root.getElementById('cmCritterWrap');
  const cmHabitat = root.getElementById('cmHabitat');
  const cmDiet = root.getElementById('cmDiet');
  const cmSpeed = root.getElementById('cmSpeed');
  const cmSpeedVal = root.getElementById('cmSpeedVal');
  const cmHeatTol = root.getElementById('cmHeatTol');
  const cmHeatTolVal = root.getElementById('cmHeatTolVal');
  const cmGlow = root.getElementById('cmGlow');
  const cmGlowVal = root.getElementById('cmGlowVal');
  const cmFlammable = root.getElementById('cmFlammable');
  const cmConductive = root.getElementById('cmConductive');
  const cmHasPhase = root.getElementById('cmHasPhase');
  const cmPhaseWrap = root.getElementById('cmPhaseWrap');
  const cmPhaseType = root.getElementById('cmPhaseType');
  const cmPhaseTemp = root.getElementById('cmPhaseTemp');
  const cmPhaseInto = root.getElementById('cmPhaseInto');
  const cmError = root.getElementById('cmError');

  const presetColors = [
    '#ff6b6b', '#ff9f43', '#feca57', '#7bed9f', '#2ed573',
    '#1abc9c', '#54a0ff', '#5f27cd', '#c080ff', '#ff6b81',
    '#eccc68', '#a4b0be', '#dfe4ea', '#747d8c', '#b33939',
    '#227093', '#218c74', '#cc8e35', '#cd6133', '#84817a',
  ];
  let selectedCustomColor = '#c080ff';

  function hslToHex(h, s = 82, l = 66) {
    const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
    const f = (n) => {
      const k = (n + h / 30) % 12;
      const color = l / 100 - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }

  function setCustomColor(hex) {
    selectedCustomColor = hex;
    cmSwatch.style.background = hex;
    cmHexInput.value = hex;
    cmSwatches.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.hex === hex);
    });
  }

  presetColors.forEach((hex) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch-btn';
    b.dataset.hex = hex;
    b.style.background = hex;
    b.setAttribute('aria-label', hex);
    b.onclick = () => setCustomColor(hex);
    cmSwatches.appendChild(b);
  });

  cmHue.addEventListener('input', () => {
    setCustomColor(hslToHex(Number(cmHue.value)));
  });

  cmHexInput.addEventListener('input', () => {
    const val = cmHexInput.value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      selectedCustomColor = val.toLowerCase();
      cmSwatch.style.background = selectedCustomColor;
      cmSwatches.querySelectorAll('.swatch-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.hex === selectedCustomColor);
      });
    }
  });

  const classDefaults = { powder: 150, liquid: 95, gas: 10, solid: 200, critter: 110 };
  function syncCustomFormUI() {
    const cls = cmClass.value;
    cmViscosityWrap.hidden = cls !== 'liquid';
    cmCritterWrap.hidden = cls !== 'critter';
    cmPhaseWrap.hidden = !cmHasPhase.checked;
    cmDensityVal.textContent = cmDensity.value;
    cmViscosityVal.textContent = cmViscosity.value;
    cmSpeedVal.textContent = Number(cmSpeed.value).toFixed(2);
    cmHeatTolVal.textContent = `${cmHeatTol.value}°`;
    cmGlowVal.textContent = cmGlow.value;
  }

  cmClass.addEventListener('change', () => {
    cmDensity.value = String(classDefaults[cmClass.value] ?? 120);
    syncCustomFormUI();
  });
  cmDensity.addEventListener('input', syncCustomFormUI);
  cmViscosity.addEventListener('input', syncCustomFormUI);
  cmSpeed.addEventListener('input', syncCustomFormUI);
  cmHeatTol.addEventListener('input', syncCustomFormUI);
  cmGlow.addEventListener('input', syncCustomFormUI);
  cmHasPhase.addEventListener('change', syncCustomFormUI);

  let editingCustomId = null;

  function openCustomModal(existingDef = null) {
    cmError.textContent = '';
    if (existingDef) {
      editingCustomId = existingDef.id;
      customModalTitle.textContent = 'Edit Custom Material';
      cmSubmit.textContent = 'Save changes';
      cmDelete.hidden = false;
      cmName.value = existingDef.name;
      setCustomColor(existingDef.color);
      cmClass.value = existingDef.class;
      cmDensity.value = String(existingDef.density);
      cmViscosity.value = String(existingDef.viscosity || 4);
      cmThermal.value = existingDef.thermalConductivity >= 0.3 ? '0.45' : existingDef.thermalConductivity <= 0.05 ? '0.03' : '0.10';
      cmFlammable.checked = existingDef.flammability > 0;
      cmConductive.checked = existingDef.conductivity > 0;
      if (existingDef.class === 'critter') {
        cmHabitat.value = existingDef.habitat || 'land';
        cmDiet.value = existingDef.diet || 'herbivore';
        const t = decodeGenome(existingDef.genome ?? 0x1234);
        cmSpeed.value = String(t.speed);
        cmHeatTol.value = String(t.heatTolerance);
        cmGlow.value = String(t.glow);
      }
      const pc = existingDef.phaseChange;
      cmHasPhase.checked = Boolean(pc);
      if (pc) {
        if (pc.meltTemp !== undefined) {
          cmPhaseType.value = 'melt';
          cmPhaseTemp.value = String(pc.meltTemp);
          cmPhaseInto.value = pc.meltInto;
        } else if (pc.boilTemp !== undefined) {
          cmPhaseType.value = 'boil';
          cmPhaseTemp.value = String(pc.boilTemp);
          cmPhaseInto.value = pc.boilInto;
        } else if (pc.freezeTemp !== undefined) {
          cmPhaseType.value = 'freeze';
          cmPhaseTemp.value = String(pc.freezeTemp);
          cmPhaseInto.value = pc.freezeInto;
        }
      }
    } else {
      editingCustomId = null;
      customModalTitle.textContent = 'Create Custom Material';
      cmSubmit.textContent = 'Create material';
      cmDelete.hidden = true;
      cmName.value = '';
      setCustomColor(selectedCustomColor);
      cmFlammable.checked = false;
      cmConductive.checked = false;
      cmHasPhase.checked = false;
      cmHabitat.value = 'land';
      cmDiet.value = 'herbivore';
      cmSpeed.value = '1';
      cmHeatTol.value = '100';
      cmGlow.value = '2';
    }
    syncCustomFormUI();
    customModal.showModal();
    cmName.focus();
  }

  root.getElementById('custom').onclick = () => openCustomModal(null);

  const closeCustomModal = () => customModal.close();
  root.getElementById('cmClose').onclick = closeCustomModal;
  root.getElementById('cmCancel').onclick = closeCustomModal;
  customModal.addEventListener('click', (e) => {
    if (e.target === customModal) closeCustomModal();
  });

  cmDelete.onclick = () => {
    if (editingCustomId === null) return;
    const delDef = registry.get(editingCustomId);
    world.pushUndo();
    world.purgeMaterial(editingCustomId);
    if (delDef?.key && world.critters?.agents?.length) {
      world.critters.agents = world.critters.agents.filter((a) => a.species !== delDef.key);
    }
    if (delDef?.key) hybridEntityKeys.delete(delDef.key);
    registry.removeCustom(editingCustomId);
    const btn = root.querySelector(`.tools button[data-mat-id="${editingCustomId}"]`);
    btn?.remove();
    if (selected === editingCustomId) {
      root.querySelector('.tools button[data-m="sand"]')?.click();
    }
    renderFrame();
    closeCustomModal();
  };

  customForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const label = cmName.value.trim();
    if (!label) {
      cmError.textContent = 'Please enter a material name.';
      cmName.focus();
      return;
    }
    const hex = cmHexInput.value.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
      cmError.textContent = 'Please enter a valid 6-digit hex colour (e.g. #c080ff).';
      cmHexInput.focus();
      return;
    }
    let phaseChange = null;
    if (cmHasPhase.checked) {
      const temp = Number(cmPhaseTemp.value);
      if (!Number.isFinite(temp)) {
        cmError.textContent = 'Please enter a valid transition temperature.';
        return;
      }
      const into = cmPhaseInto.value;
      const type = cmPhaseType.value;
      if (type === 'melt') phaseChange = { meltTemp: temp, meltInto: into };
      else if (type === 'boil') phaseChange = { boilTemp: temp, boilInto: into };
      else phaseChange = { freezeTemp: temp, freezeInto: into };
    }
    try {
      const isCritter = cmClass.value === 'critter';
      const spec = {
        name: label,
        color: hex,
        class: cmClass.value,
        density: Number(cmDensity.value),
        viscosity: cmClass.value === 'liquid' ? Number(cmViscosity.value) : 0,
        thermalConductivity: Number(cmThermal.value),
        flammability: cmFlammable.checked ? 0.25 : 0,
        conductivity: cmConductive.checked ? 1 : 0,
        phaseChange,
        ...(isCritter
          ? {
              category: 'critters',
              habitat: cmHabitat.value,
              diet: cmDiet.value,
              genome: encodeGenome({
                speed: Number(cmSpeed.value),
                heatTolerance: Number(cmHeatTol.value),
                glow: Number(cmGlow.value),
              }),
            }
          : {}),
      };
      if (editingCustomId !== null) {
        const updated = registry.updateCustom(editingCustomId, spec);
        const btn = root.querySelector(`.tools button[data-mat-id="${editingCustomId}"]`);
        if (btn && updated) {
          btn.dataset.name = updated.name.toLowerCase();
          renderButtonLabel(btn, updated);
          if (selected === updated.id) {
            selectedLabelEl.textContent = `Selected: ${updated.name} · click or drag to place`;
            materialHintEl.textContent = describeMaterial(updated);
          }
        }
        renderFrame();
      } else {
        const def = registry.registerCustom(spec);
        const targetContainer = root.getElementById(def.class === 'critter' ? 'critters' : 'special');
        addToolButton(def, targetContainer, true);
      }
      filterPalette();
      closeCustomModal();
    } catch (err) {
      cmError.textContent = err.message;
    }
  });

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
      decodeWorldShareHash(world, window.location.hash.slice(3), (cm) =>
        addToolButton(cm, root.getElementById('special'), false)
      );
      syncPhysicsUI();
      syncLabBanner();
    } catch {
      // Ignore malformed share hash on startup.
    }
  }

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
