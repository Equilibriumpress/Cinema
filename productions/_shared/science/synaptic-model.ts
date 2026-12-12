// Conceptual normalized signal integration; NOT a biophysical model or measured trace.
export type SynapticEvent={at:number;amplitude:number;input:0|1|2};
export type Scenario={id:string;title:string;copy:string;events:readonly SynapticEvent[]};
export const THRESHOLD=1,MODEL_END=4;
export const SCENARIOS:readonly Scenario[]=[
  {
    "id": "single",
    "title": "One input",
    "copy": "One excitatory input raises the voltage, but stays below threshold.",
    "events": [
      {
        "at": 0.9,
        "amplitude": 0.66,
        "input": 0
      }
    ]
  },
  {
    "id": "spatial",
    "title": "Inputs combine",
    "copy": "Two excitatory inputs arriving close together may reach threshold.",
    "events": [
      {
        "at": 0.9,
        "amplitude": 0.66,
        "input": 0
      },
      {
        "at": 1.04,
        "amplitude": 0.64,
        "input": 1
      }
    ]
  },
  {
    "id": "inhibition",
    "title": "Inhibition matters",
    "copy": "An inhibitory input reduces excitation in this example.",
    "events": [
      {
        "at": 0.9,
        "amplitude": 0.66,
        "input": 0
      },
      {
        "at": 1.04,
        "amplitude": 0.64,
        "input": 1
      },
      {
        "at": 0.96,
        "amplitude": -0.57,
        "input": 2
      }
    ]
  },
  {
    "id": "temporal",
    "title": "Timing matters",
    "copy": "Closely spaced inputs at one synapse can add together.",
    "events": [
      {
        "at": 0.9,
        "amplitude": 0.66,
        "input": 0
      },
      {
        "at": 1.18,
        "amplitude": 0.66,
        "input": 0
      }
    ]
  }
];
export function response(elapsed:number){return elapsed<=0?0:(Math.exp(-elapsed/.8)-Math.exp(-elapsed/.18))/.501;}
export function voltage(s:Scenario,t:number){return s.events.reduce((sum,e)=>sum+e.amplitude*response(t-e.at),0);}
export function crossing(s:Scenario):number|null{
 // Fixed grid, independent of render time and frame rate.
 for(let i=0;i<=4000;i++){const t=i/1000;if(voltage(s,t)>=THRESHOLD)return t;}
 return null;
}
export function peak(s:Scenario){let v=0;for(let i=0;i<=400;i++)v=Math.max(v,voltage(s,i/100));return v;}
