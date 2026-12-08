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
import { COPYROOM_PALETTE, FLYING_COPIES } from './scenes';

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
    ctx.strokeStyle = COPYROOM_PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 4, rx * 0.85, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
  ctx.strokeStyle = COPYROOM_PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const px = clamp(lookX, -1, 1) * rx * 0.34;
  const py = clamp(lookY, -1, 1) * ry * 0.32;
  ctx.fillStyle = COPYROOM_PALETTE.ink;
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
      // Pure Canvas 2D rubber-hose cartoon cel rendering
    },

    renderFrame(time: number, context: RenderContext) {
      const ctx = context.ctx2d || context.canvas.getContext('2d');
      if (!ctx) return;
      const s = context.width / 1080;

      ctx.save();
      ctx.scale(s, s);

      // Authentic 12fps hand-inked registration weave
      const celFrame = Math.floor(time * 12);
      const celRand = mulberry32(celFrame * 523 + 31);
      ctx.translate((celRand() - 0.5) * 1.4, (celRand() - 0.5) * 1.4);

      // Act state envelopes
      const isRunaway = time >= 8.2 && time < 22.8;
      const isRescue = time >= 17.5 && time < 25.0;
      const leverPulled = easeOutBack(seg(time, 21.8, 22.8));
      const boxHopU = easeInOutCubic(seg(time, 26.2, 28.4));

      // 1. Mid-Century Copy Room Wall & Tile Floor
      ctx.fillStyle = COPYROOM_PALETTE.wallCream;
      ctx.fillRect(-10, -10, 1100, 1100);
      ctx.fillStyle = COPYROOM_PALETTE.tealWall;
      ctx.fillRect(-10, 560, 1100, 250);
      ctx.fillStyle = '#D9C5A3';
      ctx.fillRect(-10, 810, 1100, 290);

      // Retro checkered floor lines
      ctx.strokeStyle = 'rgba(26,27,32,0.16)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 155, 810);
        ctx.lineTo(i * 155 - 80, 1080);
        ctx.stroke();
      }
      ctx.strokeStyle = COPYROOM_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 560); ctx.lineTo(1080, 560);
      ctx.moveTo(0, 810); ctx.lineTo(1080, 810);
      ctx.stroke();

      // Copy Room Shelf & Paper Reams on Upper-Left Wall
      ctx.fillStyle = COPYROOM_PALETTE.deskTop;
      ctx.fillRect(62, 265, 255, 22);
      ctx.strokeRect(62, 265, 255, 22);
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
        ctx.fillRect(82 + r * 74, 205, 62, 60);
        ctx.strokeRect(82 + r * 74, 205, 62, 60);
        ctx.fillStyle = COPYROOM_PALETTE.tieRed;
        ctx.fillRect(92 + r * 74, 226, 42, 16);
      }

      // 2. CHUNKY VINTAGE PHOTOCOPIER ("COPY-O-MATIC 3000", Right Side)
      const copierX = 765;
      const copierBaseY = 855;
      const copierPump = isRunaway ? Math.sin(time * 24) * 0.075 : 0;
      const cScaleX = 1 + copierPump;
      const cScaleY = 1 - copierPump * 0.85;

      ctx.save();
      ctx.translate(copierX, copierBaseY);
      ctx.scale(cScaleX, cScaleY);

      // Output paper chute on left side of copier
      ctx.fillStyle = COPYROOM_PALETTE.copierDark;
      ctx.strokeStyle = COPYROOM_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-175, -240);
      ctx.lineTo(-245, -210);
      ctx.lineTo(-235, -182);
      ctx.lineTo(-175, -200);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main heavy steel copier cabinet
      ctx.fillStyle = COPYROOM_PALETTE.copierBody;
      ctx.beginPath();
      ctx.roundRect(-175, -420, 345, 420, 22);
      ctx.fill();
      ctx.stroke();

      // Lower steel cabinet door & vent slats
      ctx.fillStyle = COPYROOM_PALETTE.copierDark;
      ctx.beginPath();
      ctx.roundRect(-148, -225, 290, 195, 12);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 4;
      for (let v = 0; v < 4; v++) {
        ctx.beginPath();
        ctx.moveTo(-112, -185 + v * 34);
        ctx.lineTo(108, -185 + v * 34);
        ctx.stroke();
      }

      // Control panel & numeric LED counter (001 -> 999 -> 001!)
      ctx.fillStyle = COPYROOM_PALETTE.copierPanel;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-148, -365, 290, 112, 12);
      ctx.fill();
      ctx.stroke();

      const displayCount = isRunaway
        ? Math.min(999, Math.round(lerp(1, 999, seg(time, 8.2, 10.6))))
        : time >= 22.8
          ? 1
          : 1;
      ctx.fillStyle = '#141B19';
      ctx.fillRect(-124, -342, 126, 62);
      ctx.strokeRect(-124, -342, 126, 62);
      ctx.fillStyle = isRunaway ? COPYROOM_PALETTE.alertRed : COPYROOM_PALETTE.scanGlow;
      ctx.textAlign = 'center';
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.fillText(String(displayCount).padStart(3, '0'), -61, -296);

      // Giant Red START Button
      ctx.fillStyle = COPYROOM_PALETTE.alertRed;
      ctx.beginPath();
      ctx.arc(62, -310, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText('GO', 62, -305);

      // Scanning Glass Bed & Bright Green Sweep Bar
      ctx.fillStyle = '#243430';
      ctx.fillRect(-162, -438, 320, 20);
      ctx.strokeRect(-162, -438, 320, 20);
      const scanActive = (time >= 3.2 && time < 7.6) || isRunaway;
      if (scanActive) {
        const scanSpeed = isRunaway ? 9.5 : 2.2;
        const sx = -140 + ((Math.sin(time * scanSpeed) + 1) * 0.5) * 280;
        const sg = ctx.createRadialGradient(sx, -430, 4, sx, -430, 72);
        sg.addColorStop(0, 'rgba(82, 229, 155, 0.95)');
        sg.addColorStop(1, 'rgba(82, 229, 155, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(-170, -500, 340, 120);
      }

      // Hinged Copier Lid (rattles wildly during 999 runaway!)
      const lidLift = isRunaway ? 0.14 + Math.abs(Math.sin(time * 22)) * 0.22 : 0.05;
      ctx.save();
      ctx.translate(152, -436);
      ctx.rotate(lidLift);
      ctx.fillStyle = COPYROOM_PALETTE.copierBody;
      ctx.beginPath();
      ctx.roundRect(-318, -28, 318, 28, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Emergency STOP Lever mounted on top-left corner of copier
      const leverAngle = lerp(-0.55, 0.65, leverPulled);
      ctx.save();
      ctx.translate(-145, -436);
      ctx.rotate(leverAngle);
      ctx.strokeStyle = COPYROOM_PALETTE.ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -82);
      ctx.stroke();
      ctx.fillStyle = COPYROOM_PALETTE.alertRed;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, -86, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Flashing Red Warning Lamp on top of copier during runaway
      if (isRunaway) {
        const flash = 0.5 + 0.5 * Math.sin(time * 18);
        ctx.fillStyle = `rgba(227, 69, 59, ${(0.35 + flash * 0.65).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(105, -482, 24 + flash * 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore(); // end copier transform

      // Steam Relief Clouds after pulling STOP lever (22.6..26.0s)
      if (time >= 22.5 && time <= 26.2) {
        const su = seg(time, 22.5, 26.0);
        ctx.save();
        ctx.globalAlpha = clamp(Math.sin(su * Math.PI) * 0.9);
        ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
        ctx.strokeStyle = COPYROOM_PALETTE.ink;
        ctx.lineWidth = 4;
        for (let p = 0; p < 3; p++) {
          const px = 640 + p * 95 + (p - 1) * su * 60;
          const py = 400 - su * 175 - p * 18;
          const pr = 26 + su * 36;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Growing Cartoon Paper Drift Mound (Acts II & III, recedes slightly in Act IV)
      const pileGrow = easeOutCubic(seg(time, 9.5, 21.5));
      if (pileGrow > 0.01) {
        const pileH = 145 * pileGrow;
        ctx.save();
        ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
        ctx.strokeStyle = COPYROOM_PALETTE.ink;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(260, 885);
        ctx.quadraticCurveTo(460, 885 - pileH * 1.45, 650, 885);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 4. Empty "A4 PAPER" Cardboard Box (Back Wall Drawn Behind Barnaby!)
      const boxX = 245;
      const boxY = 815;
      ctx.save();
      ctx.fillStyle = COPYROOM_PALETTE.boxInside;
      ctx.strokeStyle = COPYROOM_PALETTE.ink;
      ctx.lineWidth = 5;
      ctx.fillRect(boxX - 135, boxY - 95, 270, 95);
      ctx.strokeRect(boxX - 135, boxY - 95, 270, 95);
      // Open back flap
      ctx.fillStyle = COPYROOM_PALETTE.boxDark;
      ctx.beginPath();
      ctx.moveTo(boxX - 135, boxY - 95);
      ctx.lineTo(boxX - 108, boxY - 148);
      ctx.lineTo(boxX + 108, boxY - 148);
      ctx.lineTo(boxX + 135, boxY - 95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 5. BARNABY THE OFFICE CAT (Stands beside copier -> leaps for STOP lever -> hops into A4 Box!)
      const bounceFreq = isRunaway ? 16 : 5.2;
      const bounceAmp = isRunaway ? 0.08 : boxHopU > 0.6 ? 0.035 : 0.05;
      const squash = 1 + Math.sin(time * bounceFreq) * bounceAmp;
      const stretch = 1 / squash;

      const hopArc = Math.sin(boxHopU * Math.PI) * 175;
      const catBaseX = lerp(420, boxX, boxHopU) + (isRescue ? easeInOutCubic(seg(time, 18.0, 21.5)) * 75 * (1 - seg(time, 23.2, 25.2)) : 0);
      const catBaseY = lerp(825, boxY + 35, boxHopU) - hopArc;

      // Tail (flicks onto the copier dial at t=8.0s!)
      ctx.save();
      ctx.strokeStyle = COPYROOM_PALETTE.ink;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      const tailFlick = Math.sin(seg(time, 7.6, 8.6) * Math.PI);
      const tailWag = Math.sin(time * (isRunaway ? 14 : 3.8)) * 48;
      ctx.beginPath();
      ctx.moveTo(catBaseX + 75, catBaseY - 45);
      ctx.bezierCurveTo(
        catBaseX + 160 + tailFlick * 80, catBaseY - 85 + tailWag * 0.4,
        catBaseX + 150 + tailFlick * 110, catBaseY - 210 + tailWag,
        catBaseX + 205 + tailFlick * 95, catBaseY - 235 - tailWag * 0.4,
      );
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(catBaseX, catBaseY);
      ctx.scale(squash, stretch);

      // Tuxedo torso + white belly + crimson tie
      ctx.fillStyle = COPYROOM_PALETTE.ink;
      ctx.beginPath();
      ctx.ellipse(0, -108, 108, 128, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
      ctx.beginPath();
      ctx.ellipse(0, -84, 60, 84, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COPYROOM_PALETTE.tieRed;
      ctx.strokeStyle = COPYROOM_PALETTE.ink;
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
      const headTilt = isRunaway ? Math.sin(time * 13) * 0.1 : Math.sin(time * 2.5) * 0.05;
      ctx.save();
      ctx.translate(0, -256);
      ctx.rotate(headTilt);

      // Ears
      ctx.fillStyle = COPYROOM_PALETTE.ink;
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
        ctx.fillStyle = COPYROOM_PALETTE.ink;
      }

      ctx.beginPath();
      ctx.ellipse(0, 0, 112, 94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
      ctx.beginPath();
      ctx.ellipse(-34, 24, 50, 40, -0.15, 0, Math.PI * 2);
      ctx.ellipse(34, 24, 50, 40, 0.15, 0, Math.PI * 2);
      ctx.fill();

      const blinkCycle = time % 3.5;
      const isBlink = blinkCycle > 3.35 && blinkCycle < 3.47;
      const happyEyes = boxHopU > 0.85 && time > 29.0;
      const lookX = isRunaway ? 0.85 : boxHopU > 0.5 ? 0 : 0.45;
      const lookY = isRunaway ? -0.35 : 0;
      drawPieEye(ctx, -35, -18, 24, 33, lookX, lookY, isBlink || happyEyes);
      drawPieEye(ctx, 35, -18, 24, 33, lookX, lookY, isBlink || happyEyes);

      // Nose & mouth
      ctx.fillStyle = COPYROOM_PALETTE.tieRed;
      ctx.beginPath();
      ctx.ellipse(0, 14, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COPYROOM_PALETTE.ink;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      if (isRunaway) {
        ctx.fillStyle = COPYROOM_PALETTE.ink;
        ctx.beginPath();
        ctx.ellipse(0, 44, 16, 21, 0, 0, Math.PI * 2);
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

      // 6. Rubber-Hose Arms (Press GO -> Frantic Wave -> Heroic STOP Lever Stretch -> Happy Box Wave!)
      const drawArm = (side: -1 | 1) => {
        const sx = catBaseX + side * 86;
        const sy = catBaseY - 122;
        let hx = catBaseX + side * 125;
        let hy = catBaseY - 75;

        if (side === 1 && time >= 2.2 && time < 6.5) {
          // Press the red GO button on the photocopier
          const pressU = Math.sin(seg(time, 2.2, 5.2) * Math.PI);
          hx = lerp(catBaseX + 125, 818, pressU);
          hy = lerp(catBaseY - 75, 545, pressU);
        } else if (side === 1 && isRescue) {
          // Dramatic rubber-hose arm stretch to yank the STOP lever!
          const reachU = easeOutBack(seg(time, 18.8, 21.2)) * (1 - easeInOutCubic(seg(time, 23.0, 24.6)));
          const leverTipX = 620 + Math.sin(leverAngle) * 86;
          const leverTipY = 419 - Math.cos(leverAngle) * 86;
          hx = lerp(catBaseX + 130, leverTipX, clamp(reachU));
          hy = lerp(catBaseY - 95, leverTipY, clamp(reachU));
        } else if (isRunaway) {
          hx = catBaseX + side * 138 + Math.cos(time * 22 + side) * 28;
          hy = catBaseY - 190 + Math.sin(time * 22) * 34;
        } else if (boxHopU > 0.75) {
          // Perched cozily on the box rim + joyful wave
          if (side === 1) {
            hx = boxX + 125 + Math.sin(time * 9) * 24;
            hy = boxY - 215 + Math.cos(time * 9) * 18;
          } else {
            hx = boxX - 96;
            hy = boxY - 82;
          }
        }

        const cx = (sx + hx) / 2 + side * 52;
        const cy = Math.min(sy, hy) - 32;
        ctx.save();
        ctx.strokeStyle = COPYROOM_PALETTE.ink;
        ctx.lineWidth = 24;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, hx, hy);
        ctx.stroke();

        ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
        ctx.strokeStyle = COPYROOM_PALETTE.ink;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 31, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawArm(-1);
      drawArm(1);

      // 7. Cardboard Box FRONT Wall (Drawn OVER Barnaby's lower torso so he sits snugly inside!)
      ctx.save();
      ctx.fillStyle = COPYROOM_PALETTE.boxTan;
      ctx.strokeStyle = COPYROOM_PALETTE.ink;
      ctx.lineWidth = 5.5;
      ctx.fillRect(boxX - 135, boxY - 78, 270, 185);
      ctx.strokeRect(boxX - 135, boxY - 78, 270, 185);
      // Front side flap
      ctx.fillStyle = COPYROOM_PALETTE.boxDark;
      ctx.beginPath();
      ctx.moveTo(boxX - 135, boxY - 78);
      ctx.lineTo(boxX - 178, boxY - 46);
      ctx.lineTo(boxX - 178, boxY + 2);
      ctx.lineTo(boxX - 135, boxY - 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Box shipping label
      ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
      ctx.fillRect(boxX - 88, boxY - 34, 176, 86);
      ctx.strokeRect(boxX - 88, boxY - 34, 176, 86);
      ctx.fillStyle = COPYROOM_PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.font = '700 28px "Bricolage Grotesque", sans-serif';
      ctx.fillText('A4 PAPER', boxX, boxY + 8);
      ctx.fillStyle = COPYROOM_PALETTE.tieRed;
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(boxHopU > 0.75 ? 'CAT HQ · VIP' : '500 SHEETS', boxX, boxY + 34);
      ctx.restore();

      // 8. Flying Paw-Print Photocopied Sheets Blasting Out of Chute (Act II & III)
      if (time >= 8.4 && time <= 23.6) {
        for (const sheet of FLYING_COPIES) {
          const age = time - (8.5 + sheet.startOffset);
          if (age < 0 || age > 2.3) continue;
          const u = age / 2.3;
          const mx = 535 + sheet.vx * u;
          const my = 620 - Math.sin(u * Math.PI) * sheet.peakY + u * 110;
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(sheet.spin * u);
          ctx.globalAlpha = clamp((1 - u) * 1.6);
          ctx.fillStyle = COPYROOM_PALETTE.whiteGlove;
          ctx.strokeStyle = COPYROOM_PALETTE.ink;
          ctx.lineWidth = 3.5;
          ctx.fillRect(-34, -44, 68, 88);
          ctx.strokeRect(-34, -44, 68, 88);
          if (sheet.isPawPrint) {
            // Comedic photocopied cat paw print!
            ctx.fillStyle = COPYROOM_PALETTE.ink;
            ctx.beginPath(); ctx.ellipse(0, 10, 15, 13, 0, 0, Math.PI * 2); ctx.fill();
            for (const [tx, ty] of [[-16, -10], [-6, -18], [6, -18], [16, -10]]) {
              ctx.beginPath(); ctx.arc(tx, ty, 5.5, 0, Math.PI * 2); ctx.fill();
            }
          } else {
            ctx.fillStyle = 'rgba(26,27,32,0.45)';
            ctx.fillRect(-20, -24, 40, 6);
            ctx.fillRect(-20, -8, 30, 6);
            ctx.fillRect(-20, 8, 36, 6);
          }
          ctx.restore();
        }
      }

      // 9. Cozy Floating Hearts / Purr Notes Above Box Fort in Act IV
      if (time >= 28.6) {
        for (let k = 0; k < 4; k++) {
          const age = ((time - 28.6) * 0.52 + k * 0.25) % 1;
          const hx = boxX + (k % 2 === 0 ? -40 : 40) + Math.sin(age * 7 + k) * 24;
          const hy = 515 - age * 210;
          ctx.save();
          ctx.globalAlpha = clamp(Math.sin(age * Math.PI));
          ctx.fillStyle = k % 2 === 0 ? COPYROOM_PALETTE.tieRed : COPYROOM_PALETTE.ink;
          ctx.font = `700 ${Math.round(lerp(26, 46, age))}px "Fraunces", Georgia, serif`;
          ctx.fillText(k % 2 === 0 ? '♥' : '♪', hx, hy);
          ctx.restore();
        }
      }

      // 10. Opening Episode 03 Title Banner (0.4..5.2s)
      const openA = easeOutCubic(seg(time, 0.4, 1.2)) * (1 - easeOutCubic(seg(time, 4.2, 5.2)));
      if (openA > 0.01) {
        ctx.save();
        ctx.globalAlpha = openA;
        ctx.fillStyle = COPYROOM_PALETTE.ink;
        ctx.textAlign = 'center';
        ctx.font = '700 54px "Fraunces", Georgia, serif';
        ctx.fillText('Copy Room Chaos', 540, 96);
        ctx.fillStyle = COPYROOM_PALETTE.tieRed;
        ctx.font = '600 20px "JetBrains Mono", monospace';
        ctx.fillText('THE CAT AT WORK  ·  EPISODE 03', 540, 134);
        ctx.restore();
      }

      // 11. Classic 1930s Circular Iris-Out Finale Centered on Box HQ (33.2..35.8s)
      const irisU = easeInOutCubic(seg(time, 33.2, 35.8));
      if (irisU > 0.005) {
        ctx.save();
        ctx.fillStyle = '#09090B';
        ctx.beginPath();
        ctx.rect(-20, -20, 1120, 1120);
        ctx.arc(boxX + 40, boxY - 120, Math.max(0, lerp(860, 0, irisU)), 0, Math.PI * 2, true);
        ctx.fill('evenodd');
        ctx.restore();
      }

      ctx.restore();
    },

    resize() {},
    dispose() {},
  };
}
