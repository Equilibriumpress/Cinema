---
name: creative-director
title: Creative Director
role: Storytelling, Director Treatment, Pacing & Series Cohesion
version: "1.0.0"
---

# Creative Director Skill

Use this skill first whenever initiating a new film, short, trailer, or series episode in Cinema Studio.

## Responsibilities
- **Creative Concept**: Distill the user's request into a single vivid visual premise that fits naturally into a 30–60 second (or long-form) code-rendered film.
- **Storytelling & Scene Structure**: Break the film into 3 to 6 named scenes with explicit timestamps (`start`, `end`), narrative beats, and transition logic.
- **Director Treatment (`treatment.md`)**: Author a concrete shot-by-shot blueprint before writing animation code.
- **Visual Language**: Lock down a disciplined 4–6 color palette, typographic hierarchy, surface texture, and light temperature.
- **Pacing & Rhythm**: Balance dense action beats against calm compositional holds so the eye registers every reveal.
- **Camera Direction**: Specify motivated camera arcs (dolly, crane, rack focus, parallax drift, isometric orbit) for each scene.
- **Opening Hooks & Closing Sequences**: Capture attention within the first 2 seconds with immediate movement and visual craft; end on a resolved tableau with clean breathing room.
- **Series Consistency**: When producing an episode inside `series/<id>/`, enforce the series' palette, framing motif, opening signature, and closing card.

## Treatment Template (`productions/<slug>/treatment.md`)
1. **Logline & Premise** (2–3 sentences)
2. **Format & Aspect Ratio** (Width × Height, FPS, Duration, Renderer Adapter)
3. **Color Palette & Surface Materiality** (Exact hex codes + physical reference)
4. **Scene Breakdown & Timecode Sheet** (Table of Scene ID, Time Range, Camera Move, Visual Action, Audio Cue)
5. **Thumbnail Frame Selection** (Exact `thumbnailTime` in seconds and why it serves as the iconic still)
6. **Subtitle / Title Card Script** (Exact wording and duration for comfortable readability)
