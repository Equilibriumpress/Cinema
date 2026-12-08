# PRODUCTION.md — Versioned Production Package Specification (v1.0.0)

Every film in Cinema Studio lives as a self-contained directory inside `productions/<production-id>/`.

## Required Directory Layout

```text
productions/<production-id>/
  production.json     # Required — machine-readable manifest (v1.0.0)
  treatment.md        # Required — creative director treatment & shot list
  scenes.ts           # Required — scene timing, palette, deterministic helpers
  render.ts           # Required — exports createRenderer(): ProductionRenderer
  audio.ts            # Recommended — exports createAudioTrack(): ProductionAudioTrack
  metadata.json       # Required — publication metadata (title, tags, chapters)
  review.md           # Required — production review & frame QA log
  subtitles.srt       # Optional — SubRip caption file synced to production timeline
  assets/             # Optional — local licensed fonts, textures, SVG or audio files
```

## Manifest Schema (`production.json`)

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `schemaVersion` | `"1.0.0"` | Yes | Production package format version |
| `id` | `string` | Yes | Unique kebab-case slug matching folder name |
| `code` | `string` | Yes | Studio catalog code (e.g. `CIN-01`) |
| `title` | `string` | Yes | Display title of the film |
| `subtitle` | `string` | No | Concise subtitle or logline |
| `description` | `string` | Yes | Full synopsis shown in catalog & player |
| `seriesId` | `string \| null` | Yes | Parent series ID (`series/<id>/`) or `null` |
| `episodeNumber` | `number \| null` | No | Episode number within the series |
| `styleId` | `string` | Yes | Upstream style slug or custom style ID |
| `styleName` | `string` | Yes | Human-readable style title |
| `rendererId` | `"canvas2d" \| "threejs" \| "webgl" \| "svg" \| "html-css"` | Yes | Rendering adapter used for preview & export |
| `duration` | `number` | Yes | Total runtime in seconds (any duration supported) |
| `width` | `number` | Yes | Native pixel width (must be even integer for H.264) |
| `height` | `number` | Yes | Native pixel height (must be even integer for H.264) |
| `aspectRatio` | `string` | Yes | Aspect label (`16:9`, `9:16`, `4:5`, `1:1`, or custom) |
| `fps` | `number` | Yes | Target frame rate (`24`, `30`, or `60`) |
| `thumbnailTime` | `number` | Yes | Deterministic timestamp (seconds) rendered as card thumbnail & PNG download |
| `status` | `"released" \| "in-review" \| "draft"` | Yes | Production maturity status |
| `scenes` | `SceneMarker[]` | Yes | Ordered array of `{ id, title, start, end, summary }` |
| `audio` | `AudioManifest` | Yes | `{ enabled, sampleRate, channels, description }` |
| `assets` | `AssetRef[]` | Yes | Array of local asset provenance records `{ path, type, author, license }` |
| `export` | `ExportConfig` | Yes | `{ format: "mp4", videoCodec, audioCodec, bitrate }` |
| `licensing` | `LicenseInfo` | Yes | `{ code, media, attribution }` |

## Renderer Contract (`render.ts`)

```ts
import type { ProductionRenderer, RenderContext } from '../../src/renderer/types';

export function createRenderer(): ProductionRenderer {
  return {
    adapterId: 'canvas2d', // or 'threejs' | 'webgl' | 'svg' | 'html-css'
    initialize(context: RenderContext) { /* allocate canvases, scenes, textures */ },
    renderFrame(time: number, context: RenderContext) { /* deterministic draw at exact time */ },
    resize(width: number, height: number) { /* update projection / backing store */ },
    dispose() { /* release GPU buffers, geometries, textures */ },
  };
}
```

## Supported Formats & Aspect Ratios
Cinema Studio imposes no fixed duration or aspect ratio:
- **Landscape 16:9**: `1280×720` or `1920×1080` (YouTube / cinema widescreen)
- **Vertical 9:16**: `720×1280` or `1080×1920` (Shorts / Reels)
- **Portrait 4:5**: `1080×1350` (Poster / editorial feeds)
- **Square 1:1**: `1080×1080` (Looping character shorts)
- **Custom**: Any even-dimension resolution supported by WebCodecs H.264.
