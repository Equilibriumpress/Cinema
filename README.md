# Cinema Studio

A standalone, browser-based cinematic production studio built on React, TypeScript, Vite, Canvas 2D, SVG, WebGL, and Three.js—modeled on the deterministic code-driven filmmaking architecture of [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar).

## How Cinema Studio Works

Cinema Studio separates **filmmaking** from **presentation and rendering**:
- **ChatGPT + GitHub** create new films, series episodes, and custom Style Packages by reading `AGENTS.md` and the studio's Agent Skills (`skills/*/SKILL.md`) and committing self-contained Production Packages under `productions/<slug>/`.
- **Automatic Discovery** uses Vite's build-time `import.meta.glob` registry to discover new productions, series, custom styles, and documentation automatically—with zero edits to core application files.
- **Browser Rendering & MP4 Export** execute deterministically inside the browser using shared `renderFrame(time, context)` adapters (Canvas 2D, Three.js, WebGL/GLSL, SVG, HTML/CSS, and Upstream Lemo-Opuscar iframe adapters) and WebCodecs H.264/AAC MP4 muxing (`mp4-muxer`).

Zero integrated LLM APIs, zero mandatory backend, zero database, and zero API keys are required.

---

## Local Development

```bash
npm install
npm run dev
```

Build the static production bundle:

```bash
npm run build
npm run preview
```

---

## Connecting to GitHub & Deploying via GitHub Pages

1. **Create a GitHub repository** (e.g. `cinema-studio`) and push this codebase to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initialize Cinema Studio"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. **Enable GitHub Pages**:
   - Open **Settings -> Pages** in your GitHub repository.
   - Under **Build and deployment -> Source**, select **GitHub Actions**.
3. **Automatic Publishing**:
   - Pushing to `main` runs `.github/workflows/deploy-pages.yml`, building `dist/` with relative asset paths (`VITE_BASE_PATH="./"`) and publishing to `https://<your-username>.github.io/<your-repo>/`.
   - Direct links use hash routing (e.g. `#/watch/production/amsterdam-in-paper`, `#/series/paper-journeys`, `#/watch/showcase/lowpoly-island`) so deep links work reliably on GitHub Pages without server rewrites.
4. **Connect ChatGPT to the Repository**:
   - Point ChatGPT to your GitHub repository and instruct it: *"Read `AGENTS.md` and create a new film in Cinema Studio."*
   - When ChatGPT commits a new folder under `productions/<slug>/` and pushes to `main`, GitHub Pages rebuilds and publishes the new film automatically.

---

## Repository Structure

```text
cinema-studio/
  .github/workflows/deploy-pages.yml
  public/upstream/          # MIT core helpers, vendored Three.js ESM, 14 adapted demos, 98 CC BY 4.0 posters
  skills/                   # Agent Skills (director, cinematography, animation, sound-design, production-review, style-development, series-director)
  styles/upstream/          # Full 99-style upstream Lemo-Opuscar catalog
  styles/custom/            # Independently authored reusable Style Packages
  showcase/                 # Categorized 99-example upstream showcase catalog
  productions/              # Self-contained original Production Packages (CIN-01 through CIN-06)
  series/                   # Film series manifests & series director guides (Paper Journeys)
  src/
    adapters/               # Canvas 2D, Three.js, WebGL, SVG, HTML/CSS, Upstream iframe adapters
    audio/                  # Procedural Web Audio live & offline PCM synthesis engine
    export/                 # Browser-side WebCodecs H.264/AAC MP4 exporter
    player/                 # Dedicated screening room player & transport controls
    registry/               # Vite glob auto-discovery registry
    renderer/               # Shared deterministic renderer contract & thumbnail generator
    studio/                 # Studio navigation views (Dashboard, Showcase, Styles, Custom Styles, Series, Productions, Skills)
  AGENTS.md
  DIRECTOR.md
  PRODUCTION.md
  STYLE-PACKAGE.md
  LICENSES.md
```

See `LICENSES.md` for full upstream commit provenance (`439b98af08b04400f8fd8a8dd19cd773c0c96532`) and licensing attribution.

## Original Cinema Runtime 2.0

The 98 imported showcase entries are not certified playable or exportable. Missing source assets are no longer replaced with invented plates or empty models. See [Original runtime recovery](showcase/ORIGINAL-RUNTIME.md) for the pilot, preparation and validation workflow. `npm run originals:audit` checks entry paths and explicitly known assets without network access. Local one-time asset preparation uses `npm run originals:prepare -- --polyhaven` or `--source /path/to/prepared/lemo-opuscar`; the usual Pages workflow does not download assets or run tests.

## Cinema Technique Lab / Original Runtime 3.0

The Original Showcase now includes six technique families, a static compatibility filter and per-example missing-path diagnostics. The compatibility snapshot is deliberately distinct from browser verification. Refresh locally with `npm run originals:compatibility -- --write`. The new Cinema skills appear automatically in the Skills library. Cinema Masters begins with The Art of Time (CIN-09), an original schematic film using the upstream Precise Mechanism gear geometry. No new Actions or backend are required.

## Cinema Masters / Quality Lab 3.1

Three episodes: The Art of Time, The Swiss Design Story and Inside Architecture. Original Swiss easing and Blueprint line-reveal functions are reused with source notices. The Quality Lab on Original Showcase samples captured frames, repeats a seek and optionally exports a one-second MP4 using the existing browser exporter. It is user-triggered and not a full release certificate. A local `npm run originals:scan` reports candidate literal dependencies. No extra Actions.

Quality Lab lives inside Original Showcase and supports both original examples and all discovered own productions. Review evidence is local and downloadable. The MP4 probe is silent and at reduced resolution; inspect the full native film separately.

## Cinema 3.2 — Advanced Motion Cinema

Cinema Masters now has six episodes. Episodes 4–6 reuse shared native Three.js staging, deterministic upstream motion helpers, captured editorial overlays, and procedural sound. The new productions explore neural signal visualization, vinyl groove transduction and a fictional geological cross-section. All are in-review pending actual browser and full MP4 inspection. No additional Actions or backend.

## Cinema 4.0 — Cinematic Quality Upgrade

All six Masters films received a source-level director pass. The five 3D films use a shared bounded HDR finish (depth-aware focus, local highlight diffusion, grade and grain) with direct rendering fallback, and selected films use procedural micro-surfaces and shadow lighting. Swiss Motion remains clean 2D with chapter wipes. A separate local-photo parallax module is ready for properly licensed plates; no new photo assets have been added. Quality Lab samples chapter boundaries and thumbnail evidence for own productions. Full browser and MP4 review is still required. No extra Actions or backend.

## Cinema 4.1 — Cinema Landscapes
CIN-15 Cinematic Alps uses three credited Wikimedia photos and a nine-tile real Mapzen/AWS DEM. npm run landscapes:prepare downloads static media for local development. The existing Pages workflow packages media into dist and records landscapes/cinematic-alps/asset-status.json. Missing media is explicit and unrelated films remain available. No AI imagery, backend or extra workflow. Full browser and MP4 review pending.

## Original Studies library

21 additional live source-engine studies (8 motion, 13 model sheets), 29 additional pinned original frames, and 87 original SRT source references. Separate from the 98 full demo entries. Local stills packaged by the existing Pages workflow, validated by original Git blob identity. No runtime external assets for these stills. See showcase/ORIGINAL-STUDIES.md. Actual preview/export not certified.

## Original Engine Lab
Nine pinned source engines with observed query controls, a bounded preview loop, frame stepping, native PNG/MP4 capture and versioned local recipe import/export. Open #/engine-lab. Separate from 98 demos and 21 studies. See showcase/ORIGINAL-ENGINE-LAB.md. Browser verification pending.

## Official original films
All 99 original published style films are cataloged using upstream's actual media manifest: 92 inline source-hosted native players, 7 source-only rights references. 98 interactive browser entries remain separate. Existing showcase player routes now default to the original finished movie when present; append /live to inspect the engine. Full-quality release links and credits are included. No extra Actions, video mirroring or backend. See showcase/ORIGINAL-FILMS.md.

## Runtime completion
The original asset recovery now includes reviewed font recipes for the ten remaining failed styles and Archive Lighttable, plus its original archive preparation from LOC master scans and Wikimedia with a hash-checked copy of upstream prep.py. Only publication uses temporary Python dependencies; browser playback remains static. Prepared archive media is cached with provenance. See the recovery report for actual outcomes.

Original Runtime Completion adds a manual sequential browser review for 98 live engines: sampled frame capture, repeat seeking, one-second probe or complete native MP4 encoding plus actual video decode. Browser-local result ledger and JSON export, manual comparison with publisher video, no automated test Actions. Full live exports are silent; original soundtrack remains available in the published reference film.

## Cinema Geographic
The Bosporus (CIN-16) launches Cinema Geographic: globe, two geographic relief scales, conceptual cross-section and original score. Static prepared film assets and Natural Earth world geometry; no live tile server in preview/export. See productions/bosporus-explainer and the new skill. In-review until actual browser/export checks.

## Travel Cinema
Two vertical pilots (Lisbon CIN-17, Dolomites CIN-18) use shared geographic camera, nested relief, local photos, native photo transitions and optional prepared OSM road/building geometry. See source manifests and published asset-status reports. In-review until actual MP4 and visual checks.

## Travel Cinema Geographic Fidelity R2
Separate R2 editions preserve the R1 films. Higher native source sampling, 257/513 DEM grids, four destination texture patches, baked terrain lighting and inferred water masks, bounded GPU profiles and Geographic Quality Lab. See docs/GEOGRAPHIC-FIDELITY.md.

## Cinema Technique Library 5.0

Open `#/techniques` for ten technique entries with native/reference distinctions, production and original film links, source paths and recipe parameters. CIN-23 Edinburgh is the first integrated benchmark, with new opt-in archive and photographic montage helpers. See `docs/TECHNIQUE-LIBRARY-5.md` and `skills/cinema-technique-library/SKILL.md`. Browser and complete MP4 review pending. Existing Pages workflow only.

## Cinema 6.0 foundation

The home screen separates Original Showcase, Technique Library and My Productions. Technical labs remain available on demand. Published source reports are displayed before the known City Symphony, landscape and geographic productions are reviewed. An incomplete City Symphony source set no longer blocks unrelated Pages publishing in --dist mode; local preparation still fails explicitly. This is a source-level foundation, not a completed full browser certification. See docs/CINEMA-6-FOUNDATION.md.

## Technique Library 6.0

20 source-audited candidate techniques, five families, and optional per-reference browser sample/full MP4 validation. The Rhythm of Geometry is the first new 1080p reference (in-review). See docs/CINEMA-6-TECHNIQUES.md. No certification is inferred from source paths or builds.
