# STYLE-PACKAGE.md — Custom Style Package Specification (v1.0.0)

Cinema Studio supports independently developed, reusable **Style Packages** alongside the 99 cataloged upstream Lemo-Opuscar styles.

## Directory Structure

Place each custom style package under `styles/custom/<style-id>/`:

```text
styles/custom/<style-id>/
  style.json          # Required — machine-readable style manifest
  STYLE.md            # Required — creative direction, palette, camera & animation rules
  checklist.md        # Optional — quality assurance checklist for reviewers
```

Cinema Studio automatically discovers every `styles/custom/*/style.json` and displays it under **Custom Styles** with zero manual edits to application code.

## Manifest Schema (`style.json`)

```json
{
  "schemaVersion": "1.0.0",
  "id": "kinetic-editorial-noir",
  "name": "Kinetic Editorial Noir",
  "category": "Graphic & Type",
  "author": "Cinema Studio",
  "version": "1.0.0",
  "description": "High-contrast monochrome architectural typography paired with warm tungsten light shafts and tactile newsprint grain.",
  "rendererId": "canvas2d",
  "renderingTechnique": "Canvas 2D + Procedural Halftone Grain",
  "browserCompatibility": "playable",
  "exportCompatibility": "webcodecs-mp4",
  "palette": [
    { "role": "Canvas", "hex": "#0E0E11" },
    { "role": "Paper Highlight", "hex": "#F2EEE5" },
    { "role": "Tungsten Accent", "hex": "#E5A93B" },
    { "role": "Shadow Slate", "hex": "#24242B" }
  ],
  "typography": {
    "display": "Bricolage Grotesque",
    "editorial": "Fraunces",
    "mono": "JetBrains Mono"
  },
  "cameraRules": [
    "Slow deliberate horizontal tracking shots; never whip-pan.",
    "Maintain 8% safe title margins across all aspect ratios."
  ],
  "animationRules": [
    "Use quintic settle curves for typography wipes.",
    "Apply deterministic 12fps subtle paper grain shimmer."
  ],
  "associatedSkills": ["director", "cinematography", "style-development"],
  "exampleProductionId": "inside-the-human-mind",
  "license": "MIT"
}
```

## Quality Checklist for New Style Packages
1. Distinct visual grammar that cannot be mistaken for another style.
2. Verified contrast ratio (>= 4.5:1) for titles and captions.
3. Works cleanly across at least two aspect ratios (e.g., 16:9 and 9:16).
4. Deterministic frame rendering and verified WebCodecs MP4 export compatibility.
5. Complete `STYLE.md` written so ChatGPT can direct multiple films in this style consistently.
