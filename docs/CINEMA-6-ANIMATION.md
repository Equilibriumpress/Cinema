# Animation Cinema reference

The Little Journey (CIN-REF04) is the new Character Animation reference. It uses the existing animeStudio v0.6.2 renderer and two stock kit characters. The story is authored as native SceneDoc actions, with an original SVG park set and procedural audio. The original benchmark films remain accessible through My Productions.

The original source at commit 9b1274d37a729afafdae68bea6ef7b5300e4cd66 was inspected for walkTo, lookAt, pose, play and camera semantics. No changes were made to the engine or previous benchmarks. The source checks cover timeline contiguity, action ranges and nonoverlapping walks. Physical naturalness, actual sync and native full MP4 with AAC still require review using Technique Library → Character Animation → Validate reference. No new Actions or backend.
