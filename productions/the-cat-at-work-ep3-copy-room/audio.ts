import type { ProductionAudioTrack } from '../../src/renderer/types';
import {
  scheduleNoiseBurst,
  schedulePluckNote,
  scheduleWarmPad,
} from '../../src/audio/audioEngine';

export function createAudioTrack(): ProductionAudioTrack {
  return {
    description: 'Jaunty swing bassline, photocopier scan-bar sweeps, escalating 999-copy clatter, alarm pips, steam hiss release, and cozy box-fort finale chord.',
    schedule(ctx, dest, duration) {
      // Swing copy-room walking bassline (0..26.0s)
      const bass = [130.81, 164.81, 196.0, 233.08, 220.0, 196.0, 164.81, 146.83];
      for (let b = 0; b < 58; b++) {
        const t = 0.35 + b * 0.44;
        if (t > 25.8) break;
        schedulePluckNote(ctx, dest, bass[b % bass.length], t, 0.24, 0.115, 'triangle');
      }

      // Red GO button click + smooth Act I scan hum (3.2..6.5s)
      scheduleNoiseBurst(ctx, dest, 3.3, 0.04, 2400, 5.0, 0.1, 3100);
      schedulePluckNote(ctx, dest, 523.25, 3.4, 0.4, 0.08, 'sine');
      schedulePluckNote(ctx, dest, 659.25, 4.8, 0.5, 0.08, 'sine');

      // Runaway 999 paper-feed clatter & rhythmic alert pips (8.3..22.2s)
      for (let k = 0; k < 84; k++) {
        const t = 8.4 + k * 0.16;
        if (t > 22.0) break;
        scheduleNoiseBurst(ctx, dest, t, 0.045, 2200 + (k % 4) * 450, 3.6, 0.068, 3200 + k);
        if (k % 5 === 0) {
          schedulePluckNote(ctx, dest, k % 10 === 0 ? 880 : 1174.66, t, 0.14, 0.075, 'sine');
        }
      }

      // Emergency STOP lever yank + steam vent hiss (22.0..24.5s)
      scheduleNoiseBurst(ctx, dest, 22.1, 0.09, 420, 1.8, 0.16, 3500);
      scheduleNoiseBurst(ctx, dest, 22.6, 0.9, 3200, 1.1, 0.095, 3501);

      // Happy hop into the A4 cardboard box + cozy finale chord (26.5..36s)
      schedulePluckNote(ctx, dest, 392.0, 26.5, 0.25, 0.1, 'triangle');
      schedulePluckNote(ctx, dest, 523.25, 27.1, 0.35, 0.11, 'triangle');
      schedulePluckNote(ctx, dest, 659.25, 27.6, 0.5, 0.11, 'sine');
      schedulePluckNote(ctx, dest, 783.99, 28.0, 1.2, 0.12, 'sine');
      scheduleWarmPad(ctx, dest, [130.81, 196.0, 261.63, 329.63], 28.2, Math.max(1, duration - 28.6), 0.065);
    },
  };
}
