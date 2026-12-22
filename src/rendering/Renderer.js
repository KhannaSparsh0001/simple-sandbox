import { EMPTY_ID } from '../materials/registry.js';

export class Renderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.world = world;
    this.imgData = this.ctx.createImageData(world.width, world.height);
    this.overlayMode = 'material'; // 'material' | 'temperature' | 'density' | 'electric'
  }

  render() {
    const w = this.world;
    const d = this.imgData.data;
    const rgb = w.registry.colorRGB;
    const doorId = w.registry.idOf('door');
    const elecId = w.registry.idOf('electricity');
    const fireflyId = w.registry.idOf('firefly');
    const antId = w.registry.idOf('ant');

    for (let i = 0; i < w.size; i++) {
      const m = w.grid[i];
      const p = i * 4;
      if (this.overlayMode === 'temperature' && m !== EMPTY_ID) {
        const t = Math.max(0, Math.min(1, (w.heat[i] + 20) / 420));
        d[p] = Math.round(35 + 220 * t);
        d[p + 1] = Math.round(90 + 80 * (1 - t));
        d[p + 2] = Math.round(220 - 190 * t);
      } else if (this.overlayMode === 'density' && m !== EMPTY_ID) {
        const density = w.registry.get(m)?.density ?? 100;
        const t = Math.max(0, Math.min(1, density / 320));
        d[p] = Math.round(45 + 205 * t);
        d[p + 1] = Math.round(180 - 95 * t);
        d[p + 2] = Math.round(230 - 180 * t);
      } else if (this.overlayMode === 'electric' && m !== EMPTY_ID) {
        const def = w.registry.get(m);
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
      } else if (m !== EMPTY_ID && w.state[i] >= 4 && w.registry.get(m)?.conductivity > 0) {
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
      } else {
        const c = m * 3;
        d[p] = rgb[c];
        d[p + 1] = rgb[c + 1];
        d[p + 2] = rgb[c + 2];
      }
      d[p + 3] = 255;
    }

    this.ctx.putImageData(this.imgData, 0, 0);
  }
}
