# Storybook Cinema 1.0

Original character-led illustrated short films, informed by picture books, graphite and transparent watercolor. The supplied screen recording is a visual reference only. No generated pictures, traced frames or borrowed narration. Use the shared `productions/_shared/storybook/engine.ts` kit for paper texture, washes, pencil edges, character poses, plants and steam. The pilot is CIN-SB-01. The rendering is a procedural approximation of watercolor, not fluid simulation or hand-painted frame animation.

## Material and camera
Cream paper, graphite edges, restrained terracotta, sage, slate and ochre. Layer low-opacity irregular wash polygons; cache static backdrop and paper fibers. Draw foreground objects in front of hands only when required. Outline boil is subtle and quantized to 12 fps; no flashing noise. Character acting is the focal movement. Keep captions in the upper 30%, at most two short lines. Use Georgia as portable fallback. Scene changes are direct cuts; camera motion stays below 4%. Keep 9:16 as native layout; 16:9 needs its own composition review.

## Reuse
Pose supplies scale, position, gaze, tilt, blink, smile, walking phase, seated stance, hand targets and clothing colors. Design distinct characters through authored vector shapes rather than reusing a single silhouette indiscriminately. The 1.0 pilot uses curved Canvas paths rather than external SVG files or a full IK skeleton; later refinements should add fixed-length joints, profiles, hands and richer poses.

Source study only: original Lemo-Opuscar Watercolor (Follow the Rain) and Urban Sketch (Where the Wind Went), pinned commit 439b98af08b04400f8fd8a8dd19cd773c0c96532, files public/upstream/demos/watercolor/engine.js and public/upstream/demos/urban-sketch/poses.js. Their seeded wash and pose design informed the approach. No upstream functions or media copied into this package.

## Gate
Check pose contact, safe margins, paper texture, consistent identity, real browser seek, full video and AAC export. Until runtime evidence exists, keep in-review.

## Natural Motion 1.1
Two-bone IK solves elbow and knee positions analytically. Segment lengths stay fixed; out-of-reach targets are clamped. A distance-driven gait uses a linear stance and eased swing. The motion root and foot travel share the same speed during steady walking; acceleration, pose blends and stylized front-facing projections still need visual contact review. `handWorld` converts the solved hand into scene coordinates for prop anchoring. `gesture` supplies eased anticipation/recovery, `blinkAt` supplies irregular timed eyelid closure. Seat blends, gaze, shoulder relaxation and breathing are independent controls. All motion remains a pure function of timestamp. Retain the original art direction. No upstream code copied.
