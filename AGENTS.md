# AGENTS.md — Cinema Studio Production Guide for External Coding Agents

Welcome to **Cinema Studio**, a standalone, browser-rendered cinematic production platform inspired by the deterministic filmmaking architecture of [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar).

This repository is engineered so that an external coding agent—specifically **ChatGPT connected via GitHub**—acts as the creative director, filmmaker, animation programmer, sound designer, and reviewer. Cinema Studio itself requires no integrated LLM, no backend server, and no manual UI authoring: every film you commit under `productions/` is automatically discovered at build time by Vite and becomes immediately playable and exportable to MP4 inside the browser.

---

## Core Architectural Principle

> **Every frame is a deterministic pure function of absolute timestamp `t` (in seconds).**

Never drive animations with `requestAnimationFrame` deltas (`x += 0.01`) or unseeded `Math.random()`. Both live timeline scrubbing and frame-by-frame WebCodecs MP4 export invoke the exact same `renderFrame(time, context)` function. Given the same timestamp `t`, the visual output must be bit-for-bit reproducible.

---

## Mandatory 15-Step Production Workflow

Follow these steps in order whenever creating a new film, short, or series episode:

1. **Read `AGENTS.md`** (this file) to confirm repository conventions, directory layout, and deterministic rendering rules.
2. **Identify the requested production or series**:
   - Check whether the film is standalone (`seriesId: null`) or belongs to an existing series under `series/<series-id>/`.
   - If it belongs to a series, read `series/<series-id>/series.json` and `series/<series-id>/director.md` first.
3. **Read the applicable Agent Skills**:
   - Always read `skills/director/SKILL.md` (Creative Director) and `skills/cinematography/SKILL.md` (Cinematic Production).
   - Read `skills/animation/SKILL.md` for deterministic motion/camera helpers and `skills/sound-design/SKILL.md` for procedural Web Audio scoring.
   - If creating a series episode, read `skills/series-director/SKILL.md`.
   - If inventing a new visual language, read `skills/style-development/SKILL.md`.
4. **Select an existing Style Package or develop a new one**:
   - Inspect `styles/upstream/catalog.json` (99 cataloged upstream Lemo-Opuscar styles) and `styles/custom/*/style.json` (custom Studio Style Packages).
   - Match the chosen style's rendering adapter (`canvas2d`, `threejs`, `webgl`, `svg`, or `html-css`).
   - If no existing style fits, create a reusable package under `styles/custom/<style-slug>/` following `STYLE-PACKAGE.md`.
5. **Inspect relevant Original Showcase productions**:
   - Review `showcase/catalog.json` and any adapted upstream demos in `public/upstream/demos/<slug>/` to study authentic pacing, composition, typography, and rendering craftsmanship.
6. **Write a Director Treatment (`productions/<slug>/treatment.md`)**:
   - Define premise, emotional arc, visual palette, camera language, scene-by-scene timing sheet (down to exact second ranges), audio cues, and opening/closing hooks before writing rendering code.
7. **Implement the browser-renderable production**:
   - Create `productions/<slug>/scenes.ts` (typed scene timeline, palette, deterministic PRNG helpers, subtitles data).
   - Create `productions/<slug>/render.ts` exporting `createRenderer(): ProductionRenderer` with `initialize(context)`, `renderFrame(time, context)`, `resize(width, height)`, and `dispose()`.
   - Create `productions/<slug>/audio.ts` exporting `createAudioTrack(): ProductionAudioTrack` using procedural Web Audio synthesis (works in both live `AudioContext` and `OfflineAudioContext` for MP4 AAC muxing).
   - Create `productions/<slug>/subtitles.srt` synchronized to the scene timeline.
8. **Add local assets and licensing information**:
   - Prefer procedural geometry, Canvas 2D/WebGL shaders, SVG paths, and Web Audio synthesis so productions have zero broken remote URLs.
   - Any external fonts, textures, or media placed inside `productions/<slug>/assets/` must be openly licensed and documented in `production.json` (`licensing`) and `LICENSES.md`.
9. **Create the Production Manifest (`productions/<slug>/production.json`) and Publication Metadata (`productions/<slug>/metadata.json`)**:
   - Conform strictly to the versioned schema in `PRODUCTION.md`.
   - Set exact `width`, `height`, `fps`, `duration`, `aspectRatio`, `styleId`, `rendererId`, and `scenes`.
10. **Verify automatic registration**:
    - Do **not** edit `src/App.tsx` or any registry arrays!
    - Cinema Studio's registry (`src/registry/studioRegistry.ts`) uses Vite `import.meta.glob` to automatically discover:
      - `productions/*/production.json`
      - `productions/*/render.ts`
      - `productions/*/audio.ts`
      - `productions/*/treatment.md`
      - `productions/*/review.md`
      - `productions/*/metadata.json`
      - `productions/*/subtitles.srt`
      - `series/*/series.json` and `series/*/director.md`
      - `styles/custom/*/style.json` and `styles/custom/*/STYLE.md`
11. **Review representative rendered frames**:
    - Follow `skills/production-review/SKILL.md`.
    - Inspect opening frame (0.5s), scene transitions, hero peaks, text legibility, thumbnail frame (`thumbnailTime`), and closing beat.
    - Document findings honestly in `productions/<slug>/review.md`.
12. **Correct identified weaknesses**:
    - Refine camera easing, typography contrast, overlapping motion, framing margins, and audio transitions until the review checklist passes.
13. **Validate preview and export compatibility**:
    - Run `npm run build` and `npm run lint` to confirm zero TypeScript or bundler errors.
    - Confirm `width` and `height` are even integers (required for H.264 `yuv420p` WebCodecs encoding) and `renderFrame(t)` works identically when jumped non-sequentially (scrubbing and frame-stepping).
14. **Commit the production to GitHub**:
    - Commit the entire self-contained `productions/<slug>/` directory cleanly on `main` (or via PR merged to `main`).
15. **Publish the updated studio**:
    - Pushing to `main` triggers `.github/workflows/deploy-pages.yml`, building the static bundle and publishing the updated Cinema Studio automatically to GitHub Pages.

---

## Complete Example: Adding Episode 02 to *Paper Journeys*

To add a second episode (`venice-in-paper`) to the existing `paper-journeys` series **without touching a single file in `src/`**:

```text
productions/
  venice-in-paper/
    production.json     # seriesId: "paper-journeys", episodeNumber: 2, styleId: "paper-popup", rendererId: "threejs"
    metadata.json       # YouTube/social title, tags, description, chapters
    treatment.md        # Creative director treatment adhering to series/paper-journeys/director.md
    review.md           # Frame-by-frame review & QA sign-off
    scenes.ts           # Deterministic timing, palette, camera keyframes
    render.ts           # export function createRenderer(): ProductionRenderer
    audio.ts            # export function createAudioTrack(): ProductionAudioTrack
    subtitles.srt       # Timecoded captions
    assets/             # Optional local CC0/MIT textures or SVG paths
```

Minimal `productions/venice-in-paper/production.json`:

```json
{
  "schemaVersion": "1.0.0",
  "id": "venice-in-paper",
  "code": "CIN-07",
  "title": "Venice in Paper",
  "subtitle": "Grand Canal Pop-up Architecture",
  "description": "A three-dimensional folded-paper voyage along the Rialto Bridge and lagoon palazzos.",
  "seriesId": "paper-journeys",
  "episodeNumber": 2,
  "styleId": "paper-popup",
  "styleName": "Paper Pop-up Book",
  "rendererId": "threejs",
  "duration": 44,
  "width": 1280,
  "height": 720,
  "aspectRatio": "16:9",
  "fps": 30,
  "thumbnailTime": 18.5,
  "status": "released",
  "audio": {
    "enabled": true,
    "sampleRate": 48000,
    "channels": 2,
    "description": "Procedural plucked mandolin arpeggio, gentle lagoon water wash, and paper-fold foley."
  },
  "scenes": [
    { "id": "cover", "title": "Opening the Folio", "start": 0, "end": 8, "summary": "Linen book opens onto lagoon waters." },
    { "id": "rialto", "title": "The Rialto Arch", "start": 8, "end": 22, "summary": "Folded stone arch rises with gliding gondolas." },
    { "id": "san-marco", "title": "Campanile at Dusk", "start": 22, "end": 36, "summary": "Warm golden lantern light floods the paper piazza." },
    { "id": "closing", "title": "Closing the Book", "start": 36, "end": 44, "summary": "Pages fold softly shut into the series end card." }
  ],
  "assets": [],
  "export": {
    "format": "mp4",
    "videoCodec": "avc1.640028",
    "audioCodec": "mp4a.40.2",
    "bitrate": 6000000
  },
  "licensing": {
    "code": "MIT",
    "media": "Original procedural artwork (Cinema Studio)",
    "attribution": "Cinema Studio Production"
  }
}
```

Once committed and deployed, **Venice in Paper** appears automatically on the Dashboard, inside the **Paper Journeys** series page as Episode 02, inside the **Productions** catalog, and at `#/watch/production/venice-in-paper`.

## Cinema Technique Lab workflow

Before a new production, read skills/cinema-techniques/SKILL.md and the relevant cinema-technical-visualization or cinema-motion-design skill. Read skills/cinema-runtime-review/SKILL.md before release. Inspect showcase/compatibility.json for source-level evidence only. Preserve the existing automatic production discovery; no registry changes are needed for new films. Use original MIT code with notices, not unlicensed assets. Use in-review status until real visual and MP4 verification.

## Cinema Masters quality gate

Read series/cinema-masters/director.md for series identity. Quality Lab is an explicit user-operated browser review, not an automatic CI test. A sampled pass is not full release approval. Keep evidence of actual full playback and MP4 review before marking released. Local literal dependency scan: npm run originals:scan. Confirm candidate paths with actual runtime evidence.

## Advanced Motion Cinema

Read skills/cinema-advanced-motion/SKILL.md for shader, macro, terrain or shared 3D productions. Shared modules live under productions/_shared/cinema-masters; do not put production.json there. Keep original demos unchanged. Use explicit model limitations and document actual capture evidence before release.

## Cinema 4.0 cinematography

Read skills/cinema-cinematography-4/SKILL.md and productions/_shared/cinema-masters/README.md. Choose effects per scene. Keep the same native renderer for preview and capture; no CSS-only export effects. Use direct renderer fallback if HDR target unavailable, record it in diagnostics. Photo compositor requires separately prepared licensed local plates. No new Actions.

## Cinema Landscapes
Read skills/cinema-landscape/SKILL.md. Real licensed photos and geographic terrain only. For local development run npm run landscapes:prepare. Existing Pages publication packages local media and records asset-status.json; missing assets fail only the dependent film. No extra workflow. Keep status in-review until rendered evidence.

## Original Studies
Use showcase/studies.json and showcase/ORIGINAL-STUDIES.md for reusable original test modes and still references. Do not count studies as additional full demos. Review source licensing and all runtime dependencies; actual playback and export remain separate evidence. No new Actions.

## Original Engine Lab
Read skills/cinema-original-engine/SKILL.md and showcase/ORIGINAL-ENGINE-LAB.md. Use versioned recipe JSON as a reference for new production development, not as a replacement for production manifests. Only supported source parameters, no fake controls or external runtime assets. Keep existing publication workflow.

## Original Film versus Live Engine
Read showcase/ORIGINAL-FILMS.md. Use original publisher-hosted finished films as the fidelity reference and the separate /live route for engine rendering. Do not claim original film playback proves source rendering or MP4 capture. Preserve rights-limited source-only entries, credits and original source links. Do not download or mirror the complete upstream movie library into Cinema.

## Runtime completion evidence
Use Original Runtime Completion for per-engine evidence. Distinguish returned render, captured samples, encoded probe, full native MP4 decoded at sampled positions, and human visual comparison. Do not claim a clean source audit or successful Pages build proves playback or full export. Use browser-local review on explicit user action; no new test workflows. Original soundtrack is not automatically included in live exports.

## Cinema Geographic
Read skills/cinema-geographic/SKILL.md and series/cinema-geographic/director.md for map films. Shared map renderer and data-preparation conventions live under productions/_shared/geographic. Keep real relief and schematic explanatory geometry distinct. Prepare film-specific assets in existing Pages publication; no backend or new workflows.

## Travel Cinema
Read skills/cinema-travel/SKILL.md. Shared geographic/travel.ts drives portrait city and road films with prepared licensed photographs and optional road/building geometry. No fabricated route or building fallback. Existing publication only.

## Geographic Fidelity R2
Read docs/GEOGRAPHIC-FIDELITY.md and the geographic-asset-director, terrain-cinematography, city-cinema-director and road-cinema-director skills. Keep baseline and revised productions distinct. Do not equate enlarged texture dimensions with sensor detail. Check publication reports and actual native matched captures before declaring quality improvement. No extra Actions.

## Technique Library 5.0

For hybrid productions or transferring film techniques, read `skills/cinema-technique-library/SKILL.md` and `showcase/technique-library.json`. Distinguish shared native code from upstream reference-only techniques. Reuse typed recipes without changing the existing series identity. The dedicated `#/techniques` library is a reference view, not a new production registry.

## Cinema 6.0 foundation gate

Read skills/cinema-production-readiness/SKILL.md before creating or releasing any production. Do not equate original film availability, imported source, a successful build or a static asset report with playback or complete MP4 validation. Keep incomplete productions in review, preserve original media links, use the existing deterministic renderer/audio/export contracts, and isolate missing source media to the affected production. Existing routes and releases are retained; legacy release labels are not new verification evidence. No new Actions or backend.
