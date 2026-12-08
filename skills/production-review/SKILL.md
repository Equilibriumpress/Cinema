---
name: production-review
title: Production Reviewer
role: Frame Inspection, Motion Quality Control & Export Verification
version: "1.0.0"
---

# Production Reviewer Skill

Before marking any production `"status": "released"`, perform a rigorous critical review across the entire runtime and record findings in `productions/<slug>/review.md`.

## 12-Point Review Rubric
1. **Storytelling**: Does the film establish premise, escalation, climax, and resolution clearly without confusion?
2. **Composition**: Is the focal subject balanced within the chosen aspect ratio (16:9, 9:16, 4:5, 1:1) with clean safe margins?
3. **Animation Quality**: Are easing curves weighty and natural with staggered choreography and secondary motion?
4. **Camera Movement**: Is every pan, dolly, orbit, or zoom smoothly eased and narratively motivated?
5. **Visual Consistency**: Do colors, line weights, lighting direction, and textures remain cohesive across all scenes?
6. **Text Readability**: Are titles, callouts, and captions crisp, high-contrast (>= 4.5:1), never clipped, and held long enough to read?
7. **Scene Transitions**: Are cuts, wipes, page turns, or dissolves intentional without abrupt pop-in artifacts?
8. **Timing & Pacing**: Does the film avoid dead air while allowing hero moments to breathe?
9. **Audio Synchronization**: Do musical phrases and foley cues lock precisely onto visual beats without clicks or clipping?
10. **Thumbnail Quality**: Does the exact frame at `thumbnailTime` read cleanly as an iconic standalone poster?
11. **Rendering Performance**: Does live playback stay responsive without stalling the browser UI or leaking memory on repeated playback?
12. **Export Consistency**: Are canvas dimensions even integers, deterministic across arbitrary seeks, and verified against the shared WebCodecs MP4 pipeline?

## Output (`productions/<slug>/review.md`)
Document inspected timestamps, concrete issues found during iteration, fixes applied, and final release verdict.
