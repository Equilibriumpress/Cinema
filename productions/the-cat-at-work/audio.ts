import type { ProductionAudioTrack } from '../../src/renderer/types';
import {
  scheduleNoiseBurst,
  schedulePluckNote,
  scheduleWarmPad,
} from '../../src/audio/audioEngine';

export function createAudioTrack(): ProductionAudioTrack {
  return {
    description: 'Jaunty pizzicato cartoon bassline, frantic typewriter key clacks, mug-wobble slide tones, and cozy purr.',
    schedule(ctx, dest, duration) {
      // Jaunty walking pizzicato bassline during office workday (0..27s)
      const walkNotes = [130.81, 164.81, 196.0, 220.0, 196.0, 164.81, 146.83, 196.0];
      for (let beat = 0; beat < 62; beat++) {
        const t = 0.4 + beat * 0.43;
        if (t > 27.0) break;
        schedulePluckNote(ctx, dest, walkNotes[beat % walkNotes.length], t, 0.24, 0.12, 'triangle');
      }

      // Frantic vintage typewriter clacks & carriage return bell during Inbox Frenzy (8..17s)
      for (let k = 0; k < 72; k++) {
        const t = 8.1 + k * 0.12;
        if (t > 16.8) break;
        scheduleNoiseBurst(ctx, dest, t, 0.035, 2900 + (k % 5) * 320, 4.2, 0.065, 1400 + k);
      }
      schedulePluckNote(ctx, dest, 2093, 12.6, 0.6, 0.11, 'sine');
      schedulePluckNote(ctx, dest, 2093, 16.6, 0.7, 0.12, 'sine');

      // Playful cartoon high whistle pips during Laser Dot & Coffee Mug Crisis (17.5..25.5s)
      const pips = [587.33, 783.99, 987.77, 1174.66, 880.0, 659.25];
      for (let p = 0; p < 14; p++) {
        const t = 17.6 + p * 0.52;
        if (t > 25.2) break;
        schedulePluckNote(ctx, dest, pips[p % pips.length], t, 0.18, 0.085, 'sine');
      }

      // 5:00 PM bell chime + cozy warm purr lullaby chord (27..36s)
      schedulePluckNote(ctx, dest, 1046.5, 27.1, 1.4, 0.12, 'sine');
      scheduleWarmPad(ctx, dest, [130.81, 196.0, 261.63, 329.63], 27.6, Math.max(1, duration - 28.0), 0.062);
    },
  };
}
