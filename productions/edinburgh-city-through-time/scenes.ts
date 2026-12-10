import type {TravelDirection} from '../_shared/geographic/cinematography';
import type {EditorialRecipe} from '../_shared/techniques/editorial';
export const DIRECTION:TravelDirection={
  "duration": 90,
  "arrivalEnd": 13,
  "finaleStart": 80,
  "openingHold": 3.5,
  "globeBlend": [
    8,
    10
  ],
  "finalDistance": 1.65,
  "finalCopy": "From Castle Rock to the winter lights of Princes Street.",
  "assetId": "edinburgh-city-through-time",
  "shots": [
    {
      "start": 13,
      "end": 23,
      "distance": 0.3,
      "tilt": 43,
      "bearings": [
        -28,
        12
      ],
      "photo": [
        4,
        8.5
      ],
      "transition": "dissolve",
      "copy": "A fortress above the Old Town."
    },
    {
      "start": 23,
      "end": 48,
      "distance": 0.23,
      "tilt": 44,
      "bearings": [
        22,
        -18
      ],
      "photo": [
        1.2,
        12
      ],
      "transition": "dissolve",
      "copy": "Old Town and Waverley Bridge, c. 1870–1890."
    },
    {
      "start": 48,
      "end": 63,
      "distance": 0.19,
      "tilt": 39,
      "bearings": [
        -14,
        21
      ],
      "photo": [
        3,
        12.5
      ],
      "transition": "sweep",
      "copy": "Follow the historic spine of the Old Town."
    },
    {
      "start": 63,
      "end": 80,
      "distance": 0.24,
      "tilt": 38,
      "bearings": [
        20,
        -10
      ],
      "photo": [
        2.5,
        15
      ],
      "transition": "dissolve",
      "copy": "Princes Street Gardens, December 2024."
    }
  ]
};
export const EDITORIAL:EditorialRecipe={archive:{archive:{date:'c. 1870–1890',label:'OLD TOWN & WAVERLEY BRIDGE',catalog:'RIJKSMUSEUM · RP-F-F00877-C',margin:92}},montage:{christmas:{alternateId:'christmas-alt',split:.52,blend:.10}},buildingReveal:[13,16.5]};
