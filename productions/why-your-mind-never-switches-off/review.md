# R1 production review

Status: in-review, not released. Source-level review only at initial commit. The reference was inspected via sampled frames: paper-like negative space, outlined figures, domestic props, muted washes and small gesture changes. The pilot uses original Canvas vectors, not copied frames or assets. Compared with the reference, contours are more geometric and motions are limited; no claim of equivalent hand-painted quality. Character, hand placement and bed pose require real browser visual review. No voice track; captions are part of the art direction, with matching separate SRT.

Source checks: native even 1080 × 1920, 30 fps, contiguous 0–60 second scene timeline, renderer and audio factory exports, deterministic time-based poses, seeded static texture, no remote assets. Registry uses automatic Vite discovery. Source review is not a build or export test.

Pending actual browser checks: frames 0.5, 5, 9.9, 10, 15, 19.9, 20, 28, 35, 42, 49.9, 50, 59.9; backward seek to 5; thumbnail 42; confirm text safe zones, non-overlapping limbs, smooth gesture timing, full playback performance, full 60s MP4 with AAC. Check 16:9 variant separately before claiming cross-format style certification. Keep in-review until real evidence exists.

## R2 / Natural Motion 1.1 source review
Compared original urban-sketch/poses.js: separate arm, knee, twist and head parameters and pose interpolation. New native 2D implementation uses analytic fixed-length limb solving, reachable targets, distance-linked walking, timed blinking, independent gaze and body cues, attached phone and pencil, sitting blend and curtain interaction. R1 deployment completed successfully; R2 runtime and MP4 checks pending. Remaining risks: stylized front-facing gait, stance slip during slowing and root breathing, hand overlap at kitchen table, curtain edge contact and seated silhouette. No claim of motion-capture or full 3D character simulation. No extra workflows.
