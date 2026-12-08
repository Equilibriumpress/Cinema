---
name: deterministic-animation
title: Deterministic Animation
role: Pure-Function Motion, Easing, Procedural Illustration & Three.js Kinematics
version: "1.0.0"
---

# Deterministic Animation Skill

Every frame in Cinema Studio is a pure function `f(t)` of absolute timestamp `t`.

## Core Rules
1. **No Frame-Delta Accumulation**: Never write `pos.x += speed * dt`. Compute `pos.x = lerp(x0, x1, easeOutCubic(seg(t, t0, t1)))`.
2. **Seeded Randomness Only**: Never call `Math.random()` inside `renderFrame`. Use deterministic PRNG (`mulberry32(seed)`) or hash noise (`hash2d(i, j)`) so particles, brush strokes, paper fibers, and stars never flicker unpredictably on seek or export.
3. **Principle of Motion Craft**:
   - **Anticipation & Follow-Through**: Hinges, characters, and mechanical levers overshoot gently (`easeOutBack`) or settle with damped spring curves (`1 - exp(-k*u) * cos(w*u)`).
   - **Secondary Motion**: Layer subtle drifting dust, water ripples, steam puffs, paper shadow shifts, or blinking eyes at lower amplitude than the hero action.
   - **Staggered Choreography**: Offset architectural elements or exploded parts by 0.08–0.22s intervals so motion reads with sculptural depth rather than sliding in lockstep.
4. **Three.js Standards**:
   - Build composite multi-part `THREE.Group` models (3–12+ parts), never bare default primitives.
   - Always configure `SRGBColorSpace`, `ACESFilmicToneMapping`, `RoomEnvironment` PMREM reflections, warm/cool lighting contrast, and `preserveDrawingBuffer: true` for deterministic export capture.
   - Pre-allocate `Vector3` / `Matrix4` helpers outside `renderFrame` to avoid GC pauses.
