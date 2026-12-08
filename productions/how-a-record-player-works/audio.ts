import type { ProductionAudioTrack } from '../../src/renderer/types';
import {
  scheduleNoiseBurst,
  schedulePluckNote,
  scheduleWarmPad,
} from '../../src/audio/audioEngine';

export function createAudioTrack(): ProductionAudioTrack {
  return {
    description: 'Precision mechanical clicks during teardown, stylus needle-drop thump, subtle vinyl crackle, and warm Rhodes chords.',
    schedule(ctx, dest, duration) {
      // Subtle engineering room tone & motor hum
      scheduleWarmPad(ctx, dest, [110.0, 220.0], 0.2, 31.0, 0.025);

      // Mechanical latch clicks as layers explode and reassemble
      for (const clickT of [9.2, 11.4, 13.6, 15.4, 24.0, 26.2, 28.4]) {
        scheduleNoiseBurst(ctx, dest, clickT, 0.08, 2800, 4.0, 0.075, Math.round(clickT * 73));
      }

      // Authentic vinyl needle-drop thump at 32.4s!
      schedulePluckNote(ctx, dest, 72.0, 32.35, 0.22, 0.22, 'sine');
      scheduleNoiseBurst(ctx, dest, 32.35, 0.12, 900, 1.5, 0.14, 777);

      // Subtle warm vinyl surface crackle once stylus hits the groove (32.5..44s)
      for (let c = 0; c < 36; c++) {
        const crackT = 32.6 + c * 0.31;
        if (crackT > duration - 0.5) break;
        scheduleNoiseBurst(ctx, dest, crackT, 0.018, 4200, 3.5, 0.022, 1200 + c * 17);
      }

      // Warm analog Rhodes jazz chords bloom when record begins playing (32.6..44s)
      scheduleWarmPad(ctx, dest, [261.63, 329.63, 392.0, 493.88], 32.6, 4.2, 0.085); // Cmaj7
      scheduleWarmPad(ctx, dest, [220.0, 261.63, 329.63, 392.0], 36.4, 3.8, 0.085); // Am7
      scheduleWarmPad(ctx, dest, [174.61, 220.0, 261.63, 329.63], 39.8, Math.max(1, duration - 40.0), 0.08); // Fmaj7

      // Crisp rhythmic electric piano pulse across teardown
      const ticks = [293.66, 329.63, 392.0, 440.0];
      for (let i = 0; i < 20; i++) {
        const t = 1.5 + i * 1.45;
        if (t > 31.5) break;
        schedulePluckNote(ctx, dest, ticks[i % ticks.length], t, 0.45, 0.055, 'sine');
      }
    },
  };
}
