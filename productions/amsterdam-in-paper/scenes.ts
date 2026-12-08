export interface CanalHouseSpec {
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  color: string;
  trimColor: string;
  gableType: 'stepped' | 'neck' | 'bell' | 'pointed';
  delay: number;
  windowsCols: number;
  windowsRows: number;
}

export const AMSTERDAM_PALETTE = {
  deskBg: '#19171B',
  linenCover: '#2D3E4E',
  paperBase: '#F2ECE0',
  canalWater: '#345F7A',
  canalHighlight: '#5A8CA8',
  stoneBridge: '#D9D1C3',
  bicycleRed: '#C84434',
  treeGreen: '#5D7B5C',
  treeSage: '#78966E',
  windowGlow: '#FFD074',
  inkDark: '#1E232B',
};

export const CANAL_HOUSES: CanalHouseSpec[] = [
  { x: -4.8, z: -2.0, width: 1.35, height: 3.1, depth: 0.72, color: '#B44D38', trimColor: '#F3EDE1', gableType: 'stepped', delay: 0.0, windowsCols: 2, windowsRows: 3 },
  { x: -3.35, z: -2.05, width: 1.42, height: 3.55, depth: 0.76, color: '#2F4655', trimColor: '#E9DFCF', gableType: 'bell', delay: 0.12, windowsCols: 3, windowsRows: 3 },
  { x: -1.9, z: -1.95, width: 1.28, height: 2.85, depth: 0.70, color: '#CF9245', trimColor: '#F6F0E4', gableType: 'neck', delay: 0.24, windowsCols: 2, windowsRows: 3 },
  { x: -0.5, z: -2.05, width: 1.38, height: 3.75, depth: 0.78, color: '#8F3C30', trimColor: '#F4EFE4', gableType: 'stepped', delay: 0.36, windowsCols: 3, windowsRows: 4 },
  { x: 0.95, z: -1.98, width: 1.32, height: 3.15, depth: 0.72, color: '#4B645A', trimColor: '#EFE9DC', gableType: 'pointed', delay: 0.48, windowsCols: 2, windowsRows: 3 },
  { x: 2.35, z: -2.04, width: 1.44, height: 3.45, depth: 0.76, color: '#C5744B', trimColor: '#F5EFE3', gableType: 'bell', delay: 0.60, windowsCols: 3, windowsRows: 3 },
  { x: 3.85, z: -1.96, width: 1.36, height: 2.95, depth: 0.72, color: '#394B5C', trimColor: '#EFE8DB', gableType: 'stepped', delay: 0.72, windowsCols: 2, windowsRows: 3 },
];

export const TREE_POSITIONS: Array<{ x: number; z: number; scale: number; delay: number }> = [
  { x: -5.3, z: -0.65, scale: 0.95, delay: 0.15 },
  { x: -2.6, z: -0.75, scale: 1.05, delay: 0.32 },
  { x: 2.1, z: -0.72, scale: 0.92, delay: 0.55 },
  { x: 4.85, z: -0.68, scale: 1.08, delay: 0.74 },
  { x: -4.2, z: 2.55, scale: 0.88, delay: 0.45 },
  { x: 4.3, z: 2.45, scale: 0.96, delay: 0.68 },
];

export const TITLE_OVERLAYS = [
  { start: 0.8, end: 6.8, kicker: 'PAPER JOURNEYS · EPISODE 01', title: 'Amsterdam in Paper', align: 'center' as const },
  { start: 10.0, end: 18.0, kicker: 'HERENGRACHT QUAY', title: 'Stepped Gables & Cutout Panes', align: 'left' as const },
  { start: 22.0, end: 31.5, kicker: 'GOLDEN HOUR', title: 'Arched Bridge & Quiet Canals', align: 'left' as const },
  { start: 35.8, end: 41.2, kicker: 'FIN', title: 'Paper Journeys', align: 'center' as const },
];
