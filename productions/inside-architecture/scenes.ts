export const SHOTS = [
  {
    "id": "structure",
    "title": "Inside Architecture",
    "start": 0,
    "end": 8,
    "summary": "A sectional pavilion is revealed in a slow camera orbit."
  },
  {
    "id": "frame",
    "title": "01 / Structure",
    "start": 8,
    "end": 19,
    "summary": "Roof and cladding separate to expose the columns and beams."
  },
  {
    "id": "envelope",
    "title": "02 / Envelope",
    "start": 19,
    "end": 30,
    "summary": "Wall panels move out to reveal the interior."
  },
  {
    "id": "services",
    "title": "03 / Services",
    "start": 30,
    "end": 40,
    "summary": "A color-coded service route traces through the ceiling zone."
  },
  {
    "id": "assembly",
    "title": "The building as a system",
    "start": 40,
    "end": 50,
    "summary": "All layers return to form the architectural model."
  }
] as const;
export const ease=(x:number)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
export const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
