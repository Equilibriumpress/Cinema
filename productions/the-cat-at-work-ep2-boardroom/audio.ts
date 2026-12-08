import type { ProductionAudioTrack } from '../../src/renderer/types';
import {
  scheduleNoiseBurst,
  schedulePluckNote,
  scheduleWarmPad,
} from '../../src/audio/audioEngine';

export function createAudioTrack(): ProductionAudioTrack {
  return {
    description: 'Ragtime pizzicato bassline, wooden pointer taps, springy chart boings, shadow-puppet xylophone arpeggios, and APPROVED stamp fanfare.',
    schedule(ctx, dest, duration) {
      // Ragtime conference-room walking bassline (0..26.5s)
      const bass = [146.83, 185.0, 220.0, 246.94, 220.0, 185.0, 164.81, 220.0];
      for (let b = 0; b < 60; b++) {
        const t = 0.35 + b * 0.44;
        if (t > 26.4) break;
        schedulePluckNote(ctx, dest, bass[b % bass.length], t, 0.24, 0.115, 'triangle');
      }

      // Wooden pointer rhythm taps during Act I pitch (1.2..7.6s)
      for (let k = 0; k < 10; k++) {
        const t = 1.4 + k * 0.65;
        scheduleNoiseBurst(ctx, dest, t, 0.03, 1800 + (k % 3) * 280, 5.5, 0.075, 2200 + k);
      }

      // Runaway bar-chart whack & rubber spring boings (8.4..15.5s)
      scheduleNoiseBurst(ctx, dest, 8.55, 0.06, 900, 2.2, 0.14, 2300);
      const boings = [220, 330, 440, 587.33, 493.88, 392, 523.25, 440];
      for (let i = 0; i < 14; i++) {
        const t = 8.7 + i * 0.45;
        if (t > 15.8) break;
        schedulePluckNote(ctx, dest, boings[i % boings.length], t, 0.22, 0.09, 'sine');
      }

      // Projector click & playful shadow-puppet xylophone arpeggios (17.2..25.8s)
      scheduleNoiseBurst(ctx, dest, 17.0, 0.04, 2600, 6.0, 0.1, 2400);
      const puppetNotes = [523.25, 659.25, 783.99, 1046.5, 880.0, 659.25, 587.33, 783.99];
      for (let p = 0; p < 22; p++) {
        const t = 17.5 + p * 0.36;
        if (t > 25.8) break;
        schedulePluckNote(ctx, dest, puppetNotes[p % puppetNotes.length], t, 0.16, 0.085, 'sine');
      }

      // Giant APPROVED! stamp thump + celebratory brassy major chord (26.8..36s)
      scheduleNoiseBurst(ctx, dest, 26.85, 0.12, 240, 1.5, 0.19, 2500);
      schedulePluckNote(ctx, dest, 523.25, 27.1, 0.5, 0.12, 'triangle');
      schedulePluckNote(ctx, dest, 659.25, 27.28, 0.5, 0.12, 'triangle');
      schedulePluckNote(ctx, dest, 783.99, 27.46, 0.7, 0.13, 'triangle');
      schedulePluckNote(ctx, dest, 1046.5, 27.68, 1.5, 0.14, 'sine');
      scheduleWarmPad(ctx, dest, [146.83, 220.0, 293.66, 369.99], 27.8, Math.max(1, duration - 28.2), 0.068);
    },
  };
}
