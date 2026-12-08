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
import { HIGHLANDS_PALETTE, MOUNTAIN_LAYERS } from './scenes';

function createScreenprintOverlay(w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d')!;
  const rand = mulberry32(1934);

  // Subtle paper speckle & diagonal screenprint weave
  for (let i = 0; i < 4800; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,238,0.055)' : 'rgba(25,32,35,0.045)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(25,32,35,0.03)';
  ctx.lineWidth = 1;
  for (let d = -h; d < w + h; d += 9) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d - h * 0.4, h);
    ctx.stroke();
  }
  return cv;
}

function drawStagSilhouette(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = HIGHLANDS_PALETTE.inkBlack;

  // Body & proud neck
  ctx.beginPath();
  ctx.moveTo(-36, -32);
  ctx.quadraticCurveTo(-8, -42, 26, -34);
  ctx.lineTo(38, -62);
  ctx.lineTo(54, -68);
  ctx.lineTo(58, -62);
  ctx.lineTo(44, -52);
  ctx.lineTo(34, -22);
  ctx.lineTo(30, 0);
  ctx.lineTo(23, 0);
  ctx.lineTo(22, -20);
  ctx.lineTo(14, 0);
  ctx.lineTo(8, 0);
  ctx.lineTo(12, -20);
  ctx.lineTo(-16, -20);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-29, 0);
  ctx.lineTo(-26, -22);
  ctx.lineTo(-34, 0);
  ctx.lineTo(-40, 0);
  ctx.lineTo(-36, -32);
  ctx.closePath();
  ctx.fill();

  // Iconic branching antlers
  ctx.strokeStyle = HIGHLANDS_PALETTE.inkBlack;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(46, -65);
  ctx.quadraticCurveTo(38, -86, 26, -98);
  ctx.moveTo(39, -82);
  ctx.lineTo(46, -95);
  ctx.moveTo(33, -89);
  ctx.lineTo(20, -90);
  ctx.moveTo(49, -66);
  ctx.quadraticCurveTo(56, -86, 65, -96);
  ctx.moveTo(57, -83);
  ctx.lineTo(50, -94);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(): ProductionRenderer {
  let screenOverlay: HTMLCanvasElement | null = null;

  return {
    adapterId: 'canvas2d',

    initialize(context: RenderContext) {
      screenOverlay = createScreenprintOverlay(context.width, context.height);
    },

    renderFrame(time: number, context: RenderContext) {
      const ctx = context.ctx2d || context.canvas.getContext('2d');
      if (!ctx) return;
      const w = context.width;
      const h = context.height;
      if (!screenOverlay || screenOverlay.width !== w || screenOverlay.height !== h) {
        screenOverlay = createScreenprintOverlay(w, h);
      }

      // 1. Cream Poster Stock Background
      ctx.fillStyle = HIGHLANDS_PALETTE.stock;
      ctx.fillRect(0, 0, w, h);

      const border = Math.round(w * 0.055);
      const artX = border;
      const artY = border;
      const artW = w - border * 2;
      const artH = Math.round(h * 0.72);

      // Clip inside vintage travel poster inner frame
      ctx.save();
      ctx.beginPath();
      ctx.rect(artX, artY, artW, artH);
      ctx.clip();

      // 2. Act I: Ochre Sky Squeegee Wipe + Stylized Sunburst Rays
      const skyU = easeOutQuart(seg(time, 0.2, 2.8));
      const skyGrad = ctx.createLinearGradient(0, artY, 0, artY + artH * 0.65);
      skyGrad.addColorStop(0, HIGHLANDS_PALETTE.skyTop);
      skyGrad.addColorStop(0.55, HIGHLANDS_PALETTE.skyMid);
      skyGrad.addColorStop(1, HIGHLANDS_PALETTE.sunCream);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(artX, artY, artW, artH * skyU);

      // Art Deco radial sun beams
      const sunX = artX + artW * 0.5;
      const sunY = artY + artH * 0.34;
      const rayU = easeOutCubic(seg(time, 1.0, 4.2));
      if (rayU > 0.01) {
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(time * 0.015);
        ctx.fillStyle = 'rgba(247, 231, 184, 0.22)';
        for (let i = 0; i < 12; i++) {
          const a0 = (i / 12) * Math.PI * 2;
          const a1 = a0 + Math.PI / 24;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, artW * 0.9 * rayU, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Bold printed sun disc
        ctx.fillStyle = HIGHLANDS_PALETTE.sunCream;
        ctx.beginPath();
        ctx.arc(sunX, sunY, artW * 0.145 * rayU, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Layered Highland Mountain Plates with Silkscreen Registration Offset
      for (let i = 0; i < MOUNTAIN_LAYERS.length; i++) {
        const layer = MOUNTAIN_LAYERS[i];
        const mU = easeOutQuart(seg(time, layer.start, layer.start + 2.8));
        if (mU <= 0.01) continue;
        const driftX = (time - 15) * (i + 1) * 0.45;
        const dropY = (1 - mU) * artH * 0.14;

        ctx.save();
        ctx.translate(driftX * 0.3, dropY);
        // Subtle silkscreen registration offset highlight
        ctx.fillStyle = 'rgba(239, 231, 211, 0.35)';
        ctx.beginPath();
        layer.points.forEach(([px, py], idx) => {
          const x = artX + px * artW + 2.5;
          const y = artY + py * artH - 2.0;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.lineTo(artX + artW + 4, artY + artH);
        ctx.lineTo(artX - 4, artY + artH);
        ctx.closePath();
        ctx.fill();

        // Primary ink plate
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        layer.points.forEach(([px, py], idx) => {
          const x = artX + px * artW;
          const y = artY + py * artH;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.lineTo(artX + artW, artY + artH);
        ctx.lineTo(artX, artY + artH);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 4. Act II: Loch Shiel Water Bands & Glenfinnan Stone Viaduct
      const lochU = easeOutCubic(seg(time, 8.2, 11.8));
      const lochTopY = artY + artH * 0.68;
      if (lochU > 0.01) {
        ctx.fillStyle = HIGHLANDS_PALETTE.lochDeep;
        ctx.fillRect(artX, lochTopY, artW * lochU, artH * 0.32);

        // Stylized horizontal silkscreen water reflection bars
        ctx.fillStyle = HIGHLANDS_PALETTE.lochSheen;
        for (let r = 0; r < 11; r++) {
          const ry = lochTopY + 14 + r * 22;
          const barW = artW * (0.28 + 0.25 * Math.sin(r * 1.4 + time * 0.8)) * lochU;
          const bx = artX + artW * 0.5 - barW / 2 + Math.sin(time * 0.7 + r) * 14;
          ctx.fillRect(bx, ry, barW, 5);
        }
      }

      const viaductU = easeOutQuart(seg(time, 9.5, 16.5));
      const deckY = artY + artH * 0.585;
      if (viaductU > 0.01) {
        const archCount = 11;
        const spanW = artW / archCount;
        const pierH = artH * 0.145;

        ctx.save();
        // Clip sweep from left to right like an ink screen pass
        ctx.beginPath();
        ctx.rect(artX, deckY - 30, artW * viaductU, pierH + 60);
        ctx.clip();

        // Viaduct stone shadow pass
        ctx.fillStyle = HIGHLANDS_PALETTE.viaductShadow;
        ctx.fillRect(artX, deckY, artW, 18);

        // Viaduct stone face & 11 bold arches
        ctx.fillStyle = HIGHLANDS_PALETTE.viaductStone;
        ctx.fillRect(artX, deckY, artW, 14);
        for (let a = 0; a < archCount; a++) {
          const ax = artX + a * spanW;
          // Pier column
          ctx.fillStyle = HIGHLANDS_PALETTE.viaductStone;
          ctx.fillRect(ax - 7, deckY + 10, 14, pierH);
          ctx.fillStyle = HIGHLANDS_PALETTE.viaductShadow;
          ctx.fillRect(ax + 3, deckY + 10, 5, pierH);

          // Arch spandrel
          ctx.fillStyle = HIGHLANDS_PALETTE.viaductStone;
          ctx.beginPath();
          ctx.moveTo(ax, deckY + 12);
          ctx.lineTo(ax + spanW, deckY + 12);
          ctx.lineTo(ax + spanW, deckY + 42);
          ctx.arc(ax + spanW / 2, deckY + 42, spanW * 0.42, 0, Math.PI, true);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Act III: Jacobite Crimson Steam Express & Billowing Silkscreen Plumes
      const trainU = easeInOutCubic(seg(time, 16.8, 32.5));
      if (time > 16.2 && time < 34.5) {
        const trainX = lerp(artX - 420, artX + artW + 180, trainU);
        const trainY = deckY;

        // Billowing screenprinted cream steam clouds trailing behind funnel
        for (let p = 0; p < 16; p++) {
          const puffAge = ((time * 2.1 + p * 0.42) % 3.2) / 3.2;
          const px = trainX + 42 - puffAge * 290 - p * 8;
          const py = trainY - 46 - puffAge * 135 - Math.sin(puffAge * 5 + p) * 12;
          const pr = lerp(12, 48, puffAge);
          ctx.save();
          ctx.globalAlpha = clamp((1 - puffAge) * 0.92);
          ctx.fillStyle = HIGHLANDS_PALETTE.stock;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Locomotive + 4 vintage carriages
        ctx.save();
        // Boiler & cab
        ctx.fillStyle = HIGHLANDS_PALETTE.inkBlack;
        ctx.fillRect(trainX, trainY - 26, 62, 22);
        ctx.fillRect(trainX + 44, trainY - 40, 12, 16); // chimney
        ctx.fillStyle = HIGHLANDS_PALETTE.locoRed;
        ctx.fillRect(trainX - 24, trainY - 32, 28, 28); // cab
        ctx.fillStyle = HIGHLANDS_PALETTE.sunCream;
        ctx.fillRect(trainX - 18, trainY - 26, 12, 10); // cab window

        // 4 passenger coaches
        for (let c = 0; c < 4; c++) {
          const cx = trainX - 96 - c * 74;
          ctx.fillStyle = HIGHLANDS_PALETTE.locoRed;
          ctx.fillRect(cx, trainY - 28, 66, 24);
          ctx.fillStyle = HIGHLANDS_PALETTE.stock;
          ctx.fillRect(cx, trainY - 30, 66, 4); // roof
          for (let win = 0; win < 4; win++) {
            ctx.fillStyle = HIGHLANDS_PALETTE.sunCream;
            ctx.fillRect(cx + 7 + win * 14, trainY - 22, 9, 9);
          }
        }
        ctx.restore();
      }

      // 6. Act IV: Dark Peat Foreground Moorland & Highland Stag
      const ridgeU = easeOutQuart(seg(time, 25.0, 29.5));
      if (ridgeU > 0.01) {
        const lift = (1 - ridgeU) * artH * 0.22;
        ctx.save();
        ctx.translate(0, lift);
        ctx.fillStyle = HIGHLANDS_PALETTE.peatDark;
        ctx.beginPath();
        ctx.moveTo(artX, artY + artH);
        ctx.lineTo(artX, artY + artH * 0.80);
        ctx.quadraticCurveTo(artX + artW * 0.25, artY + artH * 0.72, artX + artW * 0.48, artY + artH * 0.87);
        ctx.quadraticCurveTo(artX + artW * 0.78, artY + artH * 0.94, artX + artW, artY + artH * 0.84);
        ctx.lineTo(artX + artW, artY + artH);
        ctx.closePath();
        ctx.fill();

        // Crowned Stag silhouetted against the bright loch sheen
        drawStagSilhouette(ctx, artX + artW * 0.23, artY + artH * 0.775, 1.15);
        ctx.restore();
      }

      ctx.restore(); // end inner poster frame clip

      // Crisp inner hairline framing rule around artwork
      ctx.strokeStyle = HIGHLANDS_PALETTE.inkBlack;
      ctx.lineWidth = 3;
      ctx.strokeRect(artX, artY, artW, artH);

      // 7. Bold Vintage Travel Poster Typography Placard
      const typeU = easeOutCubic(seg(time, 3.0, 5.5));
      const subU = easeOutCubic(seg(time, 28.5, 31.5));
      ctx.save();
      ctx.globalAlpha = clamp(typeU);
      ctx.textAlign = 'center';
      ctx.fillStyle = HIGHLANDS_PALETTE.inkBlack;

      const titleY = artY + artH + Math.round(h * 0.088);
      ctx.font = `700 ${Math.round(w * 0.068)}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText('THE SCOTTISH', w / 2, titleY);
      ctx.fillStyle = HIGHLANDS_PALETTE.locoRed;
      ctx.font = `700 ${Math.round(w * 0.082)}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText('HIGHLANDS', w / 2, titleY + Math.round(h * 0.068));

      // Rule lines & railway line subtitle
      const ruleY = titleY + Math.round(h * 0.095);
      ctx.strokeStyle = HIGHLANDS_PALETTE.inkBlack;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(artX, ruleY);
      ctx.lineTo(artX + artW, ruleY);
      ctx.stroke();

      ctx.globalAlpha = clamp(0.45 + 0.55 * subU);
      ctx.fillStyle = HIGHLANDS_PALETTE.peatDark;
      ctx.font = `500 ${Math.round(w * 0.022)}px "JetBrains Mono", monospace`;
      ctx.fillText('WEST HIGHLAND LINE  ·  GLENFINNAN & LOCH SHIEL', w / 2, ruleY + Math.round(h * 0.032));
      ctx.restore();

      // 8. Tactile Screenprint Halftone Texture Pass across whole poster
      ctx.drawImage(screenOverlay, 0, 0, w, h);
    },

    resize(width: number, height: number) {
      screenOverlay = createScreenprintOverlay(width, height);
    },

    dispose() {
      screenOverlay = null;
    },
  };
}
