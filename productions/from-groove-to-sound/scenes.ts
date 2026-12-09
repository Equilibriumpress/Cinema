export const SHOTS = [
  {
    "id": "record",
    "title": "A record in motion",
    "start": 0,
    "end": 9,
    "summary": "A rotating record and tonearm establish the physical instrument."
  },
  {
    "id": "groove",
    "title": "01 / The groove",
    "start": 9,
    "end": 20,
    "summary": "A macro camera follows the two groove walls around a moving stylus."
  },
  {
    "id": "stylus",
    "title": "02 / The stylus",
    "start": 20,
    "end": 32,
    "summary": "The stylus moves laterally with the same groove function used by the signal trace."
  },
  {
    "id": "signal",
    "title": "03 / The electrical signal",
    "start": 32,
    "end": 44,
    "summary": "An exploded cartridge schematic and a synchronized phosphor trace reveal transduction."
  },
  {
    "id": "sound",
    "title": "From groove to sound",
    "start": 44,
    "end": 54,
    "summary": "The camera returns to the rotating record as a waveform resolves."
  }
] as const;
export const COPY = [
  "A record stores sound as variations in a spiral groove.",
  "The groove guides the tip of the stylus.",
  "In this mono example, groove motion moves the stylus sideways.",
  "A magnetic cartridge converts motion into an electrical signal.",
  "Amplification and a loudspeaker turn the signal into sound."
] as const;
