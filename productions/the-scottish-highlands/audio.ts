import type { ProductionAudioTrack } from '../../src/renderer/types';
import {
  scheduleNoiseBurst,
  schedulePluckNote,
  scheduleWarmPad,
} from '../../src/audio/audioEngine';

export function createAudioTrack(): ProductionAudioTrack {
  return {
    description: 'Highland open-fifth drone, silkscreen squeegee sweeps, rhythmic steam locomotive chug, and distant whistle.',
    schedule(ctx, dest, duration) {
      // Highland open-fifth drone (A2 + E3 + A3)
      scheduleWarmPad(ctx, dest, [110.0, 164.81, 220.0], 0.3, 18.0, 0.048);
      scheduleWarmPad(ctx, dest, [110.0, 164.81, 246.94], 17.5, Math.max(1, duration - 18.0), 0.052);

      // Ink squeegee passes during plate printing (Acts I & II)
      for (const swT of [0.4, 2.3, 4.1, 5.9, 9.6]) {
        scheduleNoiseBurst(ctx, dest, swT, 0.65, 950, 1.3, 0.07, Math.round(swT * 100));
      }

      // Rhythmic Jacobite steam locomotive chug across the viaduct (16.8s..32s)
      for (let step = 0; step < 52; step++) {
        const chugT = 17.0 + step * 0.28;
        if (chugT > 32.0) break;
        const accent = step % 4 === 0 ? 0.08 : 0.042;
        scheduleNoiseBurst(ctx, dest, chugT, 0.14, 620 + (step % 4) * 140, 2.4, accent, 900 + step);
      }

      // Distant warm two-tone railway steam whistle at 20.5s
      scheduleWarmPad(ctx, dest, [440.0, 554.37], 20.4, 1.9, 0.058);

      // Folk harp highland cadence
      const folkNotes = [220, 246.94, 293.66, 329.63, 392.0, 440.0];
      const seq = [0, 3, 5, 4, 3, 2, 0, 2, 3, 5];
      for (let i = 0; i < 24; i++) {
        const t = 2.0 + i * 1.42;
        if (t > duration - 2.0) break;
        schedulePluckNote(ctx, dest, folkNotes[seq[i % seq.length]], t, 1.2, 0.075, 'triangle');
      }
    },
  };
}
