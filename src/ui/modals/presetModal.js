/**
 * Preset Browser Modal: category filter pills, search, Random launcher, and cards.
 */
export function initPresetModal({ root, PRESETS = [], getPresets = null, isSandbox = () => true, getLastPresetId, onSelectPreset }) {
  const presetBtn = root.getElementById('presetBtn');
  const presetModal = root.getElementById('presetModal');
  const presetSearch = root.getElementById('presetSearch');
  const presetGrid = root.getElementById('presetGrid');
  const presetCatTabs = root.getElementById('presetCatTabs');
  let activePresetCategory = 'all';

  const presetCategoryLabels = {
    biosphere: 'Biosphere',
    space: 'Space & Gravity',
    cosmos: 'Cosmos & Quantum',
    quantum: 'Quantum',
    circuits: 'Circuits & Logic',
    physics: 'Physics & Chem',
  };

  function currentPresets() {
    return typeof getPresets === 'function' ? getPresets() : PRESETS;
  }

  function renderPresetCards() {
    if (!presetGrid) return;
    const list = currentPresets();
    const sandboxMode = isSandbox();
    if (presetCatTabs) presetCatTabs.hidden = !sandboxMode;
    if (!sandboxMode) activePresetCategory = 'all';
    const q = (presetSearch?.value || '').trim().toLowerCase();
    const lastId = getLastPresetId();
    presetGrid.innerHTML = '';
    const filtered = list.filter((p) => {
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
      card.className = `preset-card${p.id === lastId ? ' is-active' : ''}`;
      card.innerHTML = `
        <div class="preset-card-head">
          <strong>${p.label}</strong>
          <span class="preset-badge">${presetCategoryLabels[p.category] || 'Scene'}</span>
        </div>
        <p>${p.description}</p>
      `;
      card.onclick = () => {
        onSelectPreset(p.id);
        presetModal?.close();
      };
      presetGrid.appendChild(card);
    }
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
      const list = currentPresets();
      const pick = list[Math.floor(Math.random() * list.length)];
      if (!pick) return;
      onSelectPreset(pick.id);
      presetModal.close();
    };
  }

  return { presetBtn };
}
