# Original Cinema Runtime 2.0

## Status

98 imported entries, 1 rights-restricted entry. All imported entries are explicitly unverified for actual browser playback, seeking, capture and H.264 encoding. Three are browser ports rather than the original Python engines. No false procedural asset replacements.

## Recovery pilot

- bauhaus-shapes: Jost restored; original Noto Sans SC subset still missing.
- swiss-motion: Archivo, UnifrakturMaguntia and DM Serif Display restored from Google Fonts (current distributed versions).
- text-flash-cuts: Source imported; runtime asset and frame validation pending.
- flat-space-explainer: SVG source imported; font fidelity and capture validation pending.
- pen-plotter: Source imported; runtime dependency validation pending.
- blueprint: Architects Daughter, B612, B612 Mono and Allura restored from Google Fonts.
- brick-toy: Original lamp, tea set and walnut textures restored; photo_studio_loft_hall_2k.hdr still required.
- lowpoly-island: Original Josefin Sans and Quicksand font files still require preparation.
- paper-popup: Original lamp, tea set and walnut textures restored; HDR, plant, clock and original font subsets still require preparation.
- archive-lighttable: Eleven original archive plates/masks still require upstream tools/prep.py.
- watercolor: Original fonts and runtime assets require audit.
- risograph: Original fonts and runtime assets require audit.

## One-time preparation, outside deployment

Run `npm run originals:audit` for the partial known-path audit. Exit 2 means known files are missing, not that all other files are verified. No tests or asset generation run in Pages Actions.

For CC0 Poly Haven resources, run `npm run originals:prepare -- --polyhaven` in a network-enabled checkout. This downloads the 2k original-named HDRIs and the 1k plant/clock glTFs with included files, stores SHA-256 provenance, and never substitutes empty models.

For prepared upstream fonts and archive plates, clone the pinned upstream commit `439b98af08b04400f8fd8a8dd19cd773c0c96532`. Follow the upstream demo build scripts for visual preparation only, not the full film build. Archive Lighttable specifically uses the LOC master scans and Wikimedia telegram, then tools/prep.py; see its build.sh and CREDITS. Do not copy restricted audio or arbitrary media. Run `npm run originals:prepare -- --source /absolute/path/to/that/checkout` to copy only the explicit allowlisted paths. Inspect the assets, their license notices and generated SHA-256 report before committing. Font license notices must accompany any newly prepared fonts. The script does not invoke upstream shell or Python automatically. Commit the prepared files once; regular builds only publish the static studio.

## Browser verification

Open each pilot in the Original Showcase, wait for the real READY signal, check the diagnostics, inspect opening, middle, late and end frames, seek back to the opening, play twice, and compare the resulting PNG with the visible preview. Test a real MP4 export in a supported browser, then review the exported frames. Record browser/version, time range, source identity, frame errors, asset warnings and actual result. A successfully opened iframe is not proof of a correct film. Unsupported mixed DOM capture must fail clearly rather than produce a blank export.

## Implementation boundary

The current changes are source-level and asset transfer verification only. The runtime has not been exercised in a live browser by the implementing agent; no complete MP4 or visual fidelity certification is asserted.

## Runtime 3.0 — source-level changes

The Technique Lab now classifies all 99 catalog entries in six editorial families and shows the static status from compatibility.json. The snapshot checks entry and explicitly listed asset paths against the inspected Git tree; it does not certify playback. Re-run npm run originals:compatibility -- --write in a local checkout to regenerate it. Original runtime waits for document fonts and outstanding fetches before readiness and serializes overlapping frame requests. Unsupported capture still fails explicitly. No original media was fabricated and missing asset paths remain visible.

Swiss Motion and Blueprint are reference pilots, not browser-certified. Browser playback, seeking, capture and H.264 remain unverified. No new Actions were added.

## 3.1 follow-up
Swiss Motion and Blueprint entry module imports, direct JSON fetches and font CSS have been added to the explicit path plan. The optional local literal scanner is separate from known-path audit and does not establish runtime success. The 26 known missing prepared assets are still missing; the pinned upstream tree does not contain those generated/downloaded files. Quality Lab adds sampled browser evidence without running Actions.

## Original Studies

See ORIGINAL-STUDIES.md for separate motion studies, model sheets and exact original frame archive. Short study timing is intentional; the adapter suppresses only the full-film duration mismatch for explicit csStudy URLs. All other readiness and capture diagnostics remain active.

## Original Engine Lab
Nine source engines expose whitelisted original parameters through a separate route. See ORIGINAL-ENGINE-LAB.md. Native capture and MP4 remain unverified; preview time controls are distinct from source parameters.

## Original film recovery

The finished official films are now the default showcase view (see ORIGINAL-FILMS.md), independent of live engine dependencies. The existing publication prepares 27 missing pinned JSON files and source credits, and parses reviewed original font script literal records as data for 39 styles plus four explicit source-font recipes. It never executes upstream shell scripts. Fonts from versioned Google sources require valid font signatures and family OFL notices; original declarations are restored only if all local URLs resolve. Paper Popup, HD-2D and Bauhaus use current official font slices rather than byte-identical historic subsets. CC0 Poly Haven HDR/model preparation is bounded and reported separately. Read the actual published upstream/recovery-status.json for results. Archive Lighttable's eleven generated scans/masks remain a separate original preparation task. Unresolved assets and unsupported font scripts remain explicit; publication success does not imply live runtime success. No new workflow or tests.

## Completion pass

Add explicit reviewed subset recipes for the remaining font failures, preserve JetBrains Mono and Ukiyo-e source-family licence mapping, and prepare Archive Lighttable fonts and 12 plates/masks/metadata with the exact pinned MIT prep.py and original LOC/Wikimedia masters. The publication-only Python environment is temporary; the resulting browser media is static. A cache holds prepared archive plates with SHA-256 provenance, revalidated before reuse. Current subsets/full OFL faces may differ in binary identity from historic subset files. Actual outcomes are in recovery-status.json; failures remain explicit. No automated test Actions or backend.

## Browser evidence completion
The Original Runtime Completion panel runs only on user request. Sequential per-film five-frame sample and repeated seek, optional one-second real H.264 probe, or complete native frame-by-frame MP4 export followed by actual video decode/seek of three positions. A local browser/revision-specific ledger distinguishes returned render, sample failures/warnings, encoder probe, full decoded MP4 and manual visual comparison. Source-hosted original video is offered for synchronized visual comparison; restricted originals link out. No automated test Actions or background tasks. The live full export is silent, not original soundtrack restoration. Evidence not run is unverified. A batch preserves metadata, not all video blobs; download the selected/latest clip. See actual browser results, not just build success.

### Publication recovery follow-up
First completion deployment (48265581111): 43/44 font plans, all four model/HDR plans, 27/27 data and 135/135 credits. Instruction Manual additionally needs its Inter variable face. Archive master downloads completed, but NumPy 2.2.6 wheel was incompatible with the runner's default Python. Pin Python 3.12 for the existing publication-only archive step; retain the exact upstream prep code and cached source provenance. Improve exporter cancellation, muxer error handling and queue backpressure failure reporting. Browser evidence remains unverified until run.
