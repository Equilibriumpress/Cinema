import { mulberry32 } from '../../src/renderer/math';
import { CAT_PALETTE } from '../the-cat-at-work/scenes';

export const COPYROOM_PALETTE = {
  ...CAT_PALETTE,
  copierBody: '#D5D8CD',
  copierDark: '#9CA69B',
  copierPanel: '#343D3B',
  scanGlow: '#52E59B',
  alertRed: '#E3453B',
  boxTan: '#C99660',
  boxDark: '#A37241',
  boxInside: '#6E4A29',
};

export interface FlyingCopy {
  seed: number;
  startOffset: number;
  vx: number;
  peakY: number;
  spin: number;
  isPawPrint: boolean;
}

export const FLYING_COPIES: FlyingCopy[] = (() => {
  const rand = mulberry32(3099);
  return Array.from({ length: 24 }, (_, i) => ({
    seed: i,
    startOffset: i * 0.42,
    vx: -260 - rand() * 440,
    peakY: 160 + rand() * 250,
    spin: (rand() - 0.5) * 9,
    isPawPrint: i % 2 === 0,
  }));
})();
