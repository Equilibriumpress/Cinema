---
name: cinematic-production
title: Cinematic Production
role: Style Selection, Scene Composition, Camera Systems & Manifests
version: "1.0.0"
---

# Cinematic Production Skill

Use this skill to translate an approved `treatment.md` into a deterministic, browser-renderable Production Package inside `productions/<slug>/`.

## Responsibilities
- **Selecting Cinematic Styles**: Match the story to an upstream style in `styles/upstream/catalog.json` or a custom package in `styles/custom/`. Choose the native rendering adapter (`canvas2d`, `threejs`, `webgl`, `svg`, or `html-css`).
- **Scene Compositions (`scenes.ts`)**: Define strongly typed scene boundaries, palettes, geometry blueprints, and caption tables as pure data.
- **Deterministic Rendering (`render.ts`)**: Export `createRenderer(): ProductionRenderer` implementing:
  - `initialize(context)` — allocate scene graph, procedural paper/grain textures, or WebGL resources once.
  - `renderFrame(time, context)` — render the exact visual state for absolute timestamp `time` (seconds). Must produce identical frames whether played forward, scrubbed backward, or stepped frame-by-frame during MP4 export.
  - `resize(width, height)` — adjust backing store and camera aspect cleanly.
  - `dispose()` — dispose all GPU geometries, materials, textures, and renderers to prevent memory leaks.
- **Camera Movements**: Interpolate camera eye/target/zoom via smooth cubic/quintic curves derived directly from `time`, never stateful accumulators.
- **Asset Management**: Prefer zero-dependency procedural textures, inline SVG paths, and mathematical geometry. Document any bundled asset in `production.json`.
- **Production Manifests**: Populate `production.json` and `metadata.json` adhering strictly to `PRODUCTION.md` (even pixel dimensions for H.264 compatibility).
