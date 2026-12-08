import type { ProductionRenderer, RenderContext } from '../../src/renderer/types';
import {
  clamp,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  mulberry32,
  seg,
} from '../../src/renderer/math';
import { CAT_PALETTE, FLYING_MEMOS } from './scenes';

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
    ctx.strokeStyle = CAT_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 4, rx * 0.85, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // White sclera
  ctx.fillStyle = CAT_PALETTE.whiteGlove;
  ctx.strokeStyle = CAT_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Classic 1930s pie-cut pupil
  const px = clamp(lookX, -1, 1) * rx * 0.34;
  const py = clamp(lookY, -1, 1) * ry * 0.32;
  ctx.fillStyle = CAT_PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, rx * 0.52, 0.35, Math.PI * 1.92);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createRenderer(): ProductionRenderer {
  return {
    adapterId: 'canvas2d',

    initialize() {
      // Pure vector cel drawing; zero external allocations needed
    },

    renderFrame(time: number, context: RenderContext) {
      const ctx = context.ctx2d || context.canvas.getContext('2d');
      if (!ctx) return;
      const w = context.width;
      const h = context.height;
      const s = w / 1080;

      ctx.save();
      ctx.scale(s, s);

      // Subtle 12fps hand-inked vintage film weave (1px)
      const celFrame = Math.floor(time * 12);
      const celRand = mulberry32(celFrame * 313 + 7);
      const jx = (celRand() - 0.5) * 1.4;
      const jy = (celRand() - 0.5) * 1.4;
      ctx.translate(jx, jy);

      // 1. Mid-Century Office Wall & Wainscoting Background
      ctx.fillStyle = CAT_PALETTE.wallCream;
      ctx.fillRect(-10, -10, 1100, 1100);
      ctx.fillStyle = CAT_PALETTE.tealWall;
      ctx.fillRect(-10, 520, 1100, 300);
      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.lineTo(1080, 520);
      ctx.stroke();

      // Sunlit Office Window on Left Wall
      ctx.fillStyle = '#DAE8E5';
      ctx.fillRect(82, 130, 210, 290);
      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.strokeRect(82, 130, 210, 290);
      ctx.beginPath();
      ctx.moveTo(187, 130);
      ctx.lineTo(187, 420);
      ctx.moveTo(82, 275);
      ctx.lineTo(292, 275);
      ctx.stroke();

      // Vintage Office Wall Clock (progresses from 9:00 AM -> 5:00 PM across the film!)
      const clockX = 875;
      const clockY = 215;
      const clockHour = lerp(9, 17, easeInOutCubic(seg(time, 0, 30)));
      const minuteAngle = (clockHour % 1) * Math.PI * 2 - Math.PI / 2;
      const hourAngle = ((clockHour % 12) / 12) * Math.PI * 2 - Math.PI / 2;

      ctx.fillStyle = CAT_PALETTE.whiteGlove;
      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(clockX, clockY, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let m = 0; m < 12; m++) {
        const a = (m / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(clockX + Math.cos(a) * 56, clockY + Math.sin(a) * 56);
        ctx.lineTo(clockX + Math.cos(a) * 66, clockY + Math.sin(a) * 66);
        ctx.stroke();
      }
      // Clock hands
      ctx.lineCap = 'round';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(clockX, clockY);
      ctx.lineTo(clockX + Math.cos(hourAngle) * 38, clockY + Math.sin(hourAngle) * 38);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(clockX, clockY);
      ctx.lineTo(clockX + Math.cos(minuteAngle) * 54, clockY + Math.sin(minuteAngle) * 54);
      ctx.stroke();

      // Act state calculations
      const isTyping = time >= 7.5 && time < 17.2;
      const isLaser = time >= 17.2 && time < 26.8;
      const napU = easeInOutCubic(seg(time, 26.8, 29.0));

      // Laser dot trajectory during Act III (17.2..26.5s)
      const laserVisible = time >= 17.3 && time <= 26.0;
      const laserU = seg(time, 17.3, 25.5);
      const laserX = 280 + Math.sin(laserU * Math.PI * 3.4) * 340 + laserU * 390;
      const laserY = 670 + Math.cos(laserU * Math.PI * 5.2) * 55;

      // 2. BARNABY THE OFFICE CAT (Behind the desk, full rubber-hose bounce!)
      const bounceFreq = isTyping ? 18 : isLaser ? 11 : 5.2;
      const bounceAmp = isTyping ? 0.085 : isLaser ? 0.06 : napU > 0.5 ? 0.03 : 0.05;
      const squash = 1 + Math.sin(time * bounceFreq) * bounceAmp;
      const stretch = 1 / squash;

      const catBaseX = 530 + (isLaser ? Math.sin((time - 17.2) * 3.5) * 48 : 0);
      const catBaseY = lerp(695, 760, napU);

      // Articulated swinging tail behind body
      ctx.save();
      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      const tailWag = Math.sin(time * (isTyping ? 9 : isLaser ? 12 : 3.2)) * 55;
      ctx.beginPath();
      ctx.moveTo(catBaseX + 95, catBaseY - 45);
      ctx.bezierCurveTo(
        catBaseX + 205, catBaseY - 70 + tailWag * 0.4,
        catBaseX + 185, catBaseY - 210 + tailWag,
        catBaseX + 255, catBaseY - 225 - tailWag * 0.5,
      );
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(catBaseX, catBaseY);
      ctx.scale(squash, stretch);

      // Torso (tuxedo cat: ink black body + cream shirt chest + red tie!)
      ctx.fillStyle = CAT_PALETTE.ink;
      ctx.beginPath();
      ctx.ellipse(0, -105, 112, 130, 0, 0, Math.PI * 2);
      ctx.fill();

      // White tuxedo belly bib
      ctx.fillStyle = CAT_PALETTE.whiteGlove;
      ctx.beginPath();
      ctx.ellipse(0, -82, 62, 86, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny Red Office Necktie
      ctx.fillStyle = CAT_PALETTE.tieRed;
      ctx.strokeStyle = CAT_PALETTE.ink;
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

      // Cat Head (tilts playfully toward action or rests on keyboard in nap)
      const headTilt = isTyping
        ? Math.sin(time * 14) * 0.06
        : isLaser
          ? clamp((laserX - catBaseX) / 420, -0.25, 0.25)
          : lerp(Math.sin(time * 2.2) * 0.05, 0.28, napU);
      ctx.save();
      ctx.translate(0, lerp(-255, -185, napU));
      ctx.rotate(headTilt);

      // Pointed Cartoon Cat Ears
      ctx.fillStyle = CAT_PALETTE.ink;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 36, -68);
        ctx.lineTo(side * 96, -158);
        ctx.lineTo(side * 106, -42);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#DF8A84';
        ctx.beginPath();
        ctx.moveTo(side * 52, -72);
        ctx.lineTo(side * 88, -132);
        ctx.lineTo(side * 92, -55);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = CAT_PALETTE.ink;
      }

      // Main head oval
      ctx.beginPath();
      ctx.ellipse(0, 0, 114, 96, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cream muzzle cheeks
      ctx.fillStyle = CAT_PALETTE.whiteGlove;
      ctx.beginPath();
      ctx.ellipse(-34, 24, 52, 42, -0.15, 0, Math.PI * 2);
      ctx.ellipse(34, 24, 52, 42, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Expressive Pie-Cut Eyes
      const blinkCycle = time % 3.6;
      const isBlink = blinkCycle > 3.44 && blinkCycle < 3.56;
      const eyesClosed = isBlink || napU > 0.65;
      const lookX = isLaser ? (laserX - catBaseX) / 260 : isTyping ? Math.sin(time * 10) * 0.5 : 0.1;
      const lookY = isLaser ? (laserY - (catBaseY - 240)) / 260 : isTyping ? 0.65 : 0;

      drawPieEye(ctx, -36, -18, 25, 34, lookX, lookY, eyesClosed);
      drawPieEye(ctx, 36, -18, 25, 34, lookX, lookY, eyesClosed);

      // Nose & Grin / Surprised Mouth
      ctx.fillStyle = CAT_PALETTE.tieRed;
      ctx.beginPath();
      ctx.ellipse(0, 14, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      if (isLaser && time > 20.5 && time < 24.0) {
        // Surprised "O" mouth during coffee mug panic!
        ctx.fillStyle = CAT_PALETTE.ink;
        ctx.beginPath();
        ctx.ellipse(0, 44, 14, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Happy cat smile
        ctx.beginPath();
        ctx.arc(-16, 26, 16, 0.15, Math.PI * 0.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(16, 26, 16, 0.15, Math.PI * 0.85);
        ctx.stroke();
      }

      // Whiskers
      ctx.lineWidth = 3.5;
      for (const side of [-1, 1]) {
        for (const wy of [-2, 16, 34]) {
          ctx.beginPath();
          ctx.moveTo(side * 66, wy);
          ctx.lineTo(side * 145, wy + (wy - 16) * 0.4);
          ctx.stroke();
        }
      }
      ctx.restore(); // end head
      ctx.restore(); // end cat torso

      // 3. Wooden Office Desk & Vintage Retro Monitor
      ctx.fillStyle = CAT_PALETTE.deskTop;
      ctx.fillRect(0, 690, 1080, 90);
      ctx.fillStyle = CAT_PALETTE.deskFront;
      ctx.fillRect(0, 780, 1080, 320);
      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 690);
      ctx.lineTo(1080, 690);
      ctx.moveTo(0, 780);
      ctx.lineTo(1080, 780);
      ctx.stroke();

      // Chunky Mid-Century Office Monitor (left side of desk)
      ctx.fillStyle = CAT_PALETTE.monitorCase;
      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(96, 470, 240, 200, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CAT_PALETTE.screenGreen;
      ctx.beginPath();
      ctx.roundRect(122, 496, 188, 136, 12);
      ctx.fill();
      ctx.stroke();
      // Scrolling green retro text lines during typing
      ctx.fillStyle = '#8FE6B0';
      const lineCount = isTyping ? 5 : 3;
      for (let l = 0; l < lineCount; l++) {
        const lw = 60 + ((l * 37 + Math.floor(time * 8) * 19) % 95);
        ctx.fillRect(138, 518 + l * 22, lw, 8);
      }

      // Keyboard sitting in center of desk
      ctx.fillStyle = CAT_PALETTE.monitorCase;
      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(356, 704, 340, 56, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CAT_PALETTE.ink;
      for (let k = 0; k < 10; k++) {
        ctx.fillRect(376 + k * 30, 718, 20, 12);
        ctx.fillRect(386 + k * 28, 736, 18, 12);
      }

      // 4. Rubber-Hose Curving Arms & White Cartoon Gloves (Typing Smears / Mug Catch / Nap)
      const drawRubberArm = (side: -1 | 1) => {
        const shoulderX = catBaseX + side * 88;
        const shoulderY = catBaseY - 125;
        let handX = side === -1 ? 450 : 610;
        let handY = 716;

        if (isTyping) {
          const phase = time * 26 + (side === 1 ? Math.PI : 0);
          handX = (side === -1 ? 455 : 595) + Math.cos(phase) * 32;
          handY = 708 - Math.abs(Math.sin(phase)) * 42;
        } else if (isLaser && side === 1) {
          // Right arm stretches dramatically to swipe laser & catch the tipping mug!
          const reachU = easeOutBack(seg(time, 20.6, 22.8));
          const retractU = easeInOutCubic(seg(time, 24.4, 26.2));
          const reach = clamp(reachU * (1 - retractU));
          handX = lerp(610, 815, reach);
          handY = lerp(716, 675, reach);
        } else if (napU > 0.05) {
          handX = lerp(side === -1 ? 450 : 610, side === -1 ? 440 : 615, napU);
          handY = lerp(716, 725, napU);
        }

        const ctrlX = (shoulderX + handX) / 2 + side * 62;
        const ctrlY = Math.min(shoulderY, handY) - 25;

        ctx.save();
        ctx.strokeStyle = CAT_PALETTE.ink;
        ctx.lineWidth = 24;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, handX, handY);
        ctx.stroke();

        // Typing motion smear arcs
        if (isTyping) {
          ctx.strokeStyle = 'rgba(26,27,32,0.22)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(handX, handY - 8, 36, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }

        // Classic 3-stripe white cartoon glove
        ctx.fillStyle = CAT_PALETTE.whiteGlove;
        ctx.strokeStyle = CAT_PALETTE.ink;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(handX, handY, 32, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      drawRubberArm(-1);
      drawRubberArm(1);

      // 5. Steaming Yellow Coffee Mug (Tips Dramatically & Gets Rescued in Act III!)
      const mugTip = Math.sin(seg(time, 20.4, 23.4) * Math.PI);
      const mugX = 855 + mugTip * 38;
      const mugY = 678 - mugTip * 28;
      const mugRot = mugTip * 0.62;

      ctx.save();
      ctx.translate(mugX, mugY);
      ctx.rotate(mugRot);
      // Handle
      ctx.strokeStyle = CAT_PALETTE.mugYellow;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(44, -22, 24, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.strokeStyle = CAT_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(44, -22, 30, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      // Mug cylinder
      ctx.fillStyle = CAT_PALETTE.mugYellow;
      ctx.beginPath();
      ctx.roundRect(-42, -72, 86, 102, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CAT_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.font = '700 20px "Bricolage Grotesque", sans-serif';
      ctx.fillText('BOSS', 1, -14);
      ctx.restore();

      // Steam wisps rising above mug
      ctx.save();
      ctx.strokeStyle = 'rgba(26,27,32,0.32)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let st = 0; st < 2; st++) {
        const sx = mugX - 14 + st * 28;
        ctx.beginPath();
        ctx.moveTo(sx, mugY - 84);
        ctx.quadraticCurveTo(sx + Math.sin(time * 4 + st) * 18, mugY - 125, sx - 8, mugY - 165);
        ctx.stroke();
      }
      ctx.restore();

      // 6. Flying Paper Memos during Act II Inbox Frenzy
      if (time >= 8.2 && time <= 18.8) {
        for (const memo of FLYING_MEMOS) {
          const age = time - (8.4 + memo.startOffset);
          if (age < 0 || age > 2.2) continue;
          const u = age / 2.2;
          const mx = 520 + memo.vx * u;
          const my = 660 - Math.sin(u * Math.PI) * memo.peakY;
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(memo.spin * u);
          ctx.globalAlpha = clamp((1 - u) * 1.4);
          ctx.fillStyle = CAT_PALETTE.whiteGlove;
          ctx.strokeStyle = CAT_PALETTE.ink;
          ctx.lineWidth = 3.5;
          ctx.fillRect(-34, -44, 68, 88);
          ctx.strokeRect(-34, -44, 68, 88);
          ctx.fillStyle = 'rgba(26,27,32,0.45)';
          ctx.fillRect(-20, -24, 40, 5);
          ctx.fillRect(-20, -10, 32, 5);
          ctx.fillRect(-20, 4, 36, 5);
          ctx.restore();
        }
      }

      // 7. Glowing Red Laser Dot in Act III
      if (laserVisible) {
        ctx.save();
        const halo = ctx.createRadialGradient(laserX, laserY, 2, laserX, laserY, 26);
        halo.addColorStop(0, 'rgba(255, 50, 50, 0.98)');
        halo.addColorStop(0.45, 'rgba(255, 50, 50, 0.45)');
        halo.addColorStop(1, 'rgba(255, 50, 50, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(laserX, laserY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5F5';
        ctx.beginPath();
        ctx.arc(laserX, laserY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. Floating Zzz Sleep Bubbles in Act IV Executive Nap
      if (time >= 28.4) {
        for (let z = 0; z < 4; z++) {
          const zAge = ((time - 28.4) * 0.55 + z * 0.25) % 1;
          const zx = 580 + zAge * 130 + Math.sin(zAge * 8) * 18;
          const zy = 540 - zAge * 260;
          ctx.save();
          ctx.globalAlpha = clamp(Math.sin(zAge * Math.PI));
          ctx.fillStyle = CAT_PALETTE.ink;
          ctx.font = `700 ${Math.round(lerp(28, 56, zAge))}px "Fraunces", Georgia, serif`;
          ctx.fillText('Z', zx, zy);
          ctx.restore();
        }
      }

      // 9. Opening Vintage Title Banner (0.3..4.8s)
      const openA = easeOutCubic(seg(time, 0.4, 1.2)) * (1 - easeOutCubic(seg(time, 4.2, 5.2)));
      if (openA > 0.01) {
        ctx.save();
        ctx.globalAlpha = openA;
        ctx.fillStyle = CAT_PALETTE.ink;
        ctx.textAlign = 'center';
        ctx.font = '700 62px "Fraunces", Georgia, serif';
        ctx.fillText('The Cat at Work', 540, 128);
        ctx.fillStyle = CAT_PALETTE.tieRed;
        ctx.font = '600 22px "JetBrains Mono", monospace';
        ctx.fillText('NINE TO FIVE  ·  A CLASSIC CARTOON', 540, 168);
        ctx.restore();
      }

      // 10. Classic Vintage Cartoon Circular Iris-Out at Finale (33.0..36.0s)
      const irisU = easeInOutCubic(seg(time, 33.2, 35.8));
      if (irisU > 0.005) {
        ctx.save();
        ctx.fillStyle = '#09090B';
        ctx.beginPath();
        ctx.rect(-20, -20, 1120, 1120);
        const radius = lerp(820, 0, irisU);
        ctx.arc(540, 620, Math.max(0, radius), 0, Math.PI * 2, true);
        ctx.fill('evenodd');
        ctx.restore();
      }

      ctx.restore();
    },

    resize() {
      // Stateless responsive scaling via s = width / 1080
    },

    dispose() {
      // Zero retained GPU allocations
    },
  };
}
