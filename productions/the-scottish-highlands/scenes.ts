export const HIGHLANDS_PALETTE = {
  stock: '#EFE7D3',
  skyTop: '#D98E46',
  skyMid: '#E9B963',
  sunCream: '#F7E7B8',
  farPeak: '#9A6372',
  midPeak: '#56647B',
  nearPeak: '#2F4856',
  lochDeep: '#284558',
  lochSheen: '#7CA3AE',
  viaductStone: '#C7B69B',
  viaductShadow: '#6F6152',
  locoRed: '#BA382C',
  peatDark: '#1E2D2C',
  inkBlack: '#192023',
};

export const MOUNTAIN_LAYERS = [
  {
    color: HIGHLANDS_PALETTE.farPeak,
    start: 2.2,
    points: [[0, 0.45], [0.16, 0.34], [0.34, 0.40], [0.54, 0.28], [0.74, 0.37], [0.88, 0.31], [1, 0.42]],
  },
  {
    color: HIGHLANDS_PALETTE.midPeak,
    start: 4.0,
    points: [[0, 0.50], [0.18, 0.41], [0.39, 0.48], [0.62, 0.36], [0.81, 0.44], [1, 0.39]],
  },
  {
    color: HIGHLANDS_PALETTE.nearPeak,
    start: 5.8,
    points: [[0, 0.58], [0.22, 0.49], [0.46, 0.56], [0.68, 0.47], [0.92, 0.53], [1, 0.56]],
  },
];
