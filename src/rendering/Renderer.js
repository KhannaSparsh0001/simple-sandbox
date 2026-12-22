import { EMPTY_ID } from '../materials/registry.js';

function hash2D(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ (x * y);
  h = (h ^ (h >> 13)) * 1274126177;
  return (h ^ (h >> 16)) & 255;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

export class Renderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.world = world;
    this.imgData = this.ctx.createImageData(world.width, world.height);
    this.overlayMode = 'material'; // 'material' | 'temperature' | 'density' | 'electric'
  }

  render(tick = 0) {
    const w = this.world;
    const d = this.imgData.data;
    const reg = w.registry;
    const rgb = reg.colorRGB;
    const doorId = reg.idOf('door');
    const elecId = reg.idOf('electricity');
    const fireflyId = reg.idOf('firefly');
    const antId = reg.idOf('ant');
    const brickId = reg.idOf('brick');
    const woodId = reg.idOf('wood');
    const glassId = reg.idOf('glass');
    const steelId = reg.idOf('steel');

    const grainIds = new Set([
      reg.idOf('sand'), reg.idOf('dirt'), reg.idOf('gravel'), reg.idOf('stone'),
      reg.idOf('clay'), reg.idOf('concrete'), reg.idOf('snow'), reg.idOf('ash'),
      reg.idOf('salt'), reg.idOf('plant'), reg.idOf('leaf'), reg.idOf('seed'),
      reg.idOf('gunpowder'), reg.idOf('algae'),
    ]);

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
        } else if (grainIds.has(m)) {
          const delta = ((hash2D(x, y) % 36) - 18);
          const c = m * 3;
          d[p] = clampByte(rgb[c] + delta);
          d[p + 1] = clampByte(rgb[c + 1] + delta);
          d[p + 2] = clampByte(rgb[c + 2] + delta);
        } else {
          const c = m * 3;
          d[p] = rgb[c];
          d[p + 1] = rgb[c + 1];
          d[p + 2] = rgb[c + 2];
        }
        d[p + 3] = 255;
      }
    }

    this.ctx.putImageData(this.imgData, 0, 0);
  }
}
