# LICENSES.md — Attribution, Provenance & Licensing Audit

Cinema Studio is built upon an inspection of the upstream **Lemo-Opuscar** repository by **Lemomo (LemoLab)**, with strict separation between MIT-licensed code, CC BY 4.0 media, CC BY-NC 4.0 documentation, openly licensed fonts, and excluded third-party rights.

---

## Upstream Repository Provenance

- **Repository**: [https://github.com/lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)
- **Inspected Commit SHA**: `439b98af08b04400f8fd8a8dd19cd773c0c96532`
- **Commit Date**: `2026-11-26`
- **Cataloged Upstream Styles**: 99 (across 15 categories)

---

## Category-by-Category Licensing Decisions

### 1. Cinema Studio Core Application & Original Productions
- **Scope**: `src/`, `productions/*`, `series/*`, `styles/custom/*`, `skills/*`, `AGENTS.md`, `DIRECTOR.md`, `PRODUCTION.md`, `STYLE-PACKAGE.md`, `README.md`
- **License**: **MIT License** (original studio code, original Agent Skills, original procedural films, and original documentation authored specifically for Cinema Studio).

### 2. Upstream Lemo-Opuscar Code & Browser-Adapted Showcase Demos
- **Scope**:
  - `public/upstream/core/lib.js`, `public/upstream/core/post/crt.js`, `public/upstream/core/three/post.js`
  - `public/upstream/core/studio-shim.js` (original Cinema Studio MIT shim enabling `preserveDrawingBuffer: true` for WebCodecs MP4 capture; missing assets are reported without synthetic replacements)
  - `public/upstream/core/fonts/` (OFL-1.1 subsetted demo fonts from upstream `core/fonts/`)
  - `public/upstream/core/assets/polyhaven/` (CC0-1.0 textures and glTF desk props from upstream `core/assets/polyhaven/`, plus two original Cinema Studio procedural studio `.hdr` environment maps)
  - `public/upstream/demos/<slug>/` (**98 browser-adapted upstream examples**: 95 upstream HTML/Canvas/SVG/WebGL/Three.js demos with relative path rewrites, plus 3 faithful HTML5 Canvas 2D browser ports of upstream MIT Python engines: `firefly-pointillism`, `oscilloscope-math`, and `city-symphony`)
- **Upstream License**: **MIT License** — Copyright (c) 2026 Lemomo (LemoLab).
- **Modifications Made**: Relative URL path adjustments (`/core/` -> `../../core/`, `/node_modules/three/` -> `../../vendor/three/`) so demos execute cleanly as static assets under GitHub Pages subpaths; injected `studio-shim.js` for reliable WebGL MP4 frame capture; supplied deterministic local datasets or procedural fallback plates where external build-time media was `.gitignore`d upstream; omitted offline Python scripts, TTS/music audio binaries, and CC BY-NC Markdown docs.

### 3. Upstream Showcase & Style Library Poster Thumbnails
- **Scope**: `public/upstream/posters/<slug>.jpg` (98 thumbnails imported from upstream `styleboard/img/<slug>_0.jpg`).
- **Upstream License**: **Creative Commons Attribution 4.0 International (CC BY 4.0)** — [https://creativecommons.org/licenses/by/4.0/](https://creativecommons.org/licenses/by/4.0/)
- **Credit**: *Lemo-Opuscar by Lemomo (LemoLab)* (`https://github.com/lemomo-ai/lemo-opuscar`).
- **Contributed Style Authors**:
  - *Memphis Diorama* by **EianLu**, in Lemo-Opuscar by Lemomo (LemoLab).
  - *Crayon World 3D* by **2nd1st**, in Lemo-Opuscar by Lemomo (LemoLab).
- **Third-Party Material in Specific Upstream Posters**: Several upstream demo posters incorporate Public Domain (NASA, Library of Congress, Natural Earth) or CC0-1.0 (Poly Haven, Wikimedia Commons) source imagery as recorded in upstream `REUSE.toml`.

### 4. Upstream Documentation & Markdown Files (NOT Redistributed)
- **Scope**: Upstream `AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `MY-STYLES.md`, `styles/*/STYLE.md`, `styles/*/DEMO.md`, and upstream Claude Code skill Markdown.
- **Upstream License**: **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)** — [https://creativecommons.org/licenses/by-nc/4.0/](https://creativecommons.org/licenses/by-nc/4.0/).
- **Decision**: Because CC BY-NC 4.0 restricts commercial redistribution, Cinema Studio **does not redistribute** upstream Markdown documentation verbatim. Instead, Cinema Studio links to the upstream GitHub source paths and provides independently authored MIT-licensed studio skills (`skills/*/SKILL.md`) and guides (`AGENTS.md`, `DIRECTOR.md`, `PRODUCTION.md`, `STYLE-PACKAGE.md`).

### 5. Explicitly Excluded Upstream Assets & Rights Restrictions
Per upstream `LICENSE` and `REUSE.toml`, the following upstream materials are **strictly excluded** from Cinema Studio:
- **Clawd Character & Third-Party Product Marks (`LicenseRef-Clawd`, `LicenseRef-ThirdPartyMarks`)**:
  - `styles/living-screencast/` (*Mascot Screencast* — Clawd character and redrawn Claude UI): poster and drawing code are **not imported**. The style is cataloged as `licensing-restricted` with an attribution link to upstream only.
  - OPUSCAR 98 and milestone thank-you cards containing Clawd are **not imported**.
- **Restricted Third-Party TTS Voice Tracks & Audio Binaries**:
  - Upstream narration audio tracks (`.wav`, `.mp3`, `.ogg`), including Microsoft Edge TTS (`chalkboard`, `circuit-board`, `desktop-flythrough`, `isometric-picture-book`, `printed-long-take`) and Doubao TTS (`news-package`), are **not imported**. Browser playback and MP4 export of upstream showcase demos are visual-only.

### 6. Scientific Dataset Citations & Runtime Libraries
- **IBTrACS Meteorological Track Data (`LicenseRef-IBTrACS`, WMO Resolution 40)** used in `flow-field` and `data-physical`:
  - Knapp, K. R., M. C. Kruk, D. H. Levinson, H. J. Diamond, and C. J. Neumann, 2010: *The International Best Track Archive for Climate Stewardship (IBTrACS): Unifying tropical cyclone best track data*. Bulletin of the American Meteorological Society, 91, 363–376. doi:10.1175/2009BAMS2755.1.
  - Gahtan, J., K. R. Knapp, C. J. Schreck, H. J. Diamond, J. P. Kossin, M. C. Kruk, 2024: *International Best Track Archive for Climate Stewardship (IBTrACS) Project, Version 4r01*. NOAA National Centers for Environmental Information. doi:10.25921/82ty-9e16.
- **IRENA / Our World in Data Renewable Capacity CSV** (`data-physical`): CC BY 4.0 (Our World in Data / IRENA 2026).
- **Three.js** (`three`, vendored ESM + addons in `public/upstream/vendor/three/`): MIT License.
- **mp4-muxer** (`mp4-muxer`): MIT License.
- **React, Vite, Tailwind CSS, Lucide Icons, Motion**: MIT / ISC Licenses.
- **Subsetted Demo Fonts** inside `public/upstream/core/fonts/` and `public/upstream/demos/*/fonts/`: SIL Open Font License 1.1 (OFL-1.1) / Apache-2.0 as preserved in upstream `core/fonts/OFL.md`.
- **Studio Web Fonts** (`Bricolage Grotesque`, `Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`): SIL Open Font License 1.1 (Google Fonts).

## Original Runtime 2.0 restoration

The lamp, tea set and walnut texture files were transferred byte-for-byte from the pinned upstream commit (matching Git blob SHA). Poly Haven CC0-1.0 attribution is listed in `public/upstream/core/assets/polyhaven/SOURCES.md`. Current Google Fonts distribution files for Jost, Archivo, UnifrakturMaguntia, DM Serif Display, Architects Daughter, B612, B612 Mono and Allura were imported unmodified, with matching Git blob SHA and corresponding OFL-1.1 notices in the demo font directories. They are the named families, not a claim of identical historic subsets. The original upstream HDRI and archive plates are not yet present. The old placeholder shim was removed; preceding compatibility and asset statements describe the earlier import, not verified runtime results.

## The Art of Time (CIN-09)

Reuses the original MIT gear geometry module from Lemo-Opuscar, Precise Mechanism, pinned commit 439b98af08b04400f8fd8a8dd19cd773c0c96532. See productions/the-art-of-time/UPSTREAM-LICENSE.md. All other film artwork, narrative and sound are newly authored procedural material; no original demo media or soundtrack is copied.

## Cinema Masters episodes 2 and 3

The Swiss Design Story copies Swiss Motion's MIT ease.js unchanged. Inside Architecture extracts Blueprint draw.js's pure plen/trunc functions unchanged. Source paths and MIT notices are recorded in each production. New artwork and audio are procedural. No original demo images or soundtrack are copied.

## Cinema Masters 4–6

Shared upstream core/lib.js is copied unchanged. Flow Field hash3 and Lowpoly Island hex2w are extracted with MIT attribution. The phosphor path helper derives from the existing Oscilloscope Math Canvas browser port, not the original Python engine. See productions/_shared/cinema-masters/UPSTREAM-LICENSE.md. All new scene models, shaders, textures (if any), captions and scores are original procedural material. No upstream media or soundtrack copied.

## Cinema Landscapes / Cinematic Alps
See productions/cinematic-alps/CREDITS.md and sources.json for photograph creators, CC0 / CC BY 4.0 terms and source-specific Mapzen/AWS terrain attribution. Code and score are MIT, not the licensed images. Static publication validates file signatures, published SHA-1 where available and reports SHA-256. No generated imagery.

## Original Studies

Original test code remains upstream MIT; existing style-specific media and font terms apply. Additional stills are exact CC BY 4.0 upstream files selected from reviewed groups, with individual attribution and pinned source in showcase/studies.json. Contributed crayon-world credits 2nd1st and Lemomo; memphis-diorama credits EianLu and Lemomo. No restricted mascot or ambiguous engine logo stills, no third-party photo filter/redraw stills. SRTs are source links only. No AI imagery generated or introduced into original Cinema productions.

## Official finished film references
The native player uses unmodified publisher-hosted files with attribution and original source links, not copied MP4 files. Six narration-restricted films and living-screencast are source-only; OPUSCAR 98 is also source-only. Upstream CC BY 4.0 covers licensable contributions only; third-party media and marks retain their terms. See showcase/ORIGINAL-FILMS.md and the pinned upstream LICENSE. No third-party permission is inferred from a video being public.

## Cinema Geographic
Natural Earth land GeoJSON (public domain), AWS Terrain Tiles (source-specific attribution https://github.com/tilezen/joerd/blob/master/docs/attribution.md), EOxCloudless 2016 derived scene textures (CC BY 4.0; attribution in each film), original procedural audio. Lemo-Opuscar MIT globe method and shared interpolation retain notice. No upstream Hormuz regional imagery or narration reused.

## Travel Cinema pilots
Individual Wikimedia Commons photo credits in each CREDITS.md and prepared photo manifest. Crops/animation retain source license terms, including ShareAlike. OpenStreetMap-derived road geometry and buildings ODbL, attribution on screen. Terrain and imagery as Cinema Geographic.

## Edinburgh: A City Through Time (CIN-23)

Individual media provenance, source URLs and license terms are recorded in `productions/edinburgh-city-through-time/CREDITS.md` and `sources.json`. New editorial module is original MIT code. The underlying geographic engine and upstream MIT notices remain unchanged.


## City Symphony Cinema

Amsterdam Symphony uses verified Commons source pages under CC BY-SA 4.0, CC BY 3.0, CC BY 2.5 and Public Domain Mark 1.0. The audiovisual adaptation is CC BY-SA 4.0; original source terms remain applicable. See `productions/amsterdam-symphony/CREDITS.md` and `sources.json`. The original Lemo-Opuscar film and audio are not copied. The shared browser code is MIT. Static publication normalizes licensed source clips and makes a frame-blended 4× source variant, never the final film.
