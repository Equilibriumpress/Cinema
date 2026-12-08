---
name: series-director
title: Series Director
role: Multi-Episode Identity, Consistency & Episodic Publishing
version: "1.0.0"
---

# Series Director Skill

Use this skill when launching a new film series under `series/<series-id>/` or directing a subsequent episode inside an existing series.

## Series Package Structure
```text
series/<series-id>/
  series.json     # Series identity, palette, typography, style references, publishing templates
  director.md     # Series bible: opening/closing signature, narrative beat sheet, thumbnail system
```

## Episodic Consistency Mandate
When directing Episode N of an existing series:
1. **Series Identity**: Preserve the series title treatment, color temperature, and tactile world rules defined in `series/<series-id>/series.json`.
2. **Opening & Closing Signatures**: Begin with the series' signature opening motif (e.g., linen book cover opening onto a folded architectural spread in *Paper Journeys*) and end with the matching closing card.
3. **Thumbnail System**: Match the series' framing grid, aspect ratio, and focal placement so episode cards sit harmoniously side-by-side on the Series page and external video channels.
4. **Zero Core Code Edits**: Simply set `"seriesId": "<series-id>"` and `"episodeNumber": N` in the new episode's `production.json`. Cinema Studio automatically links and orders the episode inside the Series view on the next build.
