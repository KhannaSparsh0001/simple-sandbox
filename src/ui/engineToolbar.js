/**
 * Engine-specific toolbar visibility, tool filtering, and sidebar palette rendering.
 */

export function renderEnginePaletteUI({
  root,
  activeEngine,
  getSelectedId,
  setSelectedId,
  selectedLabelEl,
  materialHintEl,
}) {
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
  const curId = getSelectedId();
  container.innerHTML = '';
  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tool${item.id === curId ? ' active' : ''}`;
    btn.innerHTML = `<span class="swatch" style="background:${item.color}"></span><span>${item.name}</span>`;
    btn.onclick = () => {
      setSelectedId(item.id);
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

export function syncEngineToolbar({ root, engineId, shapeMode, setShapeMode }) {
  const isSandbox = engineId === 'sandbox';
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

  for (const id of ['rain', 'custom', 'splitBtn', 'workerBtn', 'undo', 'redo', 'stampSelect']) {
    const el = root.getElementById(id);
    if (el) el.hidden = !isSandbox;
  }
  const timelineBarEl = root.querySelector('.timeline-bar');
  if (timelineBarEl) timelineBarEl.hidden = !isSandbox;

  const shapeEl = root.getElementById('shape');
  if (shapeEl) {
    const allowed = isSandbox
      ? null
      : engineId === 'cosmos'
        ? new Set(['circle', 'throw', 'galaxy', 'label'])
        : new Set(['circle', 'throw', 'label']);
    for (const opt of shapeEl.options) {
      opt.hidden = allowed ? !allowed.has(opt.value) : false;
    }
    if (allowed && !allowed.has(shapeMode)) {
      setShapeMode('circle');
      shapeEl.value = 'circle';
    }
  }
}
