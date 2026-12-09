# Cinema 4.0 shared film tools

- cinematic.ts: native-resolution HDR scene and bounded depth-aware screen blur, local highlight diffusion, vignette, deterministic grain, warmth and absolute-time cut fades. Direct native fallback on unavailable HDR framebuffer. Not a physical optical simulation or multi-scale bloom.
- materials.ts: seeded local 128px micro-surface maps; only use on geometry with UVs.
- lighting: bounded 1024 shadow map, opt-in for opaque standard-material models.
- transitions.ts: absolute-time editorial wipes.
- photographic.ts: deterministic multi-plane photo compositor for separately prepared local licensed plates. No photographic sequence added in 4.0; requires licensed plates and explicit attribution.
- Overlay is drawn after postprocessing. Export captures the same displayed canvas and overlay, not CSS effects.

Use conservative focus strength for explanations and inspect full native playback and MP4. 
