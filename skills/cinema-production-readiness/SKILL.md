---
title: Cinema Production Readiness
role: Source and release gate
---
# Cinema 6.0 production gate

1. Read the upstream director, technique and style documents. Use the finished original film as a fidelity reference, not a rendering certificate.
2. Select a native technique with known source dependencies or explicitly label an upstream reference as an experiment. Preserve notices and rights.
3. Reuse ProductionRenderer, ProductionAudioTrack and exportProductionToMp4; do not introduce a separate timeline or player. No generated photo substitutes, backend or extra Actions.
4. List exact local assets, author and licence. Prepare static source files during existing publication. Record missing files and isolate the affected draft. Do not substitute fabricated geography or footage.
5. Keep manifest status in-review until a real browser preview, seeking, native 30fps H.264 MP4 with expected AAC audio, beginning/middle/end decode, full viewing and director comparison are recorded. For new films use 1920x1080 or 1080x1920 unless the brief says otherwise. Test Safari/iPad and Chrome separately. A short silent probe is not a full export.
6. Record browser, revision, dimensions, duration, audio, missing assets and observed quality in review.md. Do not claim a test ran if it did not. No new test workflow.
