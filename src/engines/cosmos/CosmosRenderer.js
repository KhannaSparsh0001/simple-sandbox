import { BODY_KINDS, TRAIL_LEN } from './BodyStore.js';
import { tempToRGB } from './stellar.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Continuous Canvas 2D renderer for CosmosEngine with camera zoom/pan,
 * parallax starfield, orbit trails, radial glows, accretion rings, and body inspector.
 */
export class CosmosRenderer {
  constructor() {
    this.camX = 0;
    this.camY = 0;
    this.zoom = 1.3;
    this.selectedBody = -1;
    this.stars = this._buildStarfield(140);
  }

  _buildStarfield(count) {
    const rng = mulberry32(2026);
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        u: rng(),
        v: rng(),
        size: rng() < 0.15 ? 1.4 : 0.85,
        alpha: 0.25 + rng() * 0.55,
        depth: 0.08 + rng() * 0.18,
      });
    }
    return out;
  }

  worldToScreen(wx, wy, width, height) {
    return {
      sx: (wx - this.camX) * this.zoom + width * 0.5,
      sy: (wy - this.camY) * this.zoom + height * 0.5,
    };
  }

  screenToWorld(sx, sy, width, height) {
    return {
      wx: (sx - width * 0.5) / this.zoom + this.camX,
      wy: (sy - height * 0.5) / this.zoom + this.camY,
    };
  }

  pickBodyAt(store, wx, wy, maxDistWorld = 8) {
    let best = -1;
    let bestD2 = maxDistWorld * maxDistWorld;
    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      const dx = store.x[i] - wx;
      const dy = store.y[i] - wy;
      const r = Math.max(store.radius[i], maxDistWorld * 0.5);
      const d2 = dx * dx + dy * dy;
      if (d2 <= Math.max(bestD2, r * r) && d2 < bestD2 + r * r) {
        bestD2 = d2;
        best = i;
      }
    }
    return best;
  }

  render(ctx, store, width, height, viewState = {}) {
    if (!ctx) return;
    const overlay = viewState.overlayMode || 'material';
    const nightMode = Boolean(viewState.nightMode);
    const showDM = Boolean(viewState.showDarkMatter || overlay === 'fields');
    const showTrails = viewState.showTrails !== false;
    const showVectors = Boolean(viewState.showVectors || overlay === 'fields');
    const showHabitable = Boolean(viewState.showHabitableZones || overlay === 'temperature');

    ctx.fillStyle = '#05070e';
    ctx.fillRect(0, 0, width, height);

    // Parallax background starfield
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const px = (((s.u * width - this.camX * s.depth) % width) + width) % width;
      const py = (((s.v * height - this.camY * s.depth) % height) + height) % height;
      const a = nightMode ? s.alpha * 0.45 : s.alpha;
      ctx.fillStyle = `rgba(210, 225, 255, ${a.toFixed(2)})`;
      ctx.fillRect(px, py, s.size, s.size);
    }

    // Gravitational wave ripples
    if (store.ripples?.length && ctx.beginPath && ctx.arc) {
      ctx.save();
      for (let i = 0; i < store.ripples.length; i++) {
        const rp = store.ripples[i];
        const { sx, sy } = this.worldToScreen(rp.x, rp.y, width, height);
        const sr = rp.r * this.zoom;
        const alpha = Math.max(0, 1 - rp.r / rp.maxR) * 0.55;
        ctx.strokeStyle = `rgba(167, 139, 250, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Orbit trails
    if (showTrails && ctx.beginPath) {
      ctx.save();
      ctx.lineWidth = 1;
      for (let i = 0; i < store.count; i++) {
        if (!store.alive[i]) continue;
        const k = store.kind[i];
        if (k === BODY_KINDS.DUST || (k === BODY_KINDS.DARK_MATTER && !showDM)) continue;
        const cnt = store.trailCount[i];
        if (cnt < 2) continue;
        const base = i * TRAIL_LEN;
        const head = store.trailHead[i];
        const start = (head - cnt + TRAIL_LEN) % TRAIL_LEN;
        ctx.strokeStyle = k === BODY_KINDS.DARK_MATTER
          ? 'rgba(168, 85, 247, 0.28)'
          : k === BODY_KINDS.STAR
            ? 'rgba(255, 215, 130, 0.25)'
            : 'rgba(148, 195, 255, 0.28)';
        ctx.beginPath();
        for (let t = 0; t < cnt; t++) {
          const slot = base + ((start + t) % TRAIL_LEN);
          const { sx, sy } = this.worldToScreen(store.trailX[slot], store.trailY[slot], width, height);
          if (t === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        const cur = this.worldToScreen(store.x[i], store.y[i], width, height);
        ctx.lineTo(cur.sx, cur.sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Bodies
    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      const k = store.kind[i];
      if (k === BODY_KINDS.DARK_MATTER && !showDM) continue;

      const { sx, sy } = this.worldToScreen(store.x[i], store.y[i], width, height);
      const sr = Math.max(k === BODY_KINDS.DUST ? 0.9 : 1.4, store.radius[i] * this.zoom);
      if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

      if (k === BODY_KINDS.DARK_MATTER) {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
        if (ctx.beginPath && ctx.arc) {
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(2, sr * 1.4), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(sx - 1, sy - 1, 2, 2);
        }
        continue;
      }

      if (overlay === 'temperature') {
        const t = Math.max(0, store.temp[i] || 120);
        const norm = Math.min(1, Math.log10(Math.max(10, t)) / 4.6);
        const [tr, tg, tb] = norm < 0.35
          ? [56, 189, 248]
          : norm < 0.65
            ? [250, 204, 21]
            : [251, 113, 133];
        if (ctx.createRadialGradient && norm > 0.4) {
          const g = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 2.6);
          g.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, 0.8)`);
          g.addColorStop(1, `rgba(${tr}, ${tg}, ${tb}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sx, sy, sr * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgb(${tr}, ${tg}, ${tb})`;
      } else if (overlay === 'density') {
        const m = Math.max(0.05, store.mass[i]);
        const dNorm = Math.min(1, Math.log10(1 + m) / 3);
        const hue = Math.round(255 - dNorm * 235);
        ctx.fillStyle = `hsl(${hue}, 88%, ${Math.round(45 + dNorm * 25)}%)`;
      } else if (overlay === 'electric') {
        const isMag = k === BODY_KINDS.STAR || k === BODY_KINDS.NEUTRON_STAR || k === BODY_KINDS.WHITE_DWARF || k === BODY_KINDS.BLACK_HOLE;
        if (isMag && ctx.beginPath && ctx.arc) {
          ctx.strokeStyle = k === BODY_KINDS.BLACK_HOLE ? 'rgba(192, 132, 252, 0.7)' : 'rgba(56, 189, 248, 0.65)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(sx, sy, sr * 2.4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isMag ? '#38bdf8' : 'rgba(148, 163, 184, 0.55)';
      } else if (overlay === 'pressure') {
        if (store.mass[i] >= 10 && ctx.beginPath && ctx.arc) {
          const wellR = Math.min(48, Math.sqrt(store.mass[i]) * 1.4 * this.zoom);
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, wellR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = store.mass[i] >= 100 ? '#f97316' : store.mass[i] >= 10 ? '#facc15' : '#64748b';
      } else if (k === BODY_KINDS.STAR) {
        const [r, g, b] = tempToRGB(store.temp[i] || 5800);
        if (showHabitable && store.lum[i] > 0 && ctx.beginPath && ctx.arc) {
          const hzR = Math.sqrt(store.lum[i]) * 26 * this.zoom;
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
          ctx.lineWidth = Math.max(1, hzR * 0.12);
          ctx.beginPath();
          ctx.arc(sx, sy, hzR, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (ctx.createRadialGradient) {
          const grad = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 3.4);
          grad.addColorStop(0, `rgba(255, 255, 255, 0.95)`);
          grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.75)`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, sr * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      } else if (k === BODY_KINDS.BLACK_HOLE) {
        if (ctx.createRadialGradient) {
          const acc = ctx.createRadialGradient(sx, sy, sr * 0.9, sx, sy, sr * 3.2);
          acc.addColorStop(0, 'rgba(251, 146, 60, 0.85)');
          acc.addColorStop(0.45, 'rgba(167, 139, 250, 0.35)');
          acc.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = acc;
          ctx.beginPath();
          ctx.arc(sx, sy, sr * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#030308';
      } else if (k === BODY_KINDS.NEUTRON_STAR) {
        if (ctx.beginPath && ctx.moveTo) {
          const ang = store.tick * 0.18 + i;
          const jLen = sr * 5.5;
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sx - Math.cos(ang) * jLen, sy - Math.sin(ang) * jLen);
          ctx.lineTo(sx + Math.cos(ang) * jLen, sy + Math.sin(ang) * jLen);
          ctx.stroke();
        }
        ctx.fillStyle = '#7dd3fc';
      } else if (k === BODY_KINDS.WHITE_DWARF) {
        ctx.fillStyle = '#e0f2fe';
      } else if (k === BODY_KINDS.GAS_GIANT) {
        ctx.fillStyle = '#f59e0b';
      } else if (k === BODY_KINDS.PLANET) {
        ctx.fillStyle = '#60a5fa';
      } else if (k === BODY_KINDS.ASTEROID) {
        ctx.fillStyle = '#94a3b8';
      } else {
        ctx.fillStyle = store.temp[i] > 350 ? '#fb923c' : '#cbd5e1';
      }

      if (ctx.beginPath && ctx.arc) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        if (k === BODY_KINDS.BLACK_HOLE) {
          ctx.strokeStyle = 'rgba(216, 180, 254, 0.75)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else {
        ctx.fillRect(sx - sr * 0.5, sy - sr * 0.5, sr, sr);
      }

      if (showVectors && ctx.beginPath && ctx.moveTo) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + store.vx[i] * this.zoom * 2.5, sy + store.vy[i] * this.zoom * 2.5);
        ctx.stroke();
      }
    }

    // Selected body inspector reticle
    if (this.selectedBody >= 0 && this.selectedBody < store.count && store.alive[this.selectedBody] && ctx.beginPath && ctx.arc) {
      const i = this.selectedBody;
      const { sx, sy } = this.worldToScreen(store.x[i], store.y[i], width, height);
      const sr = Math.max(4, store.radius[i] * this.zoom + 4);
      ctx.save();
      ctx.strokeStyle = 'rgba(96, 220, 255, 0.9)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
