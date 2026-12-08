import { mulberry32 } from '../../src/renderer/math';

export const KYOTO_PALETTE = {
  paper: '#F4EDE0',
  skyIndigo: '#4B6587',
  skyRose: '#D69F9E',
  skyAmber: '#E8B872',
  mountainFar: '#5D6E84',
  mountainNear: '#3B4B5F',
  ink: '#21242B',
  woodDark: '#3A312C',
  vermilion: '#C74632',
  sakura: '#F3BFC6',
  lanternGlow: '#FFC966',
  duskWash: '#1E2842',
};

export interface WatercolorBloom {
  x: number;
  y: number;
  maxR: number;
  color: string;
  alpha: number;
  start: number;
  dur: number;
  lobes: number[];
}

export interface SakuraPetal {
  x0: number;
  y0: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  rotSpeed: number;
}

export const SKY_BLOOMS: WatercolorBloom[] = (() => {
  const rand = mulberry32(808);
  const defs = [
    { x: 0.25, y: 0.16, maxR: 0.42, color: KYOTO_PALETTE.skyIndigo, alpha: 0.22, start: 0.3, dur: 5.5 },
    { x: 0.72, y: 0.20, maxR: 0.46, color: KYOTO_PALETTE.skyRose, alpha: 0.24, start: 1.0, dur: 5.8 },
    { x: 0.50, y: 0.29, maxR: 0.48, color: KYOTO_PALETTE.skyAmber, alpha: 0.24, start: 1.8, dur: 6.2 },
    { x: 0.18, y: 0.34, maxR: 0.35, color: KYOTO_PALETTE.skyIndigo, alpha: 0.18, start: 2.5, dur: 5.5 },
    { x: 0.82, y: 0.37, maxR: 0.36, color: KYOTO_PALETTE.skyRose, alpha: 0.18, start: 3.1, dur: 5.5 },
  ];
  return defs.map((d) => ({
    ...d,
    lobes: Array.from({ length: 14 }, () => 0.82 + rand() * 0.36),
  }));
})();

export const SAKURA_PETALS: SakuraPetal[] = (() => {
  const rand = mulberry32(2026);
  return Array.from({ length: 42 }, () => ({
    x0: rand() * 1.3 - 0.15,
    y0: rand() * 0.9 - 0.1,
    vx: 0.025 + rand() * 0.035,
    vy: 0.04 + rand() * 0.045,
    size: 5 + rand() * 7,
    phase: rand() * Math.PI * 2,
    rotSpeed: (rand() - 0.5) * 2.2,
  }));
})();

export const LANTERNS = [
  { x: 0.19, y: 0.61, delay: 0.0 },
  { x: 0.81, y: 0.60, delay: 0.4 },
  { x: 0.26, y: 0.69, delay: 0.8 },
  { x: 0.74, y: 0.70, delay: 1.2 },
  { x: 0.16, y: 0.79, delay: 1.6 },
  { x: 0.84, y: 0.80, delay: 2.0 },
];
