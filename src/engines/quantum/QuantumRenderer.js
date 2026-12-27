import { Q_KINDS, Q_TRAIL_LEN } from './ParticleStore.js';

const KIND_STYLE = {
  [Q_KINDS.ELECTRON]: { color: '#38bdf8', trail: 'rgba(56, 189, 248, 0.45)', r: 2.0 },
  [Q_KINDS.POSITRON]: { color: '#fb7185', trail: 'rgba(251, 113, 133, 0.45)', r: 2.0 },
  [Q_KINDS.PROTON]: { color: '#ef4444', trail: 'rgba(239, 68, 68, 0.45)', r: 2.8 },
  [Q_KINDS.NEUTRON]: { color: '#cbd5e1', trail: 'rgba(203, 213, 225, 0.35)', r: 2.6 },
  [Q_KINDS.PHOTON]: { color: '#facc15', trail: 'rgba(250, 204, 21, 0.45)', r: 1.6, dashed: true },
  [Q_KINDS.NEUTRINO]: { color: '#34d399', trail: 'rgba(52, 211, 153, 0.3)', r: 1.4, dashed: true },
  [Q_KINDS.QUARK]: { color: '#c084fc', trail: 'rgba(192, 132, 252, 0.45)', r: 2.2 },
  [Q_KINDS.MUON]: { color: '#f97316', trail: 'rgba(249, 115, 22, 0.45)', r: 2.2 },
};

/**
 * LHC-style detector & particle-track Canvas 2D renderer for QuantumEngine.
 */
export class QuantumRenderer {
  render(ctx, store, field, width = 330, height = 200, viewState = {}) {
    if (!ctx) return;
    const overlay = viewState.overlayMode || 'material';
    const nightMode = Boolean(viewState.nightMode);
    const showFields = overlay === 'fields' || overlay === 'electric' || overlay === 'pressure' || Boolean(viewState.showFields);

    ctx.fillStyle = nightMode ? '#04070d' : '#080d16';
    ctx.fillRect(0, 0, width, height);

    // Subtle detector grid
    if (ctx.beginPath && ctx.moveTo) {
      ctx.save();
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 33; x < width; x += 33) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 25; y < height; y += 25) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Signed E/B field overlay
    if (showFields && ctx.beginPath && ctx.moveTo) {
      ctx.save();
      const stepX = Math.max(4, (field.gx / 16) | 0);
      const stepY = Math.max(3, (field.gy / 10) | 0);
      const cellW = width / field.gx;
      const cellH = height / field.gy;
      for (let gy = 0; gy < field.gy; gy += stepY) {
        for (let gx = 0; gx < field.gx; gx += stepX) {
          const c = gy * field.gx + gx;
          const cx = (gx + 0.5) * cellW;
          const cy = (gy + 0.5) * cellH;
          const bz = field.Bz[c];
          if ((overlay === 'fields' || overlay === 'pressure') && Math.abs(bz) > 0.05) {
            ctx.fillStyle = bz > 0 ? 'rgba(56, 189, 248, 0.34)' : 'rgba(251, 113, 133, 0.34)';
            const sz = overlay === 'pressure' ? 5 : 3;
            ctx.fillRect(cx - sz * 0.5, cy - sz * 0.5, sz, sz);
          }
          const ex = field.Ex[c];
          const ey = field.Ey[c];
          const emag = Math.hypot(ex, ey);
          if ((overlay === 'fields' || overlay === 'electric') && emag > 0.05) {
            const sc = Math.min(8, emag * 6) / emag;
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + ex * sc, cy + ey * sc);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // Static collider / detector elements
    for (let k = 0; k < field.elements.length; k++) {
      const el = field.elements[k];
      if (el.type === 'detectorRing' && ctx.beginPath && ctx.arc) {
        ctx.save();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(el.x, el.y, el.r ?? 60, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if ((el.type === 'dipoleMagnet' || el.type === 'solenoidRing') && ctx.beginPath && ctx.arc) {
        ctx.save();
        ctx.strokeStyle = (el.bz ?? 1) >= 0 ? 'rgba(56, 189, 248, 0.4)' : 'rgba(251, 113, 133, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(el.x, el.y, el.r ?? 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (el.type === 'barrierWall') {
        const w = el.w ?? 6;
        const h = el.h ?? 80;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.fillRect(el.x - w * 0.5, el.y - h * 0.5, w, h);
      } else if (el.type === 'target') {
        const w = el.w ?? 10;
        const h = el.h ?? 24;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.fillRect(el.x - w * 0.5, el.y - h * 0.5, w, h);
      } else if (el.type === 'rfCavity' || el.type === 'parallelPlate') {
        const w = el.w ?? 20;
        const h = el.h ?? 20;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
        ctx.strokeRect(el.x - w * 0.5, el.y - h * 0.5, w, h);
      }
    }

    // Particle tracks
    if (ctx.beginPath && ctx.moveTo) {
      for (let i = 0; i < store.count; i++) {
        if (!store.alive[i]) continue;
        const cnt = store.trailCount[i];
        if (cnt < 2) continue;
        const st = KIND_STYLE[store.kind[i]] || KIND_STYLE[Q_KINDS.ELECTRON];
        const base = i * Q_TRAIL_LEN;
        const head = store.trailHead[i];
        const start = (head - cnt + Q_TRAIL_LEN) % Q_TRAIL_LEN;
        ctx.save();
        ctx.strokeStyle = st.trail;
        ctx.lineWidth = 1.25;
        if (st.dashed && ctx.setLineDash) ctx.setLineDash([2, 2]);
        ctx.beginPath();
        for (let t = 0; t < cnt; t++) {
          const slot = base + ((start + t) % Q_TRAIL_LEN);
          if (t === 0) ctx.moveTo(store.trailX[slot], store.trailY[slot]);
          else ctx.lineTo(store.trailX[slot], store.trailY[slot]);
        }
        ctx.lineTo(store.x[i], store.y[i]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Particles
    for (let i = 0; i < store.count; i++) {
      if (!store.alive[i]) continue;
      const st = KIND_STYLE[store.kind[i]] || KIND_STYLE[Q_KINDS.ELECTRON];
      let color = st.color;
      let r = st.r;
      if (overlay === 'temperature') {
        const ke = 0.5 * store.m[i] * (store.vx[i] * store.vx[i] + store.vy[i] * store.vy[i]) + (store.energyMeV[i] || 0);
        const norm = Math.min(1, ke / 12);
        color = norm < 0.35 ? '#38bdf8' : norm < 0.7 ? '#facc15' : '#fb7185';
      } else if (overlay === 'density') {
        color = store.m[i] >= 100 ? '#f97316' : store.m[i] >= 1 ? '#38bdf8' : '#64748b';
        r = store.m[i] >= 100 ? st.r * 1.35 : st.r;
      } else if (overlay === 'electric') {
        const q = store.q[i];
        color = q > 0 ? '#ef4444' : q < 0 ? '#38bdf8' : '#64748b';
      }
      ctx.fillStyle = color;
      if (ctx.beginPath && ctx.arc) {
        ctx.beginPath();
        ctx.arc(store.x[i], store.y[i], r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(store.x[i] - 1, store.y[i] - 1, 2, 2);
      }
    }

    // Interaction flashes
    for (let f = 0; f < store.flashes.length; f++) {
      const fl = store.flashes[f];
      const alpha = Math.max(0, fl.life / 16);
      ctx.strokeStyle = `rgba(250, 204, 21, ${alpha.toFixed(2)})`;
      if (ctx.beginPath && ctx.arc) {
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, fl.r * (1.4 - alpha * 0.4), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}
