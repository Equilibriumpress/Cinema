---
name: style-development
title: Style Development
role: Designing Reusable Custom Style Packages
version: "1.0.0"
---

# Style Development Skill

Use this skill when designing a new reusable visual language inside `styles/custom/<style-id>/` (see `STYLE-PACKAGE.md`).

## Style Package Components
Every custom Style Package must define:
1. **`style.json`** — Machine-readable manifest (`id`, `name`, `category`, `rendererId`, `palette`, `typography`, `cameraRules`, `animationRules`, `browserCompatibility`, `exportCompatibility`, `exampleProductionId`, `license`).
2. **`STYLE.md`** — Exhaustive art-direction manual covering:
   - Visual philosophy and historical/cinematic lineage
   - Material & surface recipes (paper grain, ink spread, shader uniforms, lighting ratios)
   - Strict color roles (canvas, midtone, hero foreground, single focal accent)
   - Typography rules (display vs caption weights, tracking, placement)
   - Camera grammar & permitted easing curves
   - Quality checklist for reviewing films built in this style
3. **Reference Production** — At least one complete film in `productions/` demonstrating the style in full motion.

## Design Discipline
- Never create superficial palette swaps of an existing style. Each Style Package must possess distinct geometric construction, lighting, surface materiality, and motion grammar.
- Explicitly document browser rendering and WebCodecs MP4 export compatibility without overstating unsupported capabilities.
