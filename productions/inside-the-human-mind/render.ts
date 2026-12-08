import type { ProductionRenderer, RenderContext } from '../../src/renderer/types';
import {
  clamp,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  mulberry32,
  seg,
} from '../../src/renderer/math';
import { MIND_CHAPTERS, NEURAL_EDGES, NEURAL_NODES } from './scenes';

/** Draws a refined classical human side-profile silhouette facing left */
function traceProfilePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.beginPath();
  // Start at lower back neck/shoulder
  ctx.moveTo(cx + 150 * scale, cy + 290 * scale);
  // Back of shoulders & neck curve up to cranium
  ctx.bezierCurveTo(
    cx + 120 * scale, cy + 210 * scale,
    cx + 128 * scale, cy + 125 * scale,
    cx + 148 * scale, cy + 50 * scale,
  );
  // Back & crown of head
  ctx.bezierCurveTo(
    cx + 188 * scale, cy - 65 * scale,
    cx + 145 * scale, cy - 210 * scale,
    cx + 8 * scale, cy - 224 * scale,
  );
  // Forehead curve
  ctx.bezierCurveTo(
    cx - 95 * scale, cy - 228 * scale,
    cx - 142 * scale, cy - 165 * scale,
    cx - 140 * scale, cy - 95 * scale,
  );
  // Brow & bridge of nose
  ctx.bezierCurveTo(
    cx - 140 * scale, cy - 72 * scale,
    cx - 150 * scale, cy - 60 * scale,
    cx - 176 * scale, cy - 18 * scale,
  );
  // Tip of nose & philtrum
  ctx.quadraticCurveTo(cx - 186 * scale, cy - 2 * scale, cx - 156 * scale, cy + 8 * scale);
  // Upper lip
  ctx.quadraticCurveTo(cx - 164 * scale, cy + 26 * scale, cx - 152 * scale, cy + 36 * scale);
  // Lower lip & chin indentation
  ctx.quadraticCurveTo(cx - 162 * scale, cy + 52 * scale, cx - 145 * scale, cy + 68 * scale);
  // Chin & jawline
  ctx.bezierCurveTo(
    cx - 154 * scale, cy + 92 * scale,
    cx - 122 * scale, cy + 114 * scale,
    cx - 75 * scale, cy + 126 * scale,
  );
  // Throat down to front collarbone
  ctx.bezierCurveTo(
    cx - 64 * scale, cy + 172 * scale,
    cx - 86 * scale, cy + 230 * scale,
    cx - 140 * scale, cy + 290 * scale,
  );
  ctx.closePath();
}

export function createRenderer(): ProductionRenderer {
  let innerCanvas: HTMLCanvasElement | null = null;
  let innerCtx: CanvasRenderingContext2D | null = null;

  const ensureBuffer = (w: number, h: number) => {
    if (!innerCanvas || innerCanvas.width !== w || innerCanvas.height !== h) {
      innerCanvas = document.createElement('canvas');
      innerCanvas.width = w;
      innerCanvas.height = h;
      innerCtx = innerCanvas.getContext('2d');
    }
  };

  return {
    adapterId: 'canvas2d',

    initialize(context: RenderContext) {
      ensureBuffer(context.width, context.height);
    },

    renderFrame(time: number, context: RenderContext) {
      const ctx = context.ctx2d || context.canvas.getContext('2d');
      if (!ctx) return;
      const w = context.width;
      const h = context.height;
      ensureBuffer(w, h);
      if (!innerCtx || !innerCanvas) return;

      // 1. Deep Projection Obsidian Ground with Subtle Tungsten Radial Glow
      const bgGrad = ctx.createRadialGradient(w * 0.65, h * 0.48, 30, w * 0.65, h * 0.48, w * 0.72);
      bgGrad.addColorStop(0, '#161A24');
      bgGrad.addColorStop(0.55, '#0D0F14');
      bgGrad.addColorStop(1, '#08090C');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Hairline editorial margins
      ctx.strokeStyle = 'rgba(239, 236, 228, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88);

      // Compute chapter blend weights
      const wPerception = 1 - easeInOutCubic(seg(time, 9.8, 12.2));
      const wMemory = easeInOutCubic(seg(time, 9.8, 12.2)) * (1 - easeInOutCubic(seg(time, 20.8, 23.2)));
      const wImagination = easeInOutCubic(seg(time, 20.8, 23.2)) * (1 - easeInOutCubic(seg(time, 33.8, 36.2)));
      const wClarity = easeInOutCubic(seg(time, 33.8, 36.2));

      const profileScale = (h / 720) * lerp(1.0, 1.07, easeInOutCubic(seg(time, 0, 45)));
      const profileCx = w * 0.66;
      const profileCy = h * 0.54;

      // 2. Render Double-Exposure Interior Worlds into Isolated Offscreen Buffer
      innerCtx.clearRect(0, 0, w, h);
      innerCtx.save();
      innerCtx.fillStyle = '#141B29';
      innerCtx.fillRect(0, 0, w, h);

      // --- ACT I: PERCEPTION (Refracted Optical Wave Rings) ---
      if (wPerception > 0.01) {
        innerCtx.save();
        innerCtx.globalAlpha = wPerception;
        const pGrad = innerCtx.createLinearGradient(w * 0.45, 0, w * 0.9, h);
        pGrad.addColorStop(0, '#1C3346');
        pGrad.addColorStop(0.5, '#355E74');
        pGrad.addColorStop(1, '#D99B43');
        innerCtx.fillStyle = pGrad;
        innerCtx.fillRect(0, 0, w, h);

        for (let r = 0; r < 14; r++) {
          const rad = ((time * 42 + r * 34) % 480);
          const alpha = (1 - rad / 480) * 0.55;
          innerCtx.strokeStyle = `rgba(244, 236, 214, ${alpha})`;
          innerCtx.lineWidth = 1.6;
          innerCtx.beginPath();
          innerCtx.arc(profileCx - 95 * profileScale, profileCy - 40 * profileScale, rad, 0, Math.PI * 2);
          innerCtx.stroke();
        }
        innerCtx.restore();
      }

      // --- ACT II: MEMORY (Misty Forest Ridge & Ocean Tide Double Exposure) ---
      if (wMemory > 0.01) {
        innerCtx.save();
        innerCtx.globalAlpha = wMemory;
        const mGrad = innerCtx.createLinearGradient(0, h * 0.12, 0, h * 0.92);
        mGrad.addColorStop(0, '#C7D3DC');
        mGrad.addColorStop(0.42, '#5F7F92');
        mGrad.addColorStop(0.62, '#243A4A');
        mGrad.addColorStop(1, '#101822');
        innerCtx.fillStyle = mGrad;
        innerCtx.fillRect(0, 0, w, h);

        // Soft luminous moon / memory glow
        const moon = innerCtx.createRadialGradient(profileCx + 20, profileCy - 90, 5, profileCx + 20, profileCy - 90, 140);
        moon.addColorStop(0, 'rgba(255, 240, 206, 0.85)');
        moon.addColorStop(1, 'rgba(255, 240, 206, 0)');
        innerCtx.fillStyle = moon;
        innerCtx.beginPath();
        innerCtx.arc(profileCx + 20, profileCy - 90, 140, 0, Math.PI * 2);
        innerCtx.fill();

        // Layered drifting evergreen treeline inside silhouette
        const drift = (time - 11) * 10;
        innerCtx.fillStyle = '#182A36';
        innerCtx.beginPath();
        innerCtx.moveTo(w * 0.35, h);
        for (let x = w * 0.35; x <= w * 0.95; x += 14) {
          const spire = Math.abs(Math.sin((x + drift) * 0.045)) * 48 + Math.sin((x + drift) * 0.13) * 14;
          innerCtx.lineTo(x, h * 0.57 - spire);
        }
        innerCtx.lineTo(w * 0.95, h);
        innerCtx.closePath();
        innerCtx.fill();

        // Shimmering ocean tide lines across neck/lower frame
        innerCtx.strokeStyle = 'rgba(232, 224, 205, 0.35)';
        innerCtx.lineWidth = 1.8;
        for (let line = 0; line < 14; line++) {
          const ly = h * 0.62 + line * 16;
          const waveX = Math.sin(time * 1.4 + line * 0.7) * 24;
          innerCtx.beginPath();
          innerCtx.moveTo(profileCx - 160 + waveX, ly);
          innerCtx.lineTo(profileCx + 150 + waveX, ly);
          innerCtx.stroke();
        }
        innerCtx.restore();
      }

      // --- ACT III: IMAGINATION (Luminous Synaptic Constellation) ---
      if (wImagination > 0.01) {
        innerCtx.save();
        innerCtx.globalAlpha = wImagination;
        const iGrad = innerCtx.createRadialGradient(profileCx, profileCy - 40, 15, profileCx, profileCy, 340);
        iGrad.addColorStop(0, '#2A355A');
        iGrad.addColorStop(0.55, '#141B30');
        iGrad.addColorStop(1, '#0A0D18');
        innerCtx.fillStyle = iGrad;
        innerCtx.fillRect(0, 0, w, h);

        // Edges with traveling golden synaptic pulses
        for (let eIdx = 0; eIdx < NEURAL_EDGES.length; eIdx++) {
          const [aIdx, bIdx] = NEURAL_EDGES[eIdx];
          const a = NEURAL_NODES[aIdx];
          const b = NEURAL_NODES[bIdx];
          const ax = a.x * w + Math.sin(time * 0.7 + a.phase) * 9;
          const ay = a.y * h + Math.cos(time * 0.6 + a.phase) * 7;
          const bx = b.x * w + Math.sin(time * 0.7 + b.phase) * 9;
          const by = b.y * h + Math.cos(time * 0.6 + b.phase) * 7;

          innerCtx.strokeStyle = 'rgba(130, 180, 225, 0.25)';
          innerCtx.lineWidth = 1.1;
          innerCtx.beginPath();
          innerCtx.moveTo(ax, ay);
          innerCtx.lineTo(bx, by);
          innerCtx.stroke();

          // Golden spark traveling along synapse
          const sparkU = (time * 0.65 + eIdx * 0.19) % 1;
          const sx = lerp(ax, bx, sparkU);
          const sy = lerp(ay, by, sparkU);
          innerCtx.fillStyle = 'rgba(244, 192, 92, 0.85)';
          innerCtx.beginPath();
          innerCtx.arc(sx, sy, 2.2, 0, Math.PI * 2);
          innerCtx.fill();
        }

        // Glowing neural nodes
        for (const n of NEURAL_NODES) {
          const nx = n.x * w + Math.sin(time * 0.7 + n.phase) * 9;
          const ny = n.y * h + Math.cos(time * 0.6 + n.phase) * 7;
          const pulse = 0.65 + 0.35 * Math.sin(time * 2.5 + n.phase);
          const glow = innerCtx.createRadialGradient(nx, ny, 0.5, nx, ny, n.r * 5);
          glow.addColorStop(0, `rgba(255, 222, 138, ${0.9 * pulse})`);
          glow.addColorStop(1, 'rgba(229, 169, 59, 0)');
          innerCtx.fillStyle = glow;
          innerCtx.beginPath();
          innerCtx.arc(nx, ny, n.r * 5, 0, Math.PI * 2);
          innerCtx.fill();
        }
        innerCtx.restore();
      }

      // --- ACT IV: CLARITY (Warm Dawn Horizon) ---
      if (wClarity > 0.01) {
        innerCtx.save();
        innerCtx.globalAlpha = wClarity;
        const cGrad = innerCtx.createLinearGradient(0, h * 0.1, 0, h * 0.9);
        cGrad.addColorStop(0, '#1C283B');
        cGrad.addColorStop(0.50, '#E5A93B');
        cGrad.addColorStop(0.54, '#FFF2CC');
        cGrad.addColorStop(0.62, '#34475B');
        cGrad.addColorStop(1, '#101520');
        innerCtx.fillStyle = cGrad;
        innerCtx.fillRect(0, 0, w, h);

        // Serene horizon line
        innerCtx.fillStyle = 'rgba(255, 246, 218, 0.92)';
        innerCtx.fillRect(w * 0.35, h * 0.52, w * 0.6, 2.5);
        innerCtx.restore();
      }

      // Clip interior worlds cleanly to the anatomical profile silhouette
      innerCtx.globalCompositeOperation = 'destination-in';
      innerCtx.fillStyle = '#FFFFFF';
      traceProfilePath(innerCtx, profileCx, profileCy, profileScale);
      innerCtx.fill();
      innerCtx.restore();

      // 3. Draw Double-Exposure Ghost Rim + Masked Silhouette onto Main Canvas
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.strokeStyle = '#E5A93B';
      ctx.lineWidth = 1.5;
      traceProfilePath(ctx, profileCx - 12, profileCy - 6, profileScale * 1.015);
      ctx.stroke();
      ctx.restore();

      ctx.drawImage(innerCanvas, 0, 0, w, h);

      // Subtle rim highlight along profile contour
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 244, 240, 0.34)';
      ctx.lineWidth = 1.6;
      traceProfilePath(ctx, profileCx, profileCy, profileScale);
      ctx.stroke();
      ctx.restore();

      // Incoming sensory light beams during Perception act
      if (wPerception > 0.02) {
        ctx.save();
        ctx.globalAlpha = wPerception * 0.45;
        for (let b = 0; b < 5; b++) {
          const by = profileCy - 75 + b * 24;
          const beamGrad = ctx.createLinearGradient(w * 0.08, by, profileCx - 140 * profileScale, by);
          beamGrad.addColorStop(0, 'rgba(229, 169, 59, 0)');
          beamGrad.addColorStop(1, 'rgba(244, 224, 174, 0.72)');
          ctx.strokeStyle = beamGrad;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(w * 0.08, by + Math.sin(time * 1.4 + b) * 6);
          ctx.lineTo(profileCx - 140 * profileScale, by);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Left-Column Documentary Editorial Typography
      const activeChapter =
        MIND_CHAPTERS.find((c) => time >= c.start && time <= c.end) || MIND_CHAPTERS[MIND_CHAPTERS.length - 1];
      const chIn = easeOutCubic(seg(time, activeChapter.start, activeChapter.start + 0.9));
      const chOut = 1 - easeOutCubic(seg(time, activeChapter.end - 0.8, activeChapter.end));
      const chAlpha = clamp(chIn * chOut);

      ctx.save();
      const leftX = w * 0.08;
      // Persistent quiet top kicker
      ctx.fillStyle = 'rgba(244, 244, 240, 0.52)';
      ctx.font = `500 ${Math.round(h * 0.019)}px "JetBrains Mono", monospace`;
      ctx.fillText('INSIDE THE HUMAN MIND', leftX, h * 0.13);

      // Active chapter block
      ctx.globalAlpha = chAlpha;
      const slideY = (1 - chIn) * 14;
      ctx.fillStyle = '#E5A93B';
      ctx.font = `500 ${Math.round(h * 0.022)}px "JetBrains Mono", monospace`;
      ctx.fillText(`CHAPTER ${activeChapter.index}`, leftX, h * 0.42 + slideY);

      ctx.fillStyle = '#F4F4F0';
      ctx.font = `600 ${Math.round(h * 0.072)}px "Fraunces", Georgia, serif`;
      ctx.fillText(activeChapter.title, leftX, h * 0.51 + slideY);

      // Wrapped concise subtitle prose
      ctx.fillStyle = 'rgba(244, 244, 240, 0.78)';
      ctx.font = `400 ${Math.round(h * 0.025)}px "Plus Jakarta Sans", sans-serif`;
      const words = activeChapter.subtitle.split(' ');
      let line = '';
      let lineY = h * 0.575 + slideY;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > w * 0.36 && line) {
          ctx.fillText(line, leftX, lineY);
          line = word;
          lineY += h * 0.036;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, leftX, lineY);
      ctx.restore();

      // 5. Deterministic 12fps Subtle Celluloid Film Grain
      const grainBucket = Math.floor(time * 12);
      const rand = mulberry32(grainBucket * 977 + 13);
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      for (let g = 0; g < 220; g++) {
        ctx.fillRect(rand() * w, rand() * h, 1.5, 1.5);
      }
      ctx.restore();
    },

    resize(width: number, height: number) {
      ensureBuffer(width, height);
    },

    dispose() {
      innerCanvas = null;
      innerCtx = null;
    },
  };
}
