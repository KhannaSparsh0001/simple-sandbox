import { decodeGenome, encodeGenome } from '../../entities/CritterAgent.js';

/**
 * Custom Material & Life Form Modal: create, edit, and delete user-defined materials & critters.
 */
export function initCustomModal({
  root,
  world,
  registry,
  hybridEntityKeys,
  getSelected,
  addToolButton,
  renderButtonLabel,
  filterPalette,
  renderFrame,
  selectedLabelEl,
  materialHintEl,
  describeMaterial,
}) {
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
    if (getSelected() === editingCustomId) {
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
          if (getSelected() === updated.id) {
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

  return { openCustomModal };
}
