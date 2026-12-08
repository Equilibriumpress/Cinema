---
name: sound-design
title: Sound Design & Audio Sync
role: Procedural Web Audio Synthesis, Foley Timing & Offline AAC Export
version: "1.0.0"
---

# Sound Design & Audio Sync Skill

Cinema Studio synthesizes soundtracks, ambience, and frame-accurate foley procedurally using the Web Audio API—requiring zero external copyrighted audio files and supporting deterministic offline rendering for MP4 AAC muxing.

## Audio Contract (`productions/<slug>/audio.ts`)
Export `createAudioTrack(): ProductionAudioTrack` with a single `schedule(ctx: BaseAudioContext, destination: AudioNode, duration: number)` method.

Because `BaseAudioContext` is shared by both live `AudioContext` and `OfflineAudioContext`:
- **Live Playback** pre-renders the full production soundtrack once into an `AudioBuffer` via `OfflineAudioContext` so play, pause, scrub, seek, and mute remain 100% phase-accurate with the visual playhead!
- **MP4 Export** encodes that exact same stereo PCM `AudioBuffer` through WebCodecs `AudioEncoder` (AAC `mp4a.40.2`) and muxes it into the final `.mp4` container!

## Composition Guidelines
- **Headroom & Loudness**: Route all voices through a master `DynamicsCompressorNode` and target peak levels around `-2 dBFS` (`gain <= 0.72`) to prevent clipping.
- **3-Layer Film Mix**:
  1. **Atmospheric Bed** (low-level filtered noise or warm harmonic pad, `-24 dB` to `-18 dB`).
  2. **Musical Motif** (tempo-locked plucked/bell/marimba/pad chords aligned to scene transitions).
  3. **Synchronized Foley Cues** (exact timestamp alignment with visual beats: paper folds, brush sweeps, train chugs, vinyl needle drop, cartoon pops).
- **Clean Fades**: Apply 0.4s fade-in at `t = 0` and 1.2s fade-out before `t = duration` to eliminate clicks.
