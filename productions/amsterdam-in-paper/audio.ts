import type { ProductionAudioTrack } from '../../src/renderer/types';
import {
  scheduleNoiseBurst,
  schedulePluckNote,
  scheduleWarmPad,
} from '../../src/audio/audioEngine';

export function createAudioTrack(): ProductionAudioTrack {
  return {
    description: 'Plucked chamber lute arpeggios, crisp paper-crease foley, Dutch bicycle bell, and warm twilight chords.',
    schedule(ctx, dest, duration) {
      // Warm harmonic bed across four acts (D major -> Bm7 -> Gmaj7 -> Dmaj9)
      scheduleWarmPad(ctx, dest, [146.83, 220.0, 293.66], 0.2, 10.5, 0.045);
      scheduleWarmPad(ctx, dest, [123.47, 185.0, 293.66], 10.0, 12.0, 0.048);
      scheduleWarmPad(ctx, dest, [196.0, 246.94, 369.99], 21.5, 13.0, 0.052);
      scheduleWarmPad(ctx, dest, [146.83, 220.0, 329.63], 33.8, Math.max(1, duration - 34.0), 0.045);

      // Gentle Dutch music-box / lute arpeggio
      const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25];
      const pattern = [0, 2, 3, 5, 3, 2, 1, 4, 2, 3, 6, 5];
      for (let step = 0; step < Math.floor(duration * 1.8); step++) {
        const t = 1.2 + step * 0.54;
        if (t > duration - 2.0) break;
        const note = scale[pattern[step % pattern.length]];
        schedulePluckNote(ctx, dest, note, t, 0.85, 0.09, 'triangle');
      }

      // Paper folio opening & closing foley
      scheduleNoiseBurst(ctx, dest, 0.9, 1.3, 1450, 1.6, 0.09, 101);
      scheduleNoiseBurst(ctx, dest, 37.6, 1.4, 1200, 1.8, 0.08, 202);

      // Staggered paper crease pops as the 7 canal houses unfold
      for (let i = 0; i < 7; i++) {
        const foldT = 5.6 + i * 0.88;
        scheduleNoiseBurst(ctx, dest, foldT, 0.22, 2200 + i * 160, 2.6, 0.065, 300 + i);
      }

      // Two cheerful Dutch bicycle bell chimes as cyclist crosses the bridge
      for (const bellT of [23.2, 23.48]) {
        schedulePluckNote(ctx, dest, 1760, bellT, 0.55, 0.11, 'sine');
        schedulePluckNote(ctx, dest, 2637, bellT, 0.35, 0.06, 'sine');
      }
    },
  };
}
