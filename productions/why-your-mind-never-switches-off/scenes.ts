export const scenes = [
  {
    "id": "night",
    "title": "The restless mind",
    "start": 0,
    "end": 10,
    "summary": "At night, Mara is awake in bed. Her gaze moves toward the clock.",
    "caption": "Your body is tired.\nYour mind is still working."
  },
  {
    "id": "kitchen",
    "title": "Too many thoughts",
    "start": 10,
    "end": 20,
    "summary": "Mara sits at the kitchen table, looks from her list to her phone, then puts it down.",
    "caption": "Unfinished tasks keep\nasking for attention."
  },
  {
    "id": "street",
    "title": "Constant stimulation",
    "start": 20,
    "end": 35,
    "summary": "Mara walks past shops and other pedestrians, then stops and lowers her phone.",
    "caption": "Messages, noise, decisions.\nEven ordinary days add up."
  },
  {
    "id": "park",
    "title": "Finding stillness",
    "start": 35,
    "end": 50,
    "summary": "Mara rests on a park bench, lowers her shoulders and follows a drifting leaf.",
    "caption": "Give yourself a moment\nwithout another task."
  },
  {
    "id": "window",
    "title": "A different rhythm",
    "start": 50,
    "end": 60,
    "summary": "At home, Mara opens the curtain and looks outside, breathing quietly.",
    "caption": "Write down one next step.\nLeave the rest for tomorrow."
  }
] as const;
export const sceneAt = (t: number) => scenes.find(s => t < s.end) ?? scenes[scenes.length - 1];
