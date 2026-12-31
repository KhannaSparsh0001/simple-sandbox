import { EMPTY_ID } from '../materials/registry.js';

function hash2D(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ (x * y);
  h = (h ^ (h >> 13)) * 1274126177;
  return (h ^ (h >> 16)) & 255;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

const RENDERER_ID_CACHE = new WeakMap();

function getRendererIds(reg) {
  let cached = RENDERER_ID_CACHE.get(reg);
  if (cached) return cached;
  cached = {
    doorId: reg.idOf('door'),
    elecId: reg.idOf('electricity'),
    fireflyId: reg.idOf('firefly'),
    antId: reg.idOf('ant'),
    brickId: reg.idOf('brick'),
    woodId: reg.idOf('wood'),
    glassId: reg.idOf('glass'),
    steelId: reg.idOf('steel'),
    fireId: reg.idOf('fire'),
    plasmaId: reg.idOf('plasma'),
    lavaId: reg.idOf('lava'),
    waterId: reg.idOf('water'),
    acidId: reg.idOf('acid'),
    smokeId: reg.idOf('smoke'),
    steamId: reg.idOf('steam'),
    fogId: reg.idOf('fog'),
    toxicId: reg.idOf('toxic'),
    cloudId: reg.idOf('cloud'),
    conveyorId: reg.idOf('conveyor'),
    fanId: reg.idOf('fan'),
    pistonId: reg.idOf('piston'),
    switchId: reg.idOf('switch'),
    plateId: reg.idOf('pressure_plate'),
    sensorId: reg.idOf('sensor'),
    timerId: reg.idOf('timer'),
    lampId: reg.idOf('lamp'),
    notGateId: reg.idOf('not_gate'),
    andGateId: reg.idOf('and_gate'),
    delayId: reg.idOf('delay'),
    cpuId: reg.idOf('cpu'),
    neutronStarId: reg.idOf('neutronstar'),
    whiteDwarfId: reg.idOf('whitedwarf'),
    darkMatterId: reg.idOf('darkmatter'),
    qgpId: reg.idOf('qgp'),
    protonId: reg.idOf('proton'),
    electronId: reg.idOf('electron'),
    quarkId: reg.idOf('quark'),
    strangeId: reg.idOf('strangematter'),
    becId: reg.idOf('bec'),
    monopoleId: reg.idOf('monopole'),
    neutronId: reg.idOf('neutron'),
    crystalId: reg.idOf('crystal'),
    oobleckId: reg.idOf('oobleck'),
    antimatterId: reg.idOf('antimatter'),
    plantId: reg.idOf('plant'),
    leafId: reg.idOf('leaf'),
    glowFloraId: reg.idOf('glow_flora'),
    coralId: reg.idOf('coral'),
    blackbodyIds: new Set([
      reg.idOf('iron'), reg.idOf('stone'), reg.idOf('glass'),
      reg.idOf('metal'), reg.idOf('steel'), reg.idOf('copper'), reg.idOf('brick'),
    ]),
    grainIds: new Set([
      reg.idOf('dirt'), reg.idOf('gravel'), reg.idOf('stone'),
      reg.idOf('clay'), reg.idOf('concrete'), reg.idOf('snow'), reg.idOf('ash'),
      reg.idOf('salt'), reg.idOf('plant'), reg.idOf('leaf'), reg.idOf('seed'),
      reg.idOf('gunpowder'), reg.idOf('algae'), reg.idOf('vine'), reg.idOf('cactus'), reg.idOf('glow_flora'),
      reg.idOf('coral'), reg.idOf('slime_mold'),
    ]),
  };
  RENDERER_ID_CACHE.set(reg, cached);
  return cached;
}

export class Renderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.world = world;
    this.imgData = this.ctx.createImageData(world.width, world.height);
    this.overlayMode = 'material'; // 'material' | 'temperature' | 'density' | 'electric' | 'pressure' | 'fields'
    this.nightMode = false;
  }

  render(tick = 0, macro = null) {
    const w = this.world;
    const d = this.imgData.data;
    const reg = w.registry;
    const rgb = reg.colorRGB;
    const {
      doorId, elecId, fireflyId, antId, brickId, woodId, glassId, steelId,
      fireId, plasmaId, lavaId, waterId, acidId, smokeId, steamId, fogId, toxicId,
      cloudId, conveyorId, fanId, pistonId, switchId, plateId, sensorId, timerId,
      lampId, notGateId, andGateId, delayId, cpuId, neutronStarId, whiteDwarfId, darkMatterId, qgpId, protonId, electronId, quarkId, strangeId, becId, monopoleId,
      neutronId, crystalId, oobleckId, antimatterId, plantId, leafId, glowFloraId, coralId, blackbodyIds, grainIds,
    } = getRendererIds(reg);

    for (let y = 0; y < w.height; y++) {
      for (let x = 0; x < w.width; x++) {
        const i = w.idx(x, y);
        const m = w.grid[i];
        const p = i * 4;
        if (this.overlayMode === 'temperature' && m !== EMPTY_ID) {
          const t = Math.max(0, Math.min(1, (w.heat[i] + 20) / 420));
          d[p] = Math.round(35 + 220 * t);
          d[p + 1] = Math.round(90 + 80 * (1 - t));
          d[p + 2] = Math.round(220 - 190 * t);
        } else if (this.overlayMode === 'density' && m !== EMPTY_ID) {
          const density = reg.get(m)?.density ?? 100;
          const t = Math.max(0, Math.min(1, density / 320));
          d[p] = Math.round(45 + 205 * t);
          d[p + 1] = Math.round(180 - 95 * t);
          d[p + 2] = Math.round(230 - 180 * t);
        } else if (this.overlayMode === 'electric' && m !== EMPTY_ID) {
          const def = reg.get(m);
          if (m === elecId || (def?.conductivity > 0 && w.state[i] >= 4)) {
            d[p] = 250;
            d[p + 1] = 235;
            d[p + 2] = 95;
          } else if (def?.conductivity > 0) {
            d[p] = 75;
            d[p + 1] = 145;
            d[p + 2] = 195;
          } else {
            d[p] = 35;
            d[p + 1] = 42;
            d[p + 2] = 52;
          }
        } else if (this.overlayMode === 'pressure' && macro) {
          const c = macro.cellToChunk(x, y);
          const pr = macro.pressure[c];
          const t = Math.max(-1, Math.min(1, pr / 10));
          const cRgb = m * 3;
          const baseR = m === EMPTY_ID ? 11 : rgb[cRgb] * 0.45;
          const baseG = m === EMPTY_ID ? 14 : rgb[cRgb + 1] * 0.45;
          const baseB = m === EMPTY_ID ? 18 : rgb[cRgb + 2] * 0.45;
          d[p] = clampByte(baseR + (t > 0 ? 210 * t : 0));
          d[p + 1] = clampByte(baseG + Math.abs(t) * 45);
          d[p + 2] = clampByte(baseB + (t < 0 ? 215 * -t : 0));
        } else if (this.overlayMode === 'fields' && macro) {
          const c = macro.cellToChunk(x, y);
          const massT = Math.min(1, macro.mass[c] / 18000);
          const dmT = Math.min(1, (macro.dmMass?.[c] || 0) / 8000);
          const chgT = Math.min(1, Math.abs(macro.charge[c]) / 20);
          const cRgb = m * 3;
          const base = m === EMPTY_ID ? 10 : 40;
          if (m === darkMatterId) {
            d[p] = 168;
            d[p + 1] = 85;
            d[p + 2] = 247;
          } else {
            d[p] = clampByte((m === EMPTY_ID ? 11 : rgb[cRgb] * 0.35) + massT * 180 + dmT * 110);
            d[p + 1] = clampByte((m === EMPTY_ID ? 14 : rgb[cRgb + 1] * 0.35) + massT * 120 + chgT * 90 + dmT * 30);
            d[p + 2] = clampByte(base + chgT * 210 + dmT * 195);
          }
        } else if (m === darkMatterId) {
          // Invisible in Material view
          d[p] = rgb[0];
          d[p + 1] = rgb[1];
          d[p + 2] = rgb[2];
        } else if (m === lampId) {
          const lit = w.state[i] >= 4;
          d[p] = lit ? 255 : 72;
          d[p + 1] = lit ? 245 : 66;
          d[p + 2] = lit ? 165 : 45;
        } else if (m === cpuId) {
          const active = w.state[i] >= 4;
          const border = (x & 1) === 0 && (y & 1) === 0;
          d[p] = active ? 56 : border ? 38 : 24;
          d[p + 1] = active ? 189 : border ? 82 : 42;
          d[p + 2] = active ? 248 : border ? 120 : 64;
        } else if (m === neutronStarId) {
          const pulse = Math.sin(tick * 0.45) * 0.5 + 0.5;
          d[p] = clampByte(115 + 140 * pulse);
          d[p + 1] = clampByte(215 + 40 * pulse);
          d[p + 2] = 255;
        } else if (m === whiteDwarfId) {
          const twinkle = ((x * 7 + y * 13 + tick) & 7) === 0 ? 25 : 0;
          d[p] = clampByte(215 + twinkle);
          d[p + 1] = clampByte(238 + twinkle);
          d[p + 2] = 255;
        } else if (m !== EMPTY_ID && w.state[i] >= 4 && reg.get(m)?.conductivity > 0) {
          d[p] = 248;
          d[p + 1] = 232;
          d[p + 2] = 108;
        } else if (m === doorId && w.state[i] > 0) {
          d[p] = 32;
          d[p + 1] = 38;
          d[p + 2] = 48;
        } else if (m === fireflyId && (w.state[i] & 4)) {
          d[p] = 245;
          d[p + 1] = 255;
          d[p + 2] = 140;
        } else if (m === antId && (w.state[i] & 2)) {
          d[p] = 145;
          d[p + 1] = 190;
          d[p + 2] = 90;
        } else if (m === fireId) {
          const t = Math.min(1, w.life[i] / 36);
          d[p] = 255;
          d[p + 1] = clampByte(70 + 175 * t);
          d[p + 2] = clampByte(25 + 140 * Math.max(0, t - 0.55));
        } else if (m === neutronId) {
          d[p] = 175;
          d[p + 1] = 248;
          d[p + 2] = 255;
        } else if (m === antimatterId) {
          const pulse = 0.5 + 0.5 * Math.sin(tick * 0.5);
          d[p] = 255;
          d[p + 1] = clampByte(55 + 140 * pulse);
          d[p + 2] = clampByte(95 + 140 * pulse);
        } else if (m === qgpId) {
          const shimmer = 0.5 + 0.5 * Math.sin(tick * 0.7 + x * 0.4 + y * 0.3);
          d[p] = 255;
          d[p + 1] = clampByte(95 + 125 * shimmer);
          d[p + 2] = clampByte(150 + 85 * (1 - shimmer));
        } else if (m === protonId) {
          d[p] = 252;
          d[p + 1] = 110;
          d[p + 2] = 110;
        } else if (m === electronId) {
          d[p] = 56;
          d[p + 1] = 200;
          d[p + 2] = 255;
        } else if (m === quarkId) {
          const pulse = 0.5 + 0.5 * Math.sin(tick * 0.6 + x);
          d[p] = clampByte(175 + 65 * pulse);
          d[p + 1] = 115;
          d[p + 2] = 250;
        } else if (m === strangeId) {
          const pulse = 0.5 + 0.5 * Math.sin(tick * 0.4 + y);
          d[p] = 16;
          d[p + 1] = clampByte(165 + 65 * pulse);
          d[p + 2] = 129;
        } else if (m === becId) {
          d[p] = 165;
          d[p + 1] = 243;
          d[p + 2] = 252;
        } else if (m === monopoleId) {
          d[p] = 250;
          d[p + 1] = 180;
          d[p + 2] = 45;
        } else if (m === crystalId) {
          const facet = ((x * 5 + y * 3) & 3) * 18;
          d[p] = clampByte(85 + facet);
          d[p + 1] = clampByte(210 + (facet >> 1));
          d[p + 2] = 255;
        } else if (m === oobleckId) {
          const rigid = w.state[i] > 0 ? 25 : 0;
          d[p] = clampByte(235 + rigid);
          d[p + 1] = clampByte(195 + rigid);
          d[p + 2] = 254;
        } else if (m === plasmaId) {
          const t = Math.min(1, w.life[i] / 36);
          d[p] = clampByte(150 + 100 * t);
          d[p + 1] = clampByte(80 + 140 * t);
          d[p + 2] = 255;
        } else if (m === lavaId) {
          const pulse = 0.5 + 0.5 * Math.sin(x * 0.4 + y * 0.4 + tick * 0.15);
          d[p] = clampByte(185 + 70 * pulse);
          d[p + 1] = clampByte(50 + 115 * pulse);
          d[p + 2] = clampByte(18 + 30 * pulse);
        } else if (m === waterId || m === acidId) {
          const surface = y > 0 && w.grid[i - w.width] === EMPTY_ID ? 34 : 0;
          const shimmer = ((x + (tick >> 2)) & 7) === 0 ? 14 : 0;
          const c = m * 3;
          d[p] = clampByte(rgb[c] + surface + shimmer);
          d[p + 1] = clampByte(rgb[c + 1] + surface + shimmer);
          d[p + 2] = clampByte(rgb[c + 2] + surface + shimmer);
        } else if (m === cloudId) {
          const charged = w.state[i] > 8 ? 22 : 0;
          const puff = (((x * 3 + y * 5) & 3) - 1) * 6;
          d[p] = clampByte(200 + puff + charged);
          d[p + 1] = clampByte(212 + puff + charged);
          d[p + 2] = clampByte(226 + puff + (charged ? 10 : 0));
        } else if (m === smokeId || m === steamId || m === fogId || m === toxicId) {
          const c = m * 3;
          const fade = w.life[i] > 0 && w.life[i] < 20 ? w.life[i] / 20 : 1;
          d[p] = clampByte(11 + (rgb[c] - 11) * fade);
          d[p + 1] = clampByte(14 + (rgb[c + 1] - 14) * fade);
          d[p + 2] = clampByte(18 + (rgb[c + 2] - 18) * fade);
        } else if (m === conveyorId) {
          const left = (w.state[i] & 3) === 2;
          const phase = left ? (x + (tick >> 1)) : (x - (tick >> 1));
          const belt = (phase & 3) === 0;
          d[p] = belt ? 165 : 88;
          d[p + 1] = belt ? 180 : 98;
          d[p + 2] = belt ? 200 : 112;
        } else if (m === fanId) {
          const dir = w.state[i] & 3;
          const blade = (((dir & 1 ? x : y) + (tick >> 1)) & 1) === 0;
          d[p] = blade ? 160 : 90;
          d[p + 1] = blade ? 210 : 130;
          d[p + 2] = blade ? 230 : 150;
        } else if (m === pistonId) {
          const cap = (y & 1) === 0 || (w.state[i] & 4) !== 0;
          d[p] = cap ? 190 : 110;
          d[p + 1] = cap ? 210 : 125;
          d[p + 2] = cap ? 230 : 145;
        } else if (m === notGateId) {
          d[p] = 155;
          d[p + 1] = 107;
          d[p + 2] = 181;
        } else if (m === andGateId) {
          d[p] = 77;
          d[p + 1] = 148;
          d[p + 2] = 184;
        } else if (m === delayId) {
          const armed = w.state[i] === 1 && w.life[i] > 0;
          d[p] = armed ? 245 : 175;
          d[p + 1] = armed ? 185 : 115;
          d[p + 2] = armed ? 75 : 55;
        } else if (m === switchId || m === plateId || m === sensorId || m === timerId) {
          const active = (m === switchId ? (w.state[i] & 128) !== 0 : w.state[i] >= 4) || (m === timerId && tick % 20 < 4);
          if (((x + y) & 1) === 0) {
            d[p] = active ? 80 : 140;
            d[p + 1] = active ? 255 : 65;
            d[p + 2] = active ? 136 : 65;
          } else {
            d[p] = 62;
            d[p + 1] = 72;
            d[p + 2] = 86;
          }
        } else if (m === brickId) {
          const mortar = (y % 4 === 0) || ((x + ((y >> 2) & 1) * 4) % 8 === 0);
          if (mortar) {
            d[p] = 186;
            d[p + 1] = 178;
            d[p + 2] = 168;
          } else {
            const delta = ((hash2D(x, y) & 31) - 16);
            const c = m * 3;
            d[p] = clampByte(rgb[c] + delta);
            d[p + 1] = clampByte(rgb[c + 1] + delta);
            d[p + 2] = clampByte(rgb[c + 2] + delta);
          }
        } else if (m === woodId) {
          const delta = ((hash2D(x >> 2, y) & 31) - 16);
          const c = m * 3;
          d[p] = clampByte(rgb[c] + delta);
          d[p + 1] = clampByte(rgb[c + 1] + (delta >> 1));
          d[p + 2] = clampByte(rgb[c + 2] + (delta >> 1));
        } else if (m === glassId || m === steelId) {
          const sheen = ((x + y) % 11 === 0) ? 28 : 0;
          const c = m * 3;
          d[p] = clampByte(rgb[c] + sheen);
          d[p + 1] = clampByte(rgb[c + 1] + sheen);
          d[p + 2] = clampByte(rgb[c + 2] + sheen);
        } else if (m === coralId && w.state[i] === 1) {
          d[p] = 228;
          d[p + 1] = 226;
          d[p + 2] = 220;
        } else if (grainIds.has(m)) {
          const delta = ((hash2D(x, y) % 17) - 8);
          const c = m * 3;
          const lush = (m === plantId || m === leafId) && w.state[i] >= 4 ? 18 : 0;
          d[p] = clampByte(rgb[c] + delta);
          d[p + 1] = clampByte(rgb[c + 1] + delta + lush);
          d[p + 2] = clampByte(rgb[c + 2] + delta - (lush >> 1));
        } else {
          const c = m * 3;
          d[p] = rgb[c];
          d[p + 1] = rgb[c + 1];
          d[p + 2] = rgb[c + 2];
        }
        if (this.overlayMode === 'material' && m !== EMPTY_ID && w.heat[i] > 350 && blackbodyIds.has(m)) {
          const glow = Math.min(1, (w.heat[i] - 350) / 1350);
          const bbR = 255;
          const bbG = glow < 0.5 ? glow * 2 * 150 : 150 + (glow - 0.5) * 2 * 105;
          const bbB = glow < 0.65 ? 0 : ((glow - 0.65) / 0.35) * 245;
          const blend = Math.min(0.92, Math.sqrt(glow));
          d[p] = clampByte(d[p] * (1 - blend) + bbR * blend);
          d[p + 1] = clampByte(d[p + 1] * (1 - blend) + bbG * blend);
          d[p + 2] = clampByte(d[p + 2] * (1 - blend) + bbB * blend);
        }
        if (
          this.nightMode &&
          this.overlayMode === 'material' &&
          m !== EMPTY_ID &&
          m !== fireId &&
          m !== lavaId &&
          m !== plasmaId &&
          m !== elecId &&
          m !== glowFloraId &&
          !(m === lampId && w.state[i] >= 4) &&
          !(m === fireflyId && (w.state[i] & 4)) &&
          !(w.state[i] >= 4 && reg.get(m)?.conductivity > 0)
        ) {
          d[p] = (d[p] * 0.42) | 0;
          d[p + 1] = (d[p + 1] * 0.42) | 0;
          d[p + 2] = (d[p + 2] * 0.42) | 0;
        }
        d[p + 3] = 255;
      }
    }

    if (this.overlayMode === 'fields' && macro?.ripples?.length) {
      for (let ri = 0; ri < macro.ripples.length; ri++) {
        const rp = macro.ripples[ri];
        const fade = Math.max(0, 1 - rp.r / rp.maxR) * (rp.amp ?? 1);
        const rMin = Math.max(0, Math.floor(rp.r - 1.5));
        const rMax = Math.ceil(rp.r + 1.5);
        const x0 = Math.max(0, Math.floor(rp.x - rMax));
        const x1 = Math.min(w.width - 1, Math.ceil(rp.x + rMax));
        const y0 = Math.max(0, Math.floor(rp.y - rMax));
        const y1 = Math.min(w.height - 1, Math.ceil(rp.y + rMax));
        for (let yy = y0; yy <= y1; yy++) {
          for (let xx = x0; xx <= x1; xx++) {
            const dist = Math.hypot(xx - rp.x, yy - rp.y);
            if (dist >= rMin && Math.abs(dist - rp.r) <= 1.1) {
              const p = w.idx(xx, yy) * 4;
              d[p] = clampByte(d[p] + 135 * fade);
              d[p + 1] = clampByte(d[p + 1] + 95 * fade);
              d[p + 2] = clampByte(d[p + 2] + 225 * fade);
            }
          }
        }
      }
    }

    if (w.particles?.items?.length && (this.overlayMode === 'material' || this.overlayMode === 'fields')) {
      const items = w.particles.items;
      for (let pi = 0; pi < items.length; pi++) {
        const pt = items[pi];
        if (pt.kind === 'neutrino' && this.overlayMode !== 'fields') continue;
        const px = Math.round(pt.x);
        const py = Math.round(pt.y);
        if (!w.inside(px, py)) continue;
        const p = w.idx(px, py) * 4;
        if (pt.kind === 'neutrino') {
          d[p] = 90;
          d[p + 1] = 240;
          d[p + 2] = 210;
        } else {
          d[p] = 255;
          d[p + 1] = 245;
          d[p + 2] = 175;
        }
      }
    }

    if (this.overlayMode === 'material') {
      const boost = this.nightMode ? 1.5 : 1;
      for (let y = 1; y < w.height - 1; y++) {
        for (let x = 1; x < w.width - 1; x++) {
          const i = w.idx(x, y);
          const m = w.grid[i];
          if (m !== fireId && m !== lavaId && m !== plasmaId && m !== elecId && !(m === lampId && w.state[i] >= 4)) continue;
          const isCool = m === plasmaId || m === elecId;
          const isLamp = m === lampId;
          const gr = Math.round((isCool ? 14 : isLamp ? 24 : 26) * boost);
          const gg = Math.round((isCool ? 18 : isLamp ? 22 : 13) * boost);
          const gb = Math.round((isCool ? 28 : isLamp ? 10 : 4) * boost);
          const n1 = (i - 1) * 4;
          const n2 = (i + 1) * 4;
          const n3 = (i - w.width) * 4;
          const n4 = (i + w.width) * 4;
          d[n1] = clampByte(d[n1] + gr); d[n1 + 1] = clampByte(d[n1 + 1] + gg); d[n1 + 2] = clampByte(d[n1 + 2] + gb);
          d[n2] = clampByte(d[n2] + gr); d[n2 + 1] = clampByte(d[n2 + 1] + gg); d[n2 + 2] = clampByte(d[n2 + 2] + gb);
          d[n3] = clampByte(d[n3] + gr); d[n3 + 1] = clampByte(d[n3 + 1] + gg); d[n3 + 2] = clampByte(d[n3 + 2] + gb);
          d[n4] = clampByte(d[n4] + gr); d[n4 + 1] = clampByte(d[n4 + 1] + gg); d[n4 + 2] = clampByte(d[n4 + 2] + gb);
        }
      }
    }

    // Render continuous evolvable critter agents with genome-driven glow
    if (w.critters?.agents.length && this.overlayMode === 'material') {
      for (const a of w.critters.agents) {
        if (!a.alive) continue;
        const ax = Math.round(a.x);
        const ay = Math.round(a.y);
        if (!w.inside(ax, ay)) continue;
        const p = w.idx(ax, ay) * 4;
        const glow = ((a.genome >> 9) & 0x7) * 14;
        if (a.species === 'ant') {
          d[p] = clampByte(205 + glow); d[p + 1] = clampByte(88 + glow); d[p + 2] = clampByte(62 + (glow >> 1));
        } else if (a.species === 'fish') {
          d[p] = clampByte(242 + (glow >> 1)); d[p + 1] = clampByte(142 + glow); d[p + 2] = clampByte(64 + glow);
        } else if (a.species === 'firefly') {
          d[p] = clampByte(225 + glow); d[p + 1] = 255; d[p + 2] = clampByte(95 + glow);
        } else if (a.species === 'frog') {
          d[p] = clampByte(74 + (glow >> 1)); d[p + 1] = clampByte(222 + glow); d[p + 2] = clampByte(128 + glow);
        } else if (a.species === 'bee') {
          d[p] = clampByte(250); d[p + 1] = clampByte(204 + (glow >> 1)); d[p + 2] = clampByte(21 + glow);
        } else if (a.species === 'spider') {
          d[p] = clampByte(110 + (glow >> 1)); d[p + 1] = clampByte(120 + (glow >> 1)); d[p + 2] = clampByte(138 + glow);
        } else if (a.species === 'tardigrade') {
          d[p] = clampByte(167 + glow); d[p + 1] = clampByte(139 + glow); d[p + 2] = clampByte(250);
        } else {
          const cDef = reg.get(reg.idOf(a.species));
          if (cDef) {
            const c = cDef.id * 3;
            d[p] = clampByte(rgb[c] + glow); d[p + 1] = clampByte(rgb[c + 1] + glow); d[p + 2] = clampByte(rgb[c + 2] + glow);
          } else {
            d[p] = clampByte(218 + (glow >> 1)); d[p + 1] = clampByte(136 + glow); d[p + 2] = clampByte(153 + glow);
          }
        }
        d[p + 3] = 255;
      }
    }

    // True radial pixel-displacement gravitational lensing around compact attractors
    if (w.physics?.selfGravity && macro?.attractors?.length && this.overlayMode === 'material') {
      let hasHeavy = false;
      for (let a = 0; a < macro.attractors.length; a++) {
        const att = macro.attractors[a];
        if (att.mass >= 6000 && w.inside(att.x, att.y) && w.grid[w.idx(att.x, att.y)] !== 0) {
          hasHeavy = true;
          break;
        }
      }
      if (hasHeavy) {
        if (!this._lensSnap || this._lensSnap.length !== d.length) {
          this._lensSnap = new Uint8ClampedArray(d.length);
        }
        const snap = this._lensSnap;
        snap.set(d);
        for (let a = 0; a < macro.attractors.length; a++) {
        const att = macro.attractors[a];
        if (att.mass < 6000) continue;
        if (!w.inside(att.x, att.y) || w.grid[w.idx(att.x, att.y)] === 0) continue;
        const R = 12;
        for (let dy = -R; dy <= R; dy++) {
          for (let dx = -R; dx <= R; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 <= 4 || d2 > R * R) continue;
            const px = att.x + dx;
            const py = att.y + dy;
            if (!w.inside(px, py)) continue;
            const dist = Math.sqrt(d2);
            const pull = (R - dist) * 0.25;
            const sx = Math.round(px + (dx / dist) * pull);
            const sy = Math.round(py + (dy / dist) * pull);
            if (!w.inside(sx, sy)) continue;
            const dstP = w.idx(px, py) * 4;
            const srcP = w.idx(sx, sy) * 4;
            d[dstP] = clampByte(snap[srcP] + 8);
            d[dstP + 1] = clampByte(snap[srcP + 1] + 6);
            d[dstP + 2] = clampByte(snap[srcP + 2] + 18);
          }
        }
        }
      }
    }

    this.ctx.putImageData(this.imgData, 0, 0);

    // Draw subtle airflow velocity ticks in Pressure overlay mode
    if (this.overlayMode === 'pressure' && macro && this.ctx.beginPath) {
      this.ctx.save();
      this.ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      const half = macro.chunkSize >> 1;
      for (let cy = 0; cy < macro.chunksY; cy++) {
        for (let cx = 0; cx < macro.chunksX; cx++) {
          const c = cy * macro.chunksX + cx;
          const vx = macro.airVx[c];
          const vy = macro.airVy[c];
          const mag = Math.hypot(vx, vy);
          if (mag < 0.35) continue;
          const ox = cx * macro.chunkSize + half;
          const oy = cy * macro.chunkSize + half;
          const scale = Math.min(6, mag * 2) / mag;
          this.ctx.moveTo(ox, oy);
          this.ctx.lineTo(ox + vx * scale, oy + vy * scale);
        }
      }
      this.ctx.stroke();
      this.ctx.restore();
    }

    // Draw subtle gravitational halos for Black Holes and White Holes
    if (macro?.attractors?.length && this.overlayMode === 'material' && this.ctx.beginPath && this.ctx.arc) {
      this.ctx.save();
      for (let a = 0; a < macro.attractors.length; a++) {
        const att = macro.attractors[a];
        if (!w.inside(att.x, att.y) || w.grid[w.idx(att.x, att.y)] === 0) continue;
        if (att.mass >= 20000) {
          this.ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
          this.ctx.lineWidth = 1.5;
          this.ctx.beginPath();
          this.ctx.arc(att.x + 0.5, att.y + 0.5, 4.5, 0, Math.PI * 2);
          this.ctx.stroke();
          this.ctx.fillStyle = 'rgba(6, 4, 14, 0.88)';
          this.ctx.beginPath();
          this.ctx.arc(att.x + 0.5, att.y + 0.5, 2.2, 0, Math.PI * 2);
          this.ctx.fill();
        } else if (att.mass < 0) {
          this.ctx.strokeStyle = 'rgba(254, 240, 138, 0.32)';
          this.ctx.lineWidth = 2;
          this.ctx.beginPath();
          this.ctx.arc(att.x + 0.5, att.y + 0.5, 4.5, 0, Math.PI * 2);
          this.ctx.stroke();
          this.ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
          this.ctx.beginPath();
          this.ctx.arc(att.x + 0.5, att.y + 0.5, 1.8, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }
      this.ctx.restore();
    }

    // Draw visible laser beam segments (with mirror bounces and gravitational bending)
    if (w.laserBeams?.length && this.overlayMode === 'material' && this.ctx.beginPath) {
      this.ctx.save();
      this.ctx.lineCap = 'round';
      this.ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      this.ctx.lineWidth = 2.5;
      this.ctx.beginPath();
      for (const seg of w.laserBeams) {
        this.ctx.moveTo(seg.x0 + 0.5, seg.y0 + 0.5);
        this.ctx.lineTo(seg.x1 + 0.5, seg.y1 + 0.5);
      }
      this.ctx.stroke();

      this.ctx.strokeStyle = 'rgba(255, 190, 210, 0.92)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      for (const seg of w.laserBeams) {
        this.ctx.moveTo(seg.x0 + 0.5, seg.y0 + 0.5);
        this.ctx.lineTo(seg.x1 + 0.5, seg.y1 + 0.5);
      }
      this.ctx.stroke();
      this.ctx.restore();
    }
  }
}
