import { mulberry32 } from '../../src/renderer/math';

export interface MindChapter {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  start: number;
  end: number;
}

export const MIND_CHAPTERS: MindChapter[] = [
  {
    id: 'perception',
    index: '01',
    title: 'Perception',
    subtitle: 'Raw light enters the eye and folds into conscious pattern.',
    start: 0,
    end: 11,
  },
  {
    id: 'memory',
    index: '02',
    title: 'Memory',
    subtitle: 'Landscapes and tides linger as layered atmospheric impressions.',
    start: 11,
    end: 22,
  },
  {
    id: 'imagination',
    index: '03',
    title: 'Imagination',
    subtitle: 'Distant constellations fire across unseen synaptic bridges.',
    start: 22,
    end: 35,
  },
  {
    id: 'clarity',
    index: '04',
    title: 'Clarity',
    subtitle: 'Every chamber quietens into one unbroken horizon.',
    start: 35,
    end: 45,
  },
];

export interface NeuralNode {
  x: number;
  y: number;
  r: number;
  phase: number;
}

export const NEURAL_NODES: NeuralNode[] = (() => {
  const rand = mulberry32(4096);
  return Array.from({ length: 48 }, () => ({
    x: 0.44 + rand() * 0.40,
    y: 0.14 + rand() * 0.56,
    r: 2.2 + rand() * 3.8,
    phase: rand() * Math.PI * 2,
  }));
})();

export const NEURAL_EDGES: Array<[number, number]> = (() => {
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < NEURAL_NODES.length; i++) {
    for (let j = i + 1; j < NEURAL_NODES.length; j++) {
      const dx = NEURAL_NODES[i].x - NEURAL_NODES[j].x;
      const dy = NEURAL_NODES[i].y - NEURAL_NODES[j].y;
      if (Math.hypot(dx, dy) < 0.125) {
        edges.push([i, j]);
      }
    }
  }
  return edges;
})();
