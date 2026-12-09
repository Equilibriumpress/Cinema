import type {TravelDirection} from '../_shared/geographic/cinematography';
export const DIRECTION:TravelDirection={
  "duration": 80,
  "arrivalEnd": 13,
  "finaleStart": 70,
  "shots": [
    {
      "start": 13,
      "end": 25,
      "distance": 0.33,
      "tilt": 48,
      "bearings": [
        -25,
        12
      ],
      "photo": [
        4.5,
        9.5
      ],
      "transition": "dissolve",
      "copy": "Start in Ortisei, in Val Gardena."
    },
    {
      "start": 25,
      "end": 40,
      "distance": 0.27,
      "tilt": 54,
      "bearings": [
        10,
        43
      ],
      "photo": [
        6.2,
        11.4
      ],
      "transition": "sweep",
      "copy": "Follow the road up to Passo Gardena."
    },
    {
      "start": 40,
      "end": 57,
      "distance": 0.27,
      "tilt": 49,
      "bearings": [
        -30,
        23
      ],
      "photo": [
        6.4,
        13.3
      ],
      "transition": "dissolve",
      "copy": "Cross Passo Giau beneath Ra Gusela."
    },
    {
      "start": 57,
      "end": 70,
      "distance": 0.32,
      "tilt": 38,
      "bearings": [
        32,
        -10
      ],
      "photo": [
        4.3,
        10.2
      ],
      "transition": "iris",
      "copy": "Finish on the shores of Lago di Braies."
    }
  ],
  "openingHold": 3.7,
  "globeBlend": [
    7.4,
    9.4
  ],
  "finalDistance": 2.45,
  "finalCopy": "Four stops through the Dolomites.",
  "assetId": "dolomites-geographic-road-r2"
};
export const SHOTS=[
  {
    "id": "arrival",
    "title": "The Dolomites",
    "start": 0,
    "end": 13,
    "summary": "Authentic photo opening, globe-to-region arrival."
  },
  {
    "id": "ortisei",
    "title": "Ortisei",
    "start": 13,
    "end": 25,
    "summary": "Start in Ortisei, in Val Gardena."
  },
  {
    "id": "gardena",
    "title": "Passo Gardena",
    "start": 25,
    "end": 40,
    "summary": "Follow the road up to Passo Gardena."
  },
  {
    "id": "giau",
    "title": "Passo Giau",
    "start": 40,
    "end": 57,
    "summary": "Cross Passo Giau beneath Ra Gusela."
  },
  {
    "id": "braies",
    "title": "Lago di Braies",
    "start": 57,
    "end": 70,
    "summary": "Finish on the shores of Lago di Braies."
  },
  {
    "id": "finale",
    "title": "The Dolomites",
    "start": 70,
    "end": 80,
    "summary": "Four stops through the Dolomites."
  }
] as const;
