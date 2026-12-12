import type {TravelDirection} from '../_shared/geographic/cinematography';
export const DIRECTION:TravelDirection={
  "duration": 70,
  "arrivalEnd": 12,
  "finaleStart": 60,
  "shots": [
    {
      "start": 12,
      "end": 24,
      "distance": 0.24,
      "tilt": 42,
      "bearings": [
        -18,
        16
      ],
      "photo": [
        4.2,
        9.3
      ],
      "transition": "dissolve",
      "copy": "Discover Alfama's hills and terracotta rooftops."
    },
    {
      "start": 24,
      "end": 36,
      "distance": 0.19,
      "tilt": 40,
      "bearings": [
        14,
        -18
      ],
      "photo": [
        3.6,
        9.2
      ],
      "transition": "dissolve",
      "copy": "Ride through the old quarter on Tram 28."
    },
    {
      "start": 36,
      "end": 47,
      "distance": 0.27,
      "tilt": 32,
      "bearings": [
        -10,
        20
      ],
      "photo": [
        3.3,
        8.5
      ],
      "transition": "dissolve",
      "copy": "Explore the arcades of Praça do Comércio."
    },
    {
      "start": 47,
      "end": 60,
      "distance": 0.3,
      "tilt": 42,
      "bearings": [
        18,
        8
      ],
      "photo": [
        4.4,
        10.5
      ],
      "transition": "dissolve",
      "copy": "Belém Tower stands beside the Tagus."
    }
  ],
  "openingHold": 2.2,
  "globeBlend": [
    6.5,
    8.5
  ],
  "finalDistance": 2.55,
  "finalCopy": "Alfama, Tram 28, Baixa and Belém along the Tagus.",
  "assetId": "lisbon-geographic-city-r2",
  "referenceCut": true,
  "supplementId": "lisbon-geographic-city-r3"
};
export const SHOTS=[
  {
    "id": "arrival",
    "title": "Lisbon",
    "start": 0,
    "end": 12,
    "summary": "Visible globe opening, continuous arrival from regional map to destination."
  },
  {
    "id": "alfama",
    "title": "Alfama",
    "start": 12,
    "end": 24,
    "summary": "Discover Alfama's hills and terracotta rooftops."
  },
  {
    "id": "tram",
    "title": "Tram 28",
    "start": 24,
    "end": 36,
    "summary": "Ride through the old quarter on Tram 28."
  },
  {
    "id": "baixa",
    "title": "Baixa",
    "start": 36,
    "end": 47,
    "summary": "Explore the arcades of Praça do Comércio."
  },
  {
    "id": "belem",
    "title": "Belém Tower",
    "start": 47,
    "end": 60,
    "summary": "Belém Tower stands beside the Tagus."
  },
  {
    "id": "finale",
    "title": "Lisbon",
    "start": 60,
    "end": 70,
    "summary": "Fitted overview of the four city landmarks."
  }
] as const;
