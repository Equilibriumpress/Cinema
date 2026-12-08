import { mulberry32 } from '../../src/renderer/math';

export const CAT_PALETTE = {
  wallCream: '#F2E7CF',
  wallShade: '#E4D5B5',
  tealWall: '#5E8882',
  deskTop: '#B27649',
  deskFront: '#8A5631',
  ink: '#1A1B20',
  whiteGlove: '#FAF5E8',
  tieRed: '#D4483B',
  monitorCase: '#D8CEB8',
  screenGreen: '#263B36',
  mugYellow: '#E8B348',
};

export interface FlyingMemo {
  seed: number;
  startOffset: number;
  vx: number;
  peakY: number;
  spin: number;
}

export const FLYING_MEMOS: FlyingMemo[] = (() => {
  const rand = mulberry32(909);
  return Array.from({ length: 12 }, (_, i) => ({
    seed: i,
    startOffset: i * 0.68,
    vx: (rand() - 0.5) * 420,
    peakY: 220 + rand() * 220,
    spin: (rand() - 0.5) * 6,
  }));
})();
