import { mulberry32 } from '../../src/renderer/math';
import { CAT_PALETTE } from '../the-cat-at-work/scenes';

export const BOARDROOM_PALETTE = {
  ...CAT_PALETTE,
  easelPaper: '#FBF7EC',
  easelWood: '#9C6338',
  beamGold: '#F4C96B',
  stickyYellow: '#F2CA52',
  stickyCoral: '#E97D63',
  confettiTeal: '#4EA096',
  stampRed: '#C8372D',
};

export interface StickyNote {
  seed: number;
  startOffset: number;
  vx: number;
  peakY: number;
  spin: number;
  color: string;
}

export const FLYING_STICKIES: StickyNote[] = (() => {
  const rand = mulberry32(2042);
  const colors = [BOARDROOM_PALETTE.stickyYellow, BOARDROOM_PALETTE.stickyCoral, '#89C5BA'];
  return Array.from({ length: 14 }, (_, i) => ({
    seed: i,
    startOffset: i * 0.52,
    vx: -80 + (rand() - 0.35) * 460,
    peakY: 160 + rand() * 210,
    spin: (rand() - 0.5) * 7,
    color: colors[i % colors.length],
  }));
})();

export interface ConfettiPiece {
  x0: number;
  speed: number;
  swayAmp: number;
  phase: number;
  w: number;
  h: number;
  color: string;
}

export const BOARDROOM_CONFETTI: ConfettiPiece[] = (() => {
  const rand = mulberry32(7712);
  const colors = [
    BOARDROOM_PALETTE.tieRed,
    BOARDROOM_PALETTE.mugYellow,
    BOARDROOM_PALETTE.confettiTeal,
    BOARDROOM_PALETTE.whiteGlove,
  ];
  return Array.from({ length: 34 }, (_, i) => ({
    x0: 70 + rand() * 940,
    speed: 145 + rand() * 140,
    swayAmp: 22 + rand() * 38,
    phase: rand() * Math.PI * 2,
    w: 12 + rand() * 12,
    h: 7 + rand() * 7,
    color: colors[i % colors.length],
  }));
})();
