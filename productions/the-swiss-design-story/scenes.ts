export const SHOTS = [
  {
    "id": "grid",
    "title": "Order before decoration",
    "start": 0,
    "end": 8,
    "summary": "A cream grid assembles into a bold Swiss-style title."
  },
  {
    "id": "type",
    "title": "Typography as structure",
    "start": 8,
    "end": 19,
    "summary": "Three typographic weights align on a shared baseline."
  },
  {
    "id": "asymmetry",
    "title": "Asymmetry and hierarchy",
    "start": 19,
    "end": 30,
    "summary": "A red circle and staggered blocks demonstrate asymmetrical balance."
  },
  {
    "id": "space",
    "title": "Space as an active element",
    "start": 30,
    "end": 41,
    "summary": "A dense composition opens into a restrained poster."
  },
  {
    "id": "poster",
    "title": "The Swiss Design Story",
    "start": 41,
    "end": 50,
    "summary": "The elements resolve into an original poster."
  }
] as const;
export const ease=(x:number)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
export const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
