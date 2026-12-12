import type {ActionDef} from '@anime-studio/core';
export const DURATION=30;
export const SHOTS=[
  {
    "id": "arrival",
    "title": "A fork in the path",
    "start": 0,
    "end": 5.2,
    "summary": "Ana walks toward a crossroads. Ben pauses at the sign, uncertain which way to go."
  },
  {
    "id": "meeting",
    "title": "A stranger stops",
    "start": 5.2,
    "end": 11.5,
    "summary": "Ben approaches Ana, who turns her attention toward him. They greet each other and Ben gestures his uncertainty."
  },
  {
    "id": "direction",
    "title": "A little help",
    "start": 11.5,
    "end": 18.5,
    "summary": "Ana looks toward the sign, points toward the lake, and Ben responds with relief."
  },
  {
    "id": "together",
    "title": "The same way",
    "start": 18.5,
    "end": 26.8,
    "summary": "They share a laugh, turn toward the path and walk in the same direction. The camera travels with them."
  },
  {
    "id": "resolution",
    "title": "Onward",
    "start": 26.8,
    "end": 30,
    "summary": "The two stop briefly to look toward their destination. The score resolves."
  }
] as const;
export const ACTIONS:ActionDef[]=[
  {
    "at": 0,
    "actor": "ana",
    "action": "play",
    "clip": "idle",
    "loop": true,
    "layer": -1
  },
  {
    "at": 0,
    "actor": "ben",
    "action": "play",
    "clip": "idle",
    "loop": true,
    "layer": -1
  },
  {
    "at": 0,
    "actor": "ana",
    "action": "pose",
    "control": "view",
    "value": "profile",
    "duration": 0
  },
  {
    "at": 0,
    "actor": "ben",
    "action": "pose",
    "control": "view",
    "value": "half",
    "duration": 0
  },
  {
    "at": 0,
    "actor": "ana",
    "action": "pose",
    "control": "emotion",
    "value": "happy",
    "duration": 0
  },
  {
    "at": 0,
    "actor": "ben",
    "action": "pose",
    "control": "emotion",
    "value": "calm",
    "duration": 0
  },
  {
    "at": 0,
    "actor": "ben",
    "action": "lookAt",
    "target": [
      1080,
      300
    ]
  },
  {
    "at": 0.4,
    "actor": "ana",
    "action": "walkTo",
    "x": 510,
    "duration": 2.6
  },
  {
    "at": 0.7,
    "actor": "ben",
    "action": "play",
    "clip": "think",
    "duration": 2.1,
    "fadeIn": 0.25,
    "fadeOut": 0.3
  },
  {
    "at": 3.25,
    "actor": "ana",
    "action": "pose",
    "control": "view",
    "value": "half",
    "duration": 0.35
  },
  {
    "at": 3.4,
    "actor": "ana",
    "action": "lookAt",
    "target": "ben"
  },
  {
    "at": 3.9,
    "actor": "ben",
    "action": "lookAt",
    "target": "ana"
  },
  {
    "at": 4.7,
    "actor": "ana",
    "action": "play",
    "clip": "wave",
    "duration": 1.55,
    "fadeIn": 0.2,
    "fadeOut": 0.25
  },
  {
    "at": 5.2,
    "actor": "ben",
    "action": "pose",
    "control": "view",
    "value": "profile",
    "duration": 0.3
  },
  {
    "at": 5.6,
    "actor": "ben",
    "action": "walkTo",
    "x": 790,
    "duration": 1.1
  },
  {
    "at": 6.95,
    "actor": "ben",
    "action": "pose",
    "control": "view",
    "value": "half",
    "duration": 0.35
  },
  {
    "at": 7.3,
    "action": "camera",
    "x": 650,
    "y": 365,
    "zoom": 1.06,
    "duration": 1.6
  },
  {
    "at": 7.45,
    "actor": "ben",
    "action": "play",
    "clip": "wave",
    "duration": 1.4,
    "fadeIn": 0.2,
    "fadeOut": 0.3
  },
  {
    "at": 9.1,
    "actor": "ben",
    "action": "pose",
    "control": "emotion",
    "value": "annoyed",
    "duration": 0.25
  },
  {
    "at": 9.4,
    "actor": "ben",
    "action": "play",
    "clip": "shrug",
    "duration": 1.5,
    "fadeIn": 0.15,
    "fadeOut": 0.3
  },
  {
    "at": 11.5,
    "actor": "ana",
    "action": "lookAt",
    "target": [
      1080,
      300
    ]
  },
  {
    "at": 11.8,
    "actor": "ana",
    "action": "play",
    "clip": "think",
    "duration": 1.7,
    "fadeIn": 0.25,
    "fadeOut": 0.3
  },
  {
    "at": 13.9,
    "actor": "ana",
    "action": "pose",
    "control": "emotion",
    "value": "determined",
    "duration": 0.25
  },
  {
    "at": 14.05,
    "actor": "ana",
    "action": "pose",
    "control": "view",
    "value": "half",
    "duration": 0.25
  },
  {
    "at": 14.4,
    "actor": "ana",
    "action": "play",
    "clip": "point",
    "duration": 1.8,
    "fadeIn": 0.2,
    "fadeOut": 0.35
  },
  {
    "at": 14.65,
    "actor": "ben",
    "action": "lookAt",
    "target": [
      1080,
      300
    ]
  },
  {
    "at": 16.5,
    "actor": "ben",
    "action": "pose",
    "control": "emotion",
    "value": "joy",
    "duration": 0.3
  },
  {
    "at": 16.75,
    "actor": "ben",
    "action": "lookAt",
    "target": "ana"
  },
  {
    "at": 17.1,
    "actor": "ben",
    "action": "play",
    "clip": "wave",
    "duration": 1.2,
    "fadeIn": 0.15,
    "fadeOut": 0.25
  },
  {
    "at": 17.4,
    "actor": "ana",
    "action": "lookAt",
    "target": "ben"
  },
  {
    "at": 18.1,
    "actor": "ana",
    "action": "pose",
    "control": "emotion",
    "value": "joy",
    "duration": 0.3
  },
  {
    "at": 18.7,
    "actor": "ana",
    "action": "play",
    "clip": "laugh",
    "duration": 1.35,
    "fadeIn": 0.2,
    "fadeOut": 0.25
  },
  {
    "at": 19.1,
    "actor": "ben",
    "action": "play",
    "clip": "laugh",
    "duration": 1.3,
    "fadeIn": 0.2,
    "fadeOut": 0.25
  },
  {
    "at": 21.1,
    "actor": "ana",
    "action": "lookAt",
    "target": null
  },
  {
    "at": 21.1,
    "actor": "ben",
    "action": "lookAt",
    "target": null
  },
  {
    "at": 21.15,
    "actor": "ana",
    "action": "pose",
    "control": "view",
    "value": "profile",
    "duration": 0.35
  },
  {
    "at": 21.15,
    "actor": "ben",
    "action": "pose",
    "control": "view",
    "value": "profile",
    "duration": 0.35
  },
  {
    "at": 21.6,
    "action": "camera",
    "x": 930,
    "y": 360,
    "zoom": 1,
    "duration": 4.8
  },
  {
    "at": 21.8,
    "actor": "ben",
    "action": "walkTo",
    "x": 1370,
    "duration": 3.65
  },
  {
    "at": 22.05,
    "actor": "ana",
    "action": "walkTo",
    "x": 1090,
    "duration": 3.65
  },
  {
    "at": 26.05,
    "actor": "ana",
    "action": "pose",
    "control": "view",
    "value": "half",
    "duration": 0.35
  },
  {
    "at": 26.05,
    "actor": "ben",
    "action": "pose",
    "control": "view",
    "value": "half",
    "duration": 0.35
  },
  {
    "at": 26.8,
    "actor": "ana",
    "action": "lookAt",
    "target": [
      1510,
      420
    ]
  },
  {
    "at": 26.8,
    "actor": "ben",
    "action": "lookAt",
    "target": [
      1510,
      420
    ]
  }
];
// Walking intervals and approximate foley cadence; refine against rendered contact frames.
export const WALKS=[{start:.4,end:3,cadence:.42},{start:5.6,end:6.7,cadence:.46},{start:21.8,end:25.45,cadence:.45},{start:22.05,end:25.7,cadence:.45}] as const;
