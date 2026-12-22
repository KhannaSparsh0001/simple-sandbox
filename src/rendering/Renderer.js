import { EMPTY_ID } from '../materials/registry.js';

export class Renderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.world = world;
    this.imgData = this.ctx.createImageData(world.width, world.height);
    this.overlay = false;
  }

  render() {
    const w = this.world;
    const d = this.imgData.data;
    const rgb = w.registry.colorRGB;

    for (let i = 0; i < w.size; i++) {
      const m = w.grid[i];
      const p = i * 4;
      if (this.overlay && m !== EMPTY_ID) {
        const t = Math.max(0, Math.min(1, (w.heat[i] + 20) / 420));
        d[p] = Math.round(35 + 220 * t);
        d[p + 1] = Math.round(90 + 80 * (1 - t));
        d[p + 2] = Math.round(220 - 190 * t);
      } else if (m !== EMPTY_ID && w.state[i] >= 4 && w.registry.get(m)?.conductivity > 0) {
        d[p] = 248;
        d[p + 1] = 232;
        d[p + 2] = 108;
      } else if (m === w.registry.idOf('door') && w.state[i] > 0) {
        d[p] = 32;
        d[p + 1] = 38;
        d[p + 2] = 48;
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
