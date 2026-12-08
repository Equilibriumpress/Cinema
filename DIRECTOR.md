# DIRECTOR.md — Directing Principles for Cinema Studio

Cinema Studio films are authored in code, but they must feel directed by a filmmaker—never like a screensaver, demo reel, or slide deck.

## 1. Story First, Technique Second
Every film needs a clear dramatic arc within 30 to 60 seconds:
- **Opening Hook (0–5s)**: Establish visual world, tactile surface, and focal subject immediately. Avoid long blank fades.
- **Development (5–25s)**: Reveal the core subject through escalating motion, spatial parallax, or mechanism assembly.
- **Climax / Turn (25–42s)**: Deliver the strongest visual transformation, lighting shift, or narrative reveal.
- **Resolution & Breathing Room (Last 5–8s)**: Settle the camera, hold on an iconic composed frame, and close cleanly.

## 2. Motivated Camera Direction
Every camera move must have narrative purpose:
- Use gentle cubic/quintic easing (`easeInOutCubic`, `easeOutQuart`) rather than linear pans.
- Combine at most two axes per shot (e.g., slow dolly-in + subtle vertical tilt) so the viewer's eye stays anchored.
- Respect aspect ratio framing: 16:9 favors horizontal staging and depth parallax; 9:16 favors vertical architectural ascent and layered foreground-to-sky reveals; 4:5 favors vintage poster symmetry; 1:1 favors centered character choreography.

## 3. Material Honesty & Surface Craft
Procedural digital cinema succeeds when surfaces feel physical:
- Add subtle paper fibers, ink bleed, halftone screen registration offsets, brushed aluminum grain, or film vignette appropriate to the chosen style.
- Limit each production to a curated 4–6 color palette with deliberate value contrast between foreground subject and background atmosphere.

## 4. Sound Is Half the Film
Never ship a silent film when procedural sound can anchor the emotion:
- Pair subtle room tone or atmospheric bed with exact frame-aligned foley cues (paper creases, brush strokes, steam chugs, stylus needle drop, typewriter taps).
- Keep dialogue/narration or title cards paced so every phrase has comfortable reading time (at least 1.5–2.5 seconds per short caption).

## 5. Quality Control Before Release
Never mark a production `released` until `review.md` documents actual visual verification across opening, midpoint, thumbnail frame, and closing beats, confirming readable typography, smooth transitions, deterministic scrubbing, and clean MP4 export compatibility.
