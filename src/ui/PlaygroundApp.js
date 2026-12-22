import { ERASER_ID } from '../materials/registry.js';
import { createDefaultRegistry } from '../materials/definitions.js';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, World } from '../core/World.js';
import { Simulation } from '../core/Simulation.js';
import { Renderer } from '../rendering/Renderer.js';
import { loadWorldData, serializeWorld } from '../persistence/worldStorage.js';

export function mountPlayground(root = document) {
  const canvas = root.getElementById('world');
  const previewCanvas = root.getElementById('preview');
  const previewCtx = previewCanvas.getContext('2d');
  const registry = createDefaultRegistry();
  const world = new World(registry, DEFAULT_WIDTH, DEFAULT_HEIGHT);
  const sim = new Simulation(world);
  const renderer = new Renderer(canvas, world);

  let paused = false;
  let hiddenPaused = false;
  let selected = registry.idOf('sand');
  let brush = 5;
  let speed = 2;
  let painting = false;
  let last = -1;
  let inspect = false;
  let shapeMode = 'circle'; // 'circle' | 'square' | 'line' | 'rect' | 'fill'
  let strokeStart = null;
  let hoverCell = null;
  let activeCategory = 'all';
  let rafId = 0;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let panning = false;
  let panStart = null;
  let spaceDown = false;

  const statusEl = root.getElementById('status');
  const selectedLabelEl = root.getElementById('selectedLabel');
  const modeEl = root.getElementById('mode');
  const inspectInfoEl = root.getElementById('inspectInfo');
  const materialHintEl = root.getElementById('materialHint');
  const canvasWrap = root.querySelector('.canvas-wrap');
  const canvasStage = root.getElementById('canvasStage');

  function applyTransform() {
    canvasStage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  }

  function renderPreview() {
    previewCtx.clearRect(0, 0, world.width, world.height);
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

    if (painting && strokeStart && shapeMode === 'rect') {
      const minX = Math.min(strokeStart.x, x);
      const maxX = Math.max(strokeStart.x, x);
      const minY = Math.min(strokeStart.y, y);
      const maxY = Math.max(strokeStart.y, y);
      previewCtx.fillStyle = 'rgba(143, 200, 255, 0.2)';
      previewCtx.fillRect(minX, minY, maxX - minX + 1, maxY - minY + 1);
      previewCtx.strokeStyle = 'rgba(143, 200, 255, 0.9)';
      previewCtx.lineWidth = 1;
      previewCtx.strokeRect(minX + 0.5, minY + 0.5, maxX - minX, maxY - minY);
      return;
    }

    if (shapeMode === 'fill' || inspect) {
      previewCtx.fillRect(x, y, 1, 1);
      return;
    }

    if (shapeMode === 'square') {
      const r = Math.max(1, brush);
      previewCtx.strokeStyle = 'rgba(143, 200, 255, 0.85)';
      previewCtx.lineWidth = 1;
      previewCtx.strokeRect(x - r + 0.5, y - r + 0.5, r * 2, r * 2);
      return;
    }

    // Default circle / line-start brush outline
    const r = Math.max(1, brush);
    previewCtx.strokeStyle = 'rgba(143, 200, 255, 0.85)';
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

  function updateStatus() {
    const count = world.countActiveCells();
    statusEl.textContent = `${paused ? 'Paused' : 'Running'} · ${count.toLocaleString()} cells · ${world.width}×${world.height}`;
  }

  function renderFrame() {
    renderer.render();
    updateStatus();
  }

  function loop() {
    if (!paused && !hiddenPaused) {
      for (let n = 0; n < speed; n++) sim.step();
    }
    renderFrame();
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
    if (key !== last) {
      world.paintBrush(p.x, p.y, selected, brush, shapeMode);
      last = key;
    }
  }

  function addToolButton(def, host, selectIt = false) {
    const b = document.createElement('button');
    b.dataset.m = def.key;
    b.dataset.name = def.name.toLowerCase();
    b.innerHTML = `<i class="swatch" style="background:${def.color}"></i>${def.name.replace(/[<>&"]/g, '')}`;
    if (def.key === 'sand') b.classList.add('active');
    b.addEventListener('mouseenter', () => {
      materialHintEl.textContent = describeMaterial(def);
    });
    b.addEventListener('click', () => {
      root.querySelectorAll('.tools button').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      selected = def.id;
      selectedLabelEl.textContent = `Selected: ${def.name} · click or drag to place`;
      materialHintEl.textContent = describeMaterial(def);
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
    painting = true;
    canvas.setPointerCapture(e.pointerId);
    last = -1;
    world.pushUndo();
    strokeStart = hoverCell;
    if (shapeMode === 'fill') {
      world.floodFill(strokeStart.x, strokeStart.y, selected);
      renderFrame();
      painting = false;
      strokeStart = null;
      renderPreview();
      return;
    }
    if (shapeMode !== 'line' && shapeMode !== 'rect') paint(e);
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
      if (shapeMode !== 'line' && shapeMode !== 'rect') {
        paint(e);
      } else if (strokeStart) {
        const label = shapeMode === 'rect' ? 'Rect' : 'Line';
        inspectInfoEl.textContent = `${label}: (${strokeStart.x}, ${strokeStart.y}) → (${hoverCell.x}, ${hoverCell.y})`;
      }
    } else if (inspect) {
      const i = world.idx(hoverCell.x, hoverCell.y);
      const def = registry.get(world.grid[i]);
      inspectInfoEl.textContent = `${def?.name || 'Empty'} · cell ${hoverCell.x}, ${hoverCell.y} · temperature ${world.heat[i].toFixed(1)}°`;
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
    speed = Number(e.target.value);
    root.getElementById('speedVal').textContent = `${speed}×`;
  });

  root.getElementById('pause').onclick = () => {
    paused = !paused;
    root.getElementById('pause').textContent = paused ? 'Resume' : 'Pause';
    modeEl.textContent = paused || hiddenPaused ? 'PAUSED' : 'RUNNING';
    updateStatus();
  };

  root.getElementById('step').onclick = () => {
    if (paused) {
      sim.step();
      renderFrame();
    }
  };

  root.getElementById('clear').onclick = () => {
    world.clear(true);
    renderFrame();
  };

  root.getElementById('reset').onclick = () => {
    world.clear(true);
    paused = false;
    root.getElementById('pause').textContent = 'Pause';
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

  root.getElementById('demo').onclick = () => {
    world.clear(true);
    const stoneId = registry.idOf('stone');
    const sandId = registry.idOf('sand');
    const waterId = registry.idOf('water');
    const woodId = registry.idOf('wood');
    const plantId = registry.idOf('plant');
    const fireId = registry.idOf('fire');
    const lavaId = registry.idOf('lava');

    for (let x = 0; x < world.width; x++) {
      world.setCell(x, world.height - 2, stoneId);
      world.setCell(x, world.height - 1, stoneId);
    }
    for (let x = 18; x < 100; x++) {
      for (let y = 145; y < 190; y++) {
        if (Math.random() < 0.7) world.setCell(x, y, sandId);
      }
    }
    for (let x = 145; x < 260; x++) {
      for (let y = 165; y < 195; y++) {
        if (Math.random() < 0.7) world.setCell(x, y, waterId);
      }
    }
    for (let x = 200; x < 230; x++) world.setCell(x, 164, woodId);
    for (let x = 40; x < 60; x++) world.setCell(x, 140, plantId);
    for (let x = 205; x < 225; x++) world.setCell(x, 163, fireId, 30);
    for (let x = 115; x < 145; x++) world.setCell(x, 190, lavaId);
    renderFrame();
  };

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

  root.getElementById('undo').onclick = () => {
    if (world.undo()) renderFrame();
  };

  root.getElementById('redo').onclick = () => {
    if (world.redo()) renderFrame();
  };

  root.getElementById('overlay').addEventListener('change', (e) => {
    renderer.overlayMode = e.target.value;
    renderFrame();
  });

  root.getElementById('inspect').onclick = (e) => {
    inspect = !inspect;
    e.target.textContent = 'Inspect: ' + (inspect ? 'on' : 'off');
    inspectInfoEl.textContent = inspect
      ? 'Move over a cell to inspect its material and temperature.'
      : 'Tip: pause to inspect a stable scene. Ctrl/Cmd+Z undo · Ctrl/Cmd+Y redo · Wheel zoom · Space+drag pan.';
  };

  root.getElementById('shape').addEventListener('change', (e) => {
    shapeMode = e.target.value;
    renderPreview();
  });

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
      renderFrame();
    } catch (err) {
      alert('Could not load world: ' + err.message);
    }
    e.target.value = '';
  };

  const customModal = root.getElementById('customModal');
  const customForm = root.getElementById('customForm');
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

  const classDefaults = { powder: 150, liquid: 95, gas: 10, solid: 200 };
  function syncCustomFormUI() {
    const cls = cmClass.value;
    cmViscosityWrap.hidden = cls !== 'liquid';
    cmPhaseWrap.hidden = !cmHasPhase.checked;
    cmDensityVal.textContent = cmDensity.value;
    cmViscosityVal.textContent = cmViscosity.value;
  }

  cmClass.addEventListener('change', () => {
    cmDensity.value = String(classDefaults[cmClass.value] ?? 120);
    syncCustomFormUI();
  });
  cmDensity.addEventListener('input', syncCustomFormUI);
  cmViscosity.addEventListener('input', syncCustomFormUI);
  cmHasPhase.addEventListener('change', syncCustomFormUI);

  root.getElementById('custom').onclick = () => {
    cmError.textContent = '';
    cmName.value = '';
    setCustomColor(selectedCustomColor);
    syncCustomFormUI();
    customModal.showModal();
    cmName.focus();
  };

  const closeCustomModal = () => customModal.close();
  root.getElementById('cmClose').onclick = closeCustomModal;
  root.getElementById('cmCancel').onclick = closeCustomModal;
  customModal.addEventListener('click', (e) => {
    if (e.target === customModal) closeCustomModal();
  });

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
      const def = registry.registerCustom({
        name: label,
        color: hex,
        class: cmClass.value,
        density: Number(cmDensity.value),
        viscosity: cmClass.value === 'liquid' ? Number(cmViscosity.value) : 0,
        thermalConductivity: Number(cmThermal.value),
        flammability: cmFlammable.checked ? 0.25 : 0,
        conductivity: cmConductive.checked ? 1 : 0,
        phaseChange,
      });
      addToolButton(def, root.getElementById('special'), true);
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
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey ? world.redo() : world.undo()) renderFrame();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      if (world.redo()) renderFrame();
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

  renderFrame();
  rafId = requestAnimationFrame(loop);

  return {
    world,
    sim,
    registry,
    destroy() {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    },
  };
}
