export const DURATION=40;
export const SHOTS=[
  {
    "id": "single",
    "title": "One input",
    "start": 0,
    "end": 8,
    "summary": "One excitatory input raises the voltage, but stays below threshold."
  },
  {
    "id": "spatial",
    "title": "Inputs combine",
    "start": 8,
    "end": 16,
    "summary": "Two excitatory inputs arriving close together may reach threshold."
  },
  {
    "id": "inhibition",
    "title": "Inhibition matters",
    "start": 16,
    "end": 24,
    "summary": "An inhibitory input reduces excitation in this example."
  },
  {
    "id": "temporal",
    "title": "Timing matters",
    "start": 24,
    "end": 32,
    "summary": "Closely spaced inputs at one synapse can add together."
  },
  {
    "id": "recap",
    "title": "The balance of signals",
    "start": 32,
    "end": 40,
    "summary": "Neurons integrate incoming signals. The balance and timing influence whether they fire."
  }
] as const;
