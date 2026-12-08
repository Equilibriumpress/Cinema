import type { ProductionRenderer, RenderContext } from '../../src/renderer/types';
import {
  clamp,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  mulberry32,
  seg,
  springPop,
} from '../../src/renderer/math';
import { BOARDROOM_CONFETTI, BOARDROOM_PALETTE, FLYING_STICKIES } from './scenes';

function drawPieEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  lookX: number,
  lookY: number,
  closed: boolean,
) {
  ctx.save();
  ctx.translate(x, y);
  if (closed) {
    ctx.strokeStyle = BOARDROOM_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 4, rx * 0.85, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.fillStyle = BOARDROOM_PALETTE.whiteGlove;
  ctx.strokeStyle = BOARDROOM_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const px = clamp(lookX, -1, 1) * rx * 0.34;
  const py = clamp(lookY, -1, 1) * ry * 0.32;
  ctx.fillStyle = BOARDROOM_PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, rx * 0.52, 0.35, Math.PI * 1.92);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShadowPuppet(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number) {
  // Morph between flapping bird (17.5..21.5s) and giant leaping fish (21.5..26.3s)
  const isFish = t >= 21.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(26, 27, 32, 0.78)';

  if (!isFish) {
    const flap = Math.sin(t * 14) * 34;
    ctx.rotate(Math.sin(t * 5) * 0.08);
    // Left & right cartoon shadow wings
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(-85, -80 - flap, -155, -18 - flap);
    ctx.quadraticCurveTo(-78, 35, 0, 26);
    ctx.quadraticCurveTo(78, 35, 155, -18 - flap);
    ctx.quadraticCurveTo(85, -80 - flap, 0, 12);
    ctx.closePath();
    ctx.fill();
    // Little bird head & beak
    ctx.beginPath();
    ctx.arc(0, -14, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -18);
    ctx.lineTo(48, -10);
    ctx.lineTo(20, -2);
    ctx.closePath();
    ctx.fill();
  } else {
    const wiggle = Math.sin(t * 15) * 18;
    ctx.rotate(Math.sin(t * 4) * 0.12);
    // Giant cartoon fish silhouette
    ctx.beginPath();
    ctx.ellipse(15, 0, 118, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Forked tail fin
    ctx.beginPath();
    ctx.moveTo(-88, 0);
    ctx.lineTo(-162, -62 + wiggle);
    ctx.lineTo(-132, 0);
    ctx.lineTo(-162, 62 + wiggle);
    ctx.closePath();
    ctx.fill();
    // Dorsal fin
    ctx.beginPath();
    ctx.moveTo(-18, -56);
    ctx.quadraticCurveTo(22, -108, 62, -52);
    ctx.closePath();
    ctx.fill();
    // Glowing eye cutout
    ctx.fillStyle = 'rgba(251, 243, 214, 0.85)';
    ctx.beginPath();
    ctx.arc(82, -14, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function createRenderer(): ProductionRenderer {
  return {
    adapterId: 'canvas2d',

    initialize() {
      // Pure Canvas 2D rubber-hose cel drawing
    },

    renderFrame(time: number, context: RenderContext) {
      const ctx = context.ctx2d || context.canvas.getContext('2d');
      if (!ctx) return;
      const s = context.width / 1080;

      ctx.save();
      ctx.scale(s, s);

      // Authentic 12fps cel registration weave
      const celFrame = Math.floor(time * 12);
      const celRand = mulberry32(celFrame * 409 + 19);
      ctx.translate((celRand() - 0.5) * 1.4, (celRand() - 0.5) * 1.4);

      // Act envelopes
      const isChartChaos = time >= 8.0 && time < 17.0;
      const shadowDim = easeInOutCubic(seg(time, 16.8, 17.8)) * (1 - easeInOutCubic(seg(time, 25.8, 26.8)));
      const stampU = springPop(seg(time, 26.8, 27.6), 7.2, 12.0);
      const bowU = easeInOutCubic(seg(time, 28.2, 30.2));

      // 1. Mid-Century Boardroom Wall & Wainscoting
      ctx.fillStyle = BOARDROOM_PALETTE.wallCream;
      ctx.fillRect(-10, -10, 1100, 1100);
      ctx.fillStyle = BOARDROOM_PALETTE.tealWall;
      ctx.fillRect(-10, 560, 1100, 260);
      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 560);
      ctx.lineTo(1080, 560);
      ctx.stroke();

      // Framed "CAT OF THE MONTH" plaque on upper-left wall
      ctx.fillStyle = '#EFE3C6';
      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.fillRect(68, 168, 152, 188);
      ctx.strokeRect(68, 168, 152, 188);
      ctx.fillStyle = BOARDROOM_PALETTE.ink;
      ctx.beginPath();
      ctx.arc(144, 245, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(116, 224); ctx.lineTo(110, 195); ctx.lineTo(136, 214); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(172, 224); ctx.lineTo(178, 195); ctx.lineTo(152, 214); ctx.fill();
      ctx.fillStyle = BOARDROOM_PALETTE.tieRed;
      ctx.fillRect(102, 308, 84, 16);
      ctx.fillStyle = BOARDROOM_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText('EMPLOYEE #1', 144, 344);

      // 2. Wooden Presentation Easel & Q3 Treat Budget Flipchart (Right-Center)
      const easelX = 560;
      const easelY = 205;
      const easelW = 420;
      const easelH = 445;

      // Tripod legs behind easel
      ctx.strokeStyle = BOARDROOM_PALETTE.easelWood;
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(easelX + 70, easelY + easelH);
      ctx.lineTo(easelX + 18, 760);
      ctx.moveTo(easelX + easelW - 70, easelY + easelH);
      ctx.lineTo(easelX + easelW - 18, 760);
      ctx.stroke();
      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Easel board shake during Act II chart whack
      const chartShake = isChartChaos ? Math.sin(time * 28) * 5 * (1 - seg(time, 12.5, 16.5)) : 0;
      ctx.save();
      ctx.translate(chartShake, 0);

      // Flipchart wooden backing + cream paper pad
      ctx.fillStyle = BOARDROOM_PALETTE.easelWood;
      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(easelX - 14, easelY - 14, easelW + 28, easelH + 28, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = BOARDROOM_PALETTE.easelPaper;
      ctx.fillRect(easelX, easelY, easelW, easelH);
      ctx.strokeRect(easelX, easelY, easelW, easelH);

      // Binder rings at top of pad
      for (let r = 0; r < 5; r++) {
        ctx.fillStyle = BOARDROOM_PALETTE.ink;
        ctx.beginPath();
        ctx.arc(easelX + 55 + r * 78, easelY + 4, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flipchart header & baseline grid
      ctx.fillStyle = BOARDROOM_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.font = '700 28px "Fraunces", Georgia, serif';
      ctx.fillText('Q3 TREAT BUDGET', easelX + easelW / 2, easelY + 62);

      ctx.strokeStyle = 'rgba(26,27,32,0.16)';
      ctx.lineWidth = 2;
      for (let row = 0; row < 4; row++) {
        const gy = easelY + 130 + row * 68;
        ctx.beginPath();
        ctx.moveTo(easelX + 34, gy);
        ctx.lineTo(easelX + easelW - 34, gy);
        ctx.stroke();
      }

      // Bar chart (Q1, Q2, and runaway Q3 red bar!)
      const chartBaseY = easelY + 372;
      const b1H = 84 * easeOutBack(seg(time, 1.4, 2.8));
      const b2H = 148 * easeOutBack(seg(time, 2.6, 4.2));
      // Q3 bar launches off the top of the easel in Act II!
      const launchU = seg(time, 8.6, 10.1);
      const settleU = seg(time, 14.5, 16.4);
      const springWobble = isChartChaos ? Math.sin((time - 9.2) * 16) * Math.exp(-(time - 9.2) * 0.45) * 42 : 0;
      const q3Base = 210 * easeOutBack(seg(time, 4.0, 5.8));
      const q3Rocket = easeOutBack(launchU, 1.9) * 290 * (1 - easeInOutCubic(settleU) * 0.58) + springWobble;
      const b3H = Math.max(0, q3Base + q3Rocket);

      const bars = [
        { x: easelX + 66, h: b1H, col: BOARDROOM_PALETTE.tealWall, lbl: 'Q1' },
        { x: easelX + 172, h: b2H, col: BOARDROOM_PALETTE.mugYellow, lbl: 'Q2' },
        { x: easelX + 278, h: b3H, col: BOARDROOM_PALETTE.tieRed, lbl: 'Q3!' },
      ];
      for (const b of bars) {
        if (b.h > 2) {
          ctx.fillStyle = b.col;
          ctx.strokeStyle = BOARDROOM_PALETTE.ink;
          ctx.lineWidth = 4.5;
          ctx.fillRect(b.x, chartBaseY - b.h, 74, b.h);
          ctx.strokeRect(b.x, chartBaseY - b.h, 74, b.h);
        }
        ctx.fillStyle = BOARDROOM_PALETTE.ink;
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillText(b.lbl, b.x + 37, chartBaseY + 34);
      }

      // Red arrow crown atop runaway Q3 bar
      if (b3H > 180) {
        const tipY = chartBaseY - b3H;
        ctx.fillStyle = BOARDROOM_PALETTE.tieRed;
        ctx.strokeStyle = BOARDROOM_PALETTE.ink;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(easelX + 315, tipY - 46);
        ctx.lineTo(easelX + 368, tipY + 4);
        ctx.lineTo(easelX + 262, tipY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Giant crimson "APPROVED!" rubber stamp slam in Act IV
      if (time >= 26.8) {
        ctx.save();
        ctx.translate(easelX + easelW / 2, easelY + 235);
        ctx.rotate(-0.18);
        const sc = lerp(2.2, 1.0, stampU);
        ctx.scale(sc, sc);
        ctx.globalAlpha = clamp(seg(time, 26.8, 27.15));
        ctx.fillStyle = 'rgba(251, 247, 236, 0.92)';
        ctx.strokeStyle = BOARDROOM_PALETTE.stampRed;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.roundRect(-168, -54, 336, 108, 12);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeRect(-154, -42, 308, 84);
        ctx.fillStyle = BOARDROOM_PALETTE.stampRed;
        ctx.font = '700 48px "Bricolage Grotesque", sans-serif';
        ctx.fillText('APPROVED!', 0, 17);
        ctx.restore();
      }

      ctx.restore(); // end easel shake

      // 3. Dimming & Golden Overhead Projector Beam + Shadow Puppets (Act III)
      if (shadowDim > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(18, 22, 30, ${(shadowDim * 0.48).toFixed(3)})`;
        ctx.fillRect(0, 0, 1080, 1080);

        // Golden light cone projecting onto easel screen
        const cone = ctx.createRadialGradient(easelX + 210, easelY + 220, 20, easelX + 210, easelY + 220, 250);
        cone.addColorStop(0, `rgba(252, 232, 168, ${(shadowDim * 0.85).toFixed(3)})`);
        cone.addColorStop(0.75, `rgba(244, 201, 107, ${(shadowDim * 0.55).toFixed(3)})`);
        cone.addColorStop(1, 'rgba(244, 201, 107, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.arc(easelX + 210, easelY + 220, 240, 0, Math.PI * 2);
        ctx.fill();

        // Diagonal projector beam rays from bottom-left
        ctx.fillStyle = `rgba(252, 232, 168, ${(shadowDim * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(120, 740);
        ctx.lineTo(easelX + 30, easelY + 40);
        ctx.lineTo(easelX + 390, easelY + 410);
        ctx.closePath();
        ctx.fill();

        // Giant playful rubber-hose shadow puppets inside the light circle!
        ctx.globalAlpha = shadowDim;
        drawShadowPuppet(ctx, time, easelX + 212, easelY + 226);
        ctx.restore();
      }

      // 4. BARNABY THE OFFICE CAT (Left-Center Presenter Pose!)
      const bounceFreq = isChartChaos ? 15 : shadowDim > 0.3 ? 11 : 5.4;
      const bounceAmp = isChartChaos ? 0.08 : shadowDim > 0.3 ? 0.065 : 0.048;
      const squash = 1 + Math.sin(time * bounceFreq) * bounceAmp;
      const stretch = 1 / squash;

      const catBaseX = lerp(320, 355, shadowDim) + (isChartChaos ? Math.sin(time * 8) * 14 : 0);
      const catBaseY = 735;

      // Expressive curling tail
      ctx.save();
      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      const tailWag = Math.sin(time * (isChartChaos ? 12 : 4.2)) * 52;
      ctx.beginPath();
      ctx.moveTo(catBaseX - 88, catBaseY - 45);
      ctx.bezierCurveTo(
        catBaseX - 195, catBaseY - 75 + tailWag * 0.4,
        catBaseX - 175, catBaseY - 210 + tailWag,
        catBaseX - 240, catBaseY - 220 - tailWag * 0.45,
      );
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(catBaseX, catBaseY);
      ctx.scale(squash, stretch);
      // Executive victory bow in Act IV
      ctx.rotate(bowU * 0.14);

      // Torso & white tuxedo chest
      ctx.fillStyle = BOARDROOM_PALETTE.ink;
      ctx.beginPath();
      ctx.ellipse(0, -108, 108, 128, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = BOARDROOM_PALETTE.whiteGlove;
      ctx.beginPath();
      ctx.ellipse(0, -84, 60, 84, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crimson office necktie
      ctx.fillStyle = BOARDROOM_PALETTE.tieRed;
      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, -158);
      ctx.lineTo(14, -158);
      ctx.lineTo(22, -62);
      ctx.lineTo(0, -40);
      ctx.lineTo(-22, -62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Head
      const headTilt = isChartChaos
        ? -0.14 + Math.sin(time * 12) * 0.08
        : shadowDim > 0.3
          ? Math.sin(time * 6) * 0.12
          : Math.sin(time * 2.4) * 0.05;
      ctx.save();
      ctx.translate(0, -256);
      ctx.rotate(headTilt);

      // Ears
      ctx.fillStyle = BOARDROOM_PALETTE.ink;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 34, -66);
        ctx.lineTo(side * 94, -156);
        ctx.lineTo(side * 104, -40);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#DF8A84';
        ctx.beginPath();
        ctx.moveTo(side * 50, -70);
        ctx.lineTo(side * 86, -130);
        ctx.lineTo(side * 90, -54);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = BOARDROOM_PALETTE.ink;
      }

      ctx.beginPath();
      ctx.ellipse(0, 0, 112, 94, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = BOARDROOM_PALETTE.whiteGlove;
      ctx.beginPath();
      ctx.ellipse(-34, 24, 50, 40, -0.15, 0, Math.PI * 2);
      ctx.ellipse(34, 24, 50, 40, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Pie-cut eyes looking toward easel / runaway bar / shadow puppets
      const blinkCycle = time % 3.4;
      const isBlink = blinkCycle > 3.25 && blinkCycle < 3.37;
      const lookX = isChartChaos ? 0.85 : shadowDim > 0.3 ? 0.9 : 0.55;
      const lookY = isChartChaos ? -0.85 : shadowDim > 0.3 ? -0.25 : -0.1;
      drawPieEye(ctx, -35, -18, 24, 33, lookX, lookY, isBlink || bowU > 0.7);
      drawPieEye(ctx, 35, -18, 24, 33, lookX, lookY, isBlink || bowU > 0.7);

      // Tiny gold reading spectacles during Act I & II pitch
      if (shadowDim < 0.5) {
        ctx.save();
        ctx.globalAlpha = 1 - shadowDim * 2;
        ctx.strokeStyle = '#C9963B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-35, -16, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(35, -16, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-5, -16);
        ctx.lineTo(5, -16);
        ctx.stroke();
        ctx.restore();
      }

      // Nose & expressive mouth
      ctx.fillStyle = BOARDROOM_PALETTE.tieRed;
      ctx.beginPath();
      ctx.ellipse(0, 14, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      if (isChartChaos && time > 8.7 && time < 13.5) {
        ctx.fillStyle = BOARDROOM_PALETTE.ink;
        ctx.beginPath();
        ctx.ellipse(0, 44, 15, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(-16, 26, 16, 0.15, Math.PI * 0.85); ctx.stroke();
        ctx.beginPath(); ctx.arc(16, 26, 16, 0.15, Math.PI * 0.85); ctx.stroke();
      }

      // Whiskers
      ctx.lineWidth = 3.5;
      for (const side of [-1, 1]) {
        for (const wy of [-2, 16, 34]) {
          ctx.beginPath();
          ctx.moveTo(side * 66, wy);
          ctx.lineTo(side * 142, wy + (wy - 16) * 0.4);
          ctx.stroke();
        }
      }
      ctx.restore(); // end head
      ctx.restore(); // end cat torso

      // 5. Rubber-Hose Presenter Arms & Wooden Pointer Stick
      const drawArm = (side: -1 | 1) => {
        const sx = catBaseX + side * 86;
        const sy = catBaseY - 122;
        let hx = side === -1 ? 215 : 495;
        let hy = side === -1 ? 680 : 540;

        if (shadowDim > 0.25) {
          // Both hands wiggle playfully in the projector light beam!
          const wiggle = Math.sin(time * 13 + (side === 1 ? 1.8 : 0));
          hx = (side === -1 ? 410 : 478) + wiggle * 24;
          hy = (side === -1 ? 510 : 470) + Math.cos(time * 11) * 26;
        } else if (side === 1) {
          if (isChartChaos) {
            const whack = Math.sin(seg(time, 8.1, 9.2) * Math.PI);
            hx = 505 + whack * 68;
            hy = 525 - whack * 135 + Math.sin(time * 14) * 14;
          } else if (bowU > 0.05) {
            hx = lerp(495, 515, bowU);
            hy = lerp(540, 495, bowU);
          } else {
            hx = 492 + Math.sin(time * 5.2) * 18;
            hy = 548 + Math.cos(time * 5.2) * 22;
          }
        } else if (bowU > 0.05) {
          hx = lerp(215, 290, bowU);
          hy = lerp(680, 625, bowU);
        }

        const cx = (sx + hx) / 2 + side * 56;
        const cy = Math.min(sy, hy) - 26;
        ctx.save();
        ctx.strokeStyle = BOARDROOM_PALETTE.ink;
        ctx.lineWidth = 24;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, hx, hy);
        ctx.stroke();

        // Wooden presentation pointer held in right glove (Acts I, II, IV)
        if (side === 1 && shadowDim < 0.35) {
          const tipX = isChartChaos ? 855 : 790;
          const tipY = isChartChaos ? 210 + Math.sin(time * 16) * 38 : 375 + Math.sin(time * 5.2) * 24;
          ctx.strokeStyle = BOARDROOM_PALETTE.ink;
          ctx.lineWidth = 11;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tipX, tipY); ctx.stroke();
          ctx.strokeStyle = '#D99B43';
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tipX, tipY); ctx.stroke();
        }

        ctx.fillStyle = BOARDROOM_PALETTE.whiteGlove;
        ctx.strokeStyle = BOARDROOM_PALETTE.ink;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 31, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawArm(-1);
      drawArm(1);

      // 6. Walnut Conference Table & Frosted Donut Plate Foreground
      ctx.fillStyle = BOARDROOM_PALETTE.deskTop;
      ctx.fillRect(0, 752, 1080, 74);
      ctx.fillStyle = BOARDROOM_PALETTE.deskFront;
      ctx.fillRect(0, 826, 1080, 270);
      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 752); ctx.lineTo(1080, 752);
      ctx.moveTo(0, 826); ctx.lineTo(1080, 826);
      ctx.stroke();

      // Vintage brass overhead projector on lower-left table
      ctx.fillStyle = '#3B4249';
      ctx.strokeStyle = BOARDROOM_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(44, 678, 126, 86, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shadowDim > 0.1 ? '#FFF4C4' : '#B5C4C0';
      ctx.beginPath();
      ctx.arc(158, 712, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Plate of boardroom donuts on lower-right table
      ctx.fillStyle = BOARDROOM_PALETTE.whiteGlove;
      ctx.beginPath();
      ctx.ellipse(872, 774, 92, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const [dx, dy, frost] of [[-26, -12, '#DF8A84'], [26, -10, '#E8B348'], [0, -32, '#DF8A84']] as const) {
        ctx.fillStyle = '#D19352';
        ctx.beginPath();
        ctx.ellipse(872 + dx, 770 + dy, 34, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = frost;
        ctx.beginPath();
        ctx.ellipse(872 + dx, 766 + dy, 28, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Flying Sticky Notes during Chart Catastrophe (Act II)
      if (time >= 8.5 && time <= 17.4) {
        for (const st of FLYING_STICKIES) {
          const age = time - (8.6 + st.startOffset);
          if (age < 0 || age > 2.1) continue;
          const u = age / 2.1;
          const nx = 840 + st.vx * u;
          const ny = 360 - Math.sin(u * Math.PI) * st.peakY + u * 210;
          ctx.save();
          ctx.translate(nx, ny);
          ctx.rotate(st.spin * u);
          ctx.globalAlpha = clamp((1 - u) * 1.5);
          ctx.fillStyle = st.color;
          ctx.strokeStyle = BOARDROOM_PALETTE.ink;
          ctx.lineWidth = 3;
          ctx.fillRect(-26, -26, 52, 52);
          ctx.strokeRect(-26, -26, 52, 52);
          ctx.restore();
        }
      }

      // 8. Celebratory Confetti Rain during Act IV Approval
      if (time >= 27.1) {
        const dt = time - 27.1;
        for (const c of BOARDROOM_CONFETTI) {
          const cy = ((dt * c.speed + c.phase * 70) % 1160) - 60;
          const cx = c.x0 + Math.sin(dt * 3.8 + c.phase) * c.swayAmp;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(dt * 4.5 + c.phase);
          ctx.fillStyle = c.color;
          ctx.strokeStyle = BOARDROOM_PALETTE.ink;
          ctx.lineWidth = 2;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.strokeRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }
      }

      // 9. Opening Series Episode Title Banner (0.4..5.2s)
      const openA = easeOutCubic(seg(time, 0.4, 1.2)) * (1 - easeOutCubic(seg(time, 4.2, 5.2)));
      if (openA > 0.01) {
        ctx.save();
        ctx.globalAlpha = openA;
        ctx.fillStyle = BOARDROOM_PALETTE.ink;
        ctx.textAlign = 'center';
        ctx.font = '700 54px "Fraunces", Georgia, serif';
        ctx.fillText('Boardroom Pitch', 540, 96);
        ctx.fillStyle = BOARDROOM_PALETTE.tieRed;
        ctx.font = '600 20px "JetBrains Mono", monospace';
        ctx.fillText('THE CAT AT WORK  ·  EPISODE 02', 540, 134);
        ctx.restore();
      }

      // 10. Classic 1930s Circular Iris-Out Finale (33.2..35.8s)
      const irisU = easeInOutCubic(seg(time, 33.2, 35.8));
      if (irisU > 0.005) {
        ctx.save();
        ctx.fillStyle = '#09090B';
        ctx.beginPath();
        ctx.rect(-20, -20, 1120, 1120);
        ctx.arc(460, 560, Math.max(0, lerp(840, 0, irisU)), 0, Math.PI * 2, true);
        ctx.fill('evenodd');
        ctx.restore();
      }

      ctx.restore();
    },

    resize() {},
    dispose() {},
  };
}
