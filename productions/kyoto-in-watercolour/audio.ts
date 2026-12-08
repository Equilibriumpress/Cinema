import type { ProductionAudioTrack } from '../../src/renderer/types';
import {
  scheduleNoiseBurst,
  schedulePluckNote,
  scheduleWarmPad,
} from '../../src/audio/audioEngine';

export function createAudioTrack(): ProductionAudioTrack {
  return {
    description: 'Japanese Yo pentatonic koto plucks, gentle rain wash, and resonant bronze temple bell.',
    schedule(ctx, dest, duration) {
      // Soft ambient rain shimmer across the street
      for (let s = 0; s < Math.floor(duration / 4); s++) {
        scheduleNoiseBurst(ctx, dest, s * 4.0, 4.4, 2400, 0.9, 0.018, 500 + s);
      }

      // Warm open-fifth dusk harmonic pads
      scheduleWarmPad(ctx, dest, [146.83, 220.0, 329.63], 0.5, 16.0, 0.036);
      scheduleWarmPad(ctx, dest, [164.81, 220.0, 329.63], 15.5, 14.0, 0.04);
      scheduleWarmPad(ctx, dest, [146.83, 220.0, 293.66], 28.5, Math.max(1, duration - 29.0), 0.042);

      // Pentatonic koto plucks (D, E, G, A, B, D5)
      const yoScale = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33];
      const melody = [0, 2, 3, 5, 3, 2, 1, 0, 3, 4, 5, 3, 2, 1];
      for (let i = 0; i < 34; i++) {
        const t = 1.6 + i * 1.08;
        if (t > duration - 2.4) break;
        const freq = yoScale[melody[i % melody.length]];
        schedulePluckNote(ctx, dest, freq, t, 1.35, 0.095, 'triangle');
      }

      // Soft brush sweeps synchronized to pagoda ink strokes
      for (let b = 0; b < 5; b++) {
        scheduleNoiseBurst(ctx, dest, 9.0 + b * 1.35, 0.35, 1700, 2.2, 0.045, 700 + b);
      }

      // Distant bronze temple bell at dusk lanterns reveal
      schedulePluckNote(ctx, dest, 196.0, 30.2, 4.5, 0.14, 'sine');
      schedulePluckNote(ctx, dest, 392.0 * 1.49, 30.2, 3.2, 0.05, 'sine');
    },
  };
}
