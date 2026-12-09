export const SHOTS = [
  {
    "id": "opening",
    "title": "A watch without a battery",
    "start": 0,
    "end": 7,
    "summary": "A brass and steel movement rotates slowly under studio lighting."
  },
  {
    "id": "stored-energy",
    "title": "01 / Store energy",
    "start": 7,
    "end": 16,
    "summary": "The barrel rises to reveal the coiled mainspring."
  },
  {
    "id": "gear-train",
    "title": "02 / Transmit energy",
    "start": 16,
    "end": 26,
    "summary": "A schematic gear train separates vertically and returns into mesh."
  },
  {
    "id": "regulation",
    "title": "03 / Regulate energy",
    "start": 26,
    "end": 37,
    "summary": "The escape wheel and oscillating balance receive the spotlight; the coupling is simplified."
  },
  {
    "id": "resolution",
    "title": "The art of time",
    "start": 37,
    "end": 48,
    "summary": "The model reassembles and the three systems are named together."
  }
] as const;
export const COPY = [
 ['THE ART OF TIME','A mechanical watch needs no battery.'],
 ['01 / STORED ENERGY','Winding coils the mainspring. Its tension drives the movement.'],
 ['02 / TRANSMISSION','The gear train transfers rotation at different speeds.'],
 ['03 / REGULATION','The escapement meters energy; the balance oscillates.'],
 ['THE ART OF TIME','Store energy. Transmit motion. Regulate the release.']
] as const;
export const smooth=(x:number)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
export const ramp=(t:number,a:number,b:number)=>smooth((t-a)/(b-a));
