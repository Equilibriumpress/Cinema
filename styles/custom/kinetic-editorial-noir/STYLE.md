# Kinetic Editorial Noir — Custom Style Package

## Visual Philosophy
**Kinetic Editorial Noir** merges the dramatic chiaroscuro of mid-century title sequences with layered double-exposure photography and crisp Swiss editorial typography. Negative space carries equal narrative weight to the illuminated subject.

## Surface & Materiality
- Deep charcoal-obsidian ground (`#0B0C10`) with a soft radial tungsten vignette.
- Deterministic 12fps fine film grain (seeded PRNG, opacity 0.045) so still holds breathe like 35mm celluloid.
- Clean 1px hairline framing rules (`rgba(239, 236, 228, 0.16)`) anchoring chapter indices and timecodes.

## Camera & Motion Rules
- **Camera**: Slow push-ins (`1.0 -> 1.05`) and gentle horizontal parallax; never erratic shake.
- **Typography**: Editorial serif (`Fraunces`) for poetic concepts paired with geometric sans (`Bricolage Grotesque`) for structural chapters.
- **Transitions**: Cross-masked silhouette dissolves (`0.8s–1.2s`) where the outgoing silhouette morphs into the incoming scene's horizon.

## Quality Checklist
- [ ] Every title card achieves >= 7:1 contrast against the dark canvas.
- [ ] Silhouette masking clips interior imagery cleanly with zero jagged edge bleed.
- [ ] Grain and particle positions are seeded deterministically from frame index.
- [ ] Tested at both `1280×720` (16:9) and `720×1280` (9:16).
