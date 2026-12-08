import type { ProductionAudioTrack } from '../../src/renderer/types';
import { schedulePluckNote, scheduleWarmPad } from '../../src/audio/audioEngine';

export function createAudioTrack(): ProductionAudioTrack {
  return {
    description: 'Ambient atmospheric cello pads and crystalline synaptic bell harmonics synced to each chapter.',
    schedule(ctx, dest, duration) {
      // Four slow meditative chord movements matching Perception, Memory, Imagination, Clarity
      scheduleWarmPad(ctx, dest, [110.0, 164.81, 261.63], 0.2, 11.2, 0.055);
      scheduleWarmPad(ctx, dest, [98.0, 146.83, 246.94], 11.0, 11.4, 0.058);
      scheduleWarmPad(ctx, dest, [130.81, 196.0, 293.66, 392.0], 22.0, 13.4, 0.055);
      scheduleWarmPad(ctx, dest, [110.0, 164.81, 220.0, 329.63], 34.8, Math.max(1, duration - 35.0), 0.052);

      // Crystalline synaptic chimes during Imagination act
      const chimes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      for (let i = 0; i < 22; i++) {
        const t = 22.4 + i * 0.56;
        if (t > 35.5) break;
        schedulePluckNote(ctx, dest, chimes[(i * 2) % chimes.length], t, 1.5, 0.055, 'sine');
      }

      // Soft chapter downbeat bells
      for (const chT of [0.5, 11.2, 22.2, 35.2]) {
        schedulePluckNote(ctx, dest, 220.0, chT, 2.8, 0.09, 'sine');
      }
    },
  };
}
