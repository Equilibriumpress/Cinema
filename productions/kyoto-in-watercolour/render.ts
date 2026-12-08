import type { ProductionRenderer, RenderContext } from '../../src/renderer/types';
import {
  clamp,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuart,
  lerp,
  mulberry32,
  seg,
} from '../../src/renderer/math';
import {
  KYOTO_PALETTE,
  LANTERNS,
  SAKURA_PETALS,
  SKY_BLOOMS,
  type WatercolorBloom,
} from './scenes';

function createPaperCanvas(w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = KYOTO_PALETTE.paper;
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(419);
  // Cold-press watercolor tooth texture
  for (let i = 0; i < 6500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 0.6 + rand() * 2.2;
    ctx.fillStyle = rand() > 0.48 ? 'rgba(130, 112, 88, 0.045)' : 'rgba(255, 252, 245, 0.08)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle deckle vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.2, w * 0.5, h * 0.5, h * 0.72);
  vig.addColorStop(0, 'rgba(244, 237, 224, 0)');
  vig.addColorStop(1, 'rgba(168, 150, 124, 0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  return cv;
}

function drawBloom(ctx: CanvasRenderingContext2D, bloom: WatercolorBloom, t: number, w: number, h: number) {
  const u = easeOutQuart(seg(t, bloom.start, bloom.start + bloom.dur));
  if (u <= 0.005) return;
  const cx = bloom.x * w;
  const cy = bloom.y * h;
  const r = bloom.maxR * w * u;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  const count = bloom.lobes.length;
  for (let i = 0; i <= count; i++) {
    const idx = i % count;
    const ang = (idx / count) * Math.PI * 2;
    const rad = r * bloom.lobes[idx];
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad * 0.78;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const prevIdx = (idx - 1 + count) % count;
      const prevAng = (prevIdx / count) * Math.PI * 2;
      const midAng = (prevAng + ang) / 2;
      const ctrlR = r * ((bloom.lobes[prevIdx] + bloom.lobes[idx]) * 0.52);
      ctx.quadraticCurveTo(Math.cos(midAng) * ctrlR, Math.sin(midAng) * ctrlR * 0.78, px, py);
    }
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.12);
  grad.addColorStop(0, bloom.color);
  grad.addColorStop(0.76, bloom.color);
  grad.addColorStop(1, 'rgba(244, 237, 224, 0)');
  ctx.globalAlpha = bloom.alpha * clamp(u * 1.3);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle wet pigment rim edge
  ctx.globalAlpha = bloom.alpha * 0.45 * u;
  ctx.strokeStyle = bloom.color;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

function drawInkStroke(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  progress: number,
  width: number,
  color = KYOTO_PALETTE.ink,
) {
  const u = clamp(progress);
  if (u <= 0.005) return;
  const ex = lerp(x1, x2, u);
  const ey = lerp(y1, y2, u);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(): ProductionRenderer {
  let paperCanvas: HTMLCanvasElement | null = null;
  let curW = 720;
  let curH = 1280;

  return {
    adapterId: 'canvas2d',

    initialize(context: RenderContext) {
      curW = context.width;
      curH = context.height;
      paperCanvas = createPaperCanvas(curW, curH);
    },

    renderFrame(time: number, context: RenderContext) {
      const ctx = context.ctx2d || context.canvas.getContext('2d');
      if (!ctx) return;
      const w = context.width;
      const h = context.height;
      if (!paperCanvas || paperCanvas.width !== w || paperCanvas.height !== h) {
        paperCanvas = createPaperCanvas(w, h);
      }

      // 1. Cold-press paper background
      ctx.drawImage(paperCanvas, 0, 0, w, h);

      // Gentle vertical camera breath (micro crane tilt)
      const camZoom = lerp(1.0, 1.055, easeInOutCubic(seg(time, 4, 34)));
      const camPanY = lerp(h * 0.025, -h * 0.018, easeInOutCubic(seg(time, 6, 32)));

      ctx.save();
      ctx.translate(w / 2, h / 2 + camPanY);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-w / 2, -h / 2);

      // 2. Act I: Wet-on-wet sky blooms & twilight wash
      for (const b of SKY_BLOOMS) {
        drawBloom(ctx, b, time, w, h);
      }

      // Soft warm sun disc bleeding into upper sky
      const sunU = easeOutCubic(seg(time, 3.0, 9.5));
      if (sunU > 0.01) {
        ctx.save();
        ctx.globalAlpha = 0.28 * sunU;
        const sunGrad = ctx.createRadialGradient(w * 0.68, h * 0.22, 4, w * 0.68, h * 0.22, w * 0.2 * sunU);
        sunGrad.addColorStop(0, '#E88A5A');
        sunGrad.addColorStop(0.65, '#E8B872');
        sunGrad.addColorStop(1, 'rgba(232,184,114,0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.22, w * 0.22 * sunU, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Layered Higashiyama misty ridges
      const ridge1U = easeOutCubic(seg(time, 3.5, 9.5));
      if (ridge1U > 0.01) {
        ctx.save();
        ctx.globalAlpha = 0.34 * ridge1U;
        ctx.fillStyle = KYOTO_PALETTE.mountainFar;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.56);
        ctx.bezierCurveTo(w * 0.22, h * 0.39, w * 0.42, h * 0.45, w * 0.65, h * 0.37);
        ctx.bezierCurveTo(w * 0.82, h * 0.33, w * 0.94, h * 0.41, w, h * 0.42);
        ctx.lineTo(w, h * 0.65);
        ctx.lineTo(0, h * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const ridge2U = easeOutCubic(seg(time, 5.2, 11.2));
      if (ridge2U > 0.01) {
        ctx.save();
        ctx.globalAlpha = 0.45 * ridge2U;
        ctx.fillStyle = KYOTO_PALETTE.mountainNear;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.58);
        ctx.bezierCurveTo(w * 0.28, h * 0.47, w * 0.58, h * 0.51, w, h * 0.44);
        ctx.lineTo(w, h * 0.68);
        ctx.lineTo(0, h * 0.68);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 3. Act II: Five-Story Yasaka Pagoda emerging in sumi ink & muted washes
      const pagodaCenter = w * 0.51;
      const pagodaBaseY = h * 0.56;
      const tierCount = 5;
      for (let tier = 0; tier < tierCount; tier++) {
        const tierU = easeOutCubic(seg(time, 8.8 + tier * 1.35, 11.8 + tier * 1.35));
        if (tierU <= 0.005) continue;
        const y = pagodaBaseY - tier * (h * 0.052);
        const halfW = w * (0.145 - tier * 0.018);
        const roofH = h * 0.028;

        ctx.save();
        // Soft slate-ink watercolor fill under the eaves
        ctx.globalAlpha = 0.72 * tierU;
        ctx.fillStyle = tier % 2 === 0 ? '#323A46' : '#3C4350';
        ctx.beginPath();
        ctx.moveTo(pagodaCenter - halfW * 0.65, y);
        ctx.lineTo(pagodaCenter + halfW * 0.65, y);
        ctx.lineTo(pagodaCenter + halfW * 0.65, y - h * 0.032);
        ctx.lineTo(pagodaCenter - halfW * 0.65, y - h * 0.032);
        ctx.closePath();
        ctx.fill();

        // Swept upturned pagoda roof silhouette
        ctx.fillStyle = '#242933';
        ctx.beginPath();
        ctx.moveTo(pagodaCenter - halfW * tierU, y - h * 0.022);
        ctx.quadraticCurveTo(pagodaCenter, y - roofH * 1.3, pagodaCenter + halfW * tierU, y - h * 0.022);
        ctx.lineTo(pagodaCenter + halfW * 0.78 * tierU, y - h * 0.01);
        ctx.lineTo(pagodaCenter - halfW * 0.78 * tierU, y - h * 0.01);
        ctx.closePath();
        ctx.fill();

        // Crisp sumi brush line along eave tips
        drawInkStroke(
          ctx,
          pagodaCenter - halfW * 1.04,
          y - h * 0.024,
          pagodaCenter + halfW * 1.04,
          y - h * 0.024,
          tierU,
          2.6,
        );
        ctx.restore();
      }

      // Pagoda Sorin bronze finial spire
      const spireU = easeOutCubic(seg(time, 15.2, 18.0));
      if (spireU > 0.01) {
        const spireBaseY = pagodaBaseY - tierCount * (h * 0.052) - h * 0.012;
        drawInkStroke(ctx, pagodaCenter, spireBaseY, pagodaCenter, spireBaseY - h * 0.075, spireU, 3.2);
        for (let ring = 0; ring < 5; ring++) {
          const ry = spireBaseY - h * (0.015 + ring * 0.01);
          drawInkStroke(ctx, pagodaCenter - 7, ry, pagodaCenter + 7, ry, clamp(spireU * 1.4 - ring * 0.15), 1.6);
        }
      }

      // 4. Flanking Kyoto Wooden Machiya Houses + Street Perspective
      const streetU = easeOutCubic(seg(time, 13.5, 21.5));
      if (streetU > 0.01) {
        // Cobblestone lane receding toward pagoda
        ctx.save();
        ctx.globalAlpha = 0.55 * streetU;
        const laneGrad = ctx.createLinearGradient(0, h * 0.58, 0, h);
        laneGrad.addColorStop(0, '#9B8F7E');
        laneGrad.addColorStop(0.55, '#766E67');
        laneGrad.addColorStop(1, '#585557');
        ctx.fillStyle = laneGrad;
        ctx.beginPath();
        ctx.moveTo(w * 0.37, h * 0.58);
        ctx.lineTo(w * 0.63, h * 0.58);
        ctx.lineTo(w * 0.96, h);
        ctx.lineTo(w * 0.04, h);
        ctx.closePath();
        ctx.fill();

        // Stone step horizontals
        for (let s = 0; s < 14; s++) {
          const p = s / 13;
          const sy = lerp(h * 0.6, h * 0.96, p * p);
          const lx = lerp(w * 0.36, w * 0.05, p * p);
          const rx = lerp(w * 0.64, w * 0.95, p * p);
          drawInkStroke(ctx, lx, sy, rx, sy, clamp(streetU * 1.3 - p * 0.3), 1.4, 'rgba(33,36,43,0.42)');
        }
        ctx.restore();

        // Left & Right traditional machiya facades & tiled eaves
        const drawMachiyaSide = (side: -1 | 1) => {
          const edgeX = side === -1 ? 0 : w;
          const innerTopX = side === -1 ? w * 0.36 : w * 0.64;
          const innerBotX = side === -1 ? w * 0.14 : w * 0.86;
          ctx.save();
          ctx.globalAlpha = 0.88 * streetU;
          ctx.fillStyle = KYOTO_PALETTE.woodDark;
          ctx.beginPath();
          ctx.moveTo(edgeX, h * 0.49);
          ctx.lineTo(innerTopX, h * 0.56);
          ctx.lineTo(innerBotX, h);
          ctx.lineTo(edgeX, h);
          ctx.closePath();
          ctx.fill();

          // Sloped dark ceramic tile roof overhang
          ctx.fillStyle = '#252932';
          ctx.beginPath();
          ctx.moveTo(edgeX, h * 0.45);
          ctx.lineTo(innerTopX + side * w * 0.03, h * 0.55);
          ctx.lineTo(innerTopX - side * w * 0.03, h * 0.58);
          ctx.lineTo(edgeX, h * 0.52);
          ctx.closePath();
          ctx.fill();

          // Warm wooden lattice shoji glow
          const shojiGlow = easeOutCubic(seg(time, 25.0, 34.0));
          ctx.fillStyle = shojiGlow > 0.05 ? `rgba(255, 206, 118, ${0.18 + 0.55 * shojiGlow})` : 'rgba(230, 214, 188, 0.22)';
          for (let k = 0; k < 3; k++) {
            const wy = h * (0.62 + k * 0.095);
            const wx = side === -1 ? w * (0.04 + k * 0.025) : w * (0.82 - k * 0.025);
            ctx.fillRect(wx, wy, w * 0.11, h * 0.055);
          }
          ctx.restore();
        };

        drawMachiyaSide(-1);
        drawMachiyaSide(1);
      }

      // 5. Act III: Vermilion Torii accent & Rainwater Ripples
      const toriiU = easeOutCubic(seg(time, 18.5, 23.0));
      if (toriiU > 0.01) {
        ctx.save();
        ctx.globalAlpha = 0.85 * toriiU;
        const tx = w * 0.34;
        const ty = h * 0.58;
        ctx.strokeStyle = KYOTO_PALETTE.vermilion;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        // Twin vermilion posts & curved kasagi lintel
        ctx.beginPath();
        ctx.moveTo(tx - 18, ty);
        ctx.lineTo(tx - 16, ty - 56 * toriiU);
        ctx.moveTo(tx + 18, ty);
        ctx.lineTo(tx + 16, ty - 56 * toriiU);
        ctx.moveTo(tx - 28 * toriiU, ty - 54);
        ctx.quadraticCurveTo(tx, ty - 48, tx + 28 * toriiU, ty - 54);
        ctx.moveTo(tx - 21 * toriiU, ty - 42);
        ctx.lineTo(tx + 21 * toriiU, ty - 42);
        ctx.stroke();
        ctx.restore();
      }

      // Drifting sakura petals (deterministic from timestamp)
      const petalAlpha = easeOutCubic(seg(time, 19.5, 23.5)) * (1 - easeOutCubic(seg(time, 38.0, 40.0)));
      if (petalAlpha > 0.01) {
        ctx.save();
        for (const p of SAKURA_PETALS) {
          const px = (((p.x0 + time * p.vx + Math.sin(time * 1.1 + p.phase) * 0.03) % 1.2) + 1.2) % 1.2 - 0.1;
          const py = (((p.y0 + time * p.vy) % 1.15) + 1.15) % 1.15 - 0.08;
          ctx.save();
          ctx.translate(px * w, py * h);
          ctx.rotate(p.phase + time * p.rotSpeed);
          ctx.globalAlpha = 0.78 * petalAlpha;
          ctx.fillStyle = KYOTO_PALETTE.sakura;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // Raindrop rings on wet foreground stone
      const rippleAlpha = easeOutCubic(seg(time, 22.0, 26.0));
      if (rippleAlpha > 0.01) {
        ctx.save();
        for (let r = 0; r < 6; r++) {
          const cycle = (time * 0.65 + r * 0.37) % 1;
          const rx = w * (0.28 + ((r * 0.19) % 0.45));
          const ry = h * (0.76 + ((r * 0.065) % 0.17));
          ctx.strokeStyle = `rgba(244, 237, 224, ${(1 - cycle) * 0.35 * rippleAlpha})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(rx, ry, 4 + cycle * 26, (4 + cycle * 26) * 0.32, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. Act IV: Twilight Indigo Wash & Glowing Paper Lanterns
      const duskU = easeInOutCubic(seg(time, 29.0, 36.5));
      if (duskU > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = `rgba(54, 68, 108, ${0.46 * duskU})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      for (const lan of LANTERNS) {
        const lanU = easeOutCubic(seg(time, 29.5 + lan.delay, 32.0 + lan.delay));
        if (lanU <= 0.01) continue;
        const lx = lan.x * w;
        const ly = lan.y * h;
        const sway = Math.sin(time * 1.8 + lan.delay * 3) * 3;
        ctx.save();
        const halo = ctx.createRadialGradient(lx + sway, ly, 4, lx + sway, ly, 58 * lanU);
        halo.addColorStop(0, `rgba(255, 209, 114, ${0.72 * lanU})`);
        halo.addColorStop(0.45, `rgba(235, 134, 62, ${0.28 * lanU})`);
        halo.addColorStop(1, 'rgba(235, 134, 62, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx + sway, ly, 58 * lanU, 0, Math.PI * 2);
        ctx.fill();

        // Paper chochin oval body
        ctx.fillStyle = '#FFE4A8';
        ctx.strokeStyle = KYOTO_PALETTE.vermilion;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(lx + sway, ly, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // 7. Opening Title & Closing Red Hanko Stamp (outside camera transform)
      const openTitleA = easeOutCubic(seg(time, 0.8, 2.0)) * (1 - easeOutCubic(seg(time, 6.2, 7.6)));
      if (openTitleA > 0.01) {
        ctx.save();
        ctx.globalAlpha = openTitleA;
        ctx.textAlign = 'center';
        ctx.fillStyle = KYOTO_PALETTE.ink;
        ctx.font = `600 ${Math.round(w * 0.072)}px "Fraunces", Georgia, serif`;
        ctx.fillText('Kyoto in Watercolour', w / 2, h * 0.13);
        ctx.fillStyle = '#6B5C4E';
        ctx.font = `500 ${Math.round(w * 0.025)}px "JetBrains Mono", monospace`;
        ctx.fillText('HIGASHIYAMA AFTER RAIN', w / 2, h * 0.168);
        ctx.restore();
      }

      // Red artist hanko stamp in closing seconds
      const stampU = easeOutCubic(seg(time, 34.0, 35.4));
      if (stampU > 0.01) {
        ctx.save();
        ctx.globalAlpha = 0.88 * stampU;
        const sx = w * 0.84;
        const sy = h * 0.89;
        const sz = Math.round(w * 0.075);
        ctx.fillStyle = KYOTO_PALETTE.vermilion;
        ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
        ctx.strokeStyle = KYOTO_PALETTE.paper;
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - sz / 2 + 4, sy - sz / 2 + 4, sz - 8, sz - 8);
        ctx.fillStyle = KYOTO_PALETTE.paper;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.round(sz * 0.44)}px "Fraunces", Georgia, serif`;
        ctx.fillText('京', sx, sy + 1);
        ctx.restore();
      }
    },

    resize(width: number, height: number) {
      curW = width;
      curH = height;
      paperCanvas = createPaperCanvas(curW, curH);
    },

    dispose() {
      paperCanvas = null;
    },
  };
}
