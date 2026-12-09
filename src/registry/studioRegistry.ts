import upstreamStylesCatalog from '../../styles/upstream/catalog.json';
import showcaseCatalog from '../../showcase/catalog.json';
import studiesCatalog from '../../showcase/studies.json';
import type {
  CustomStyleEntry,
  CustomStyleManifest,
  ProductionAudioTrack,
  ProductionEntry,
  ProductionManifest,
  ProductionRenderer,
  PublicationMetadata,
  SeriesEntry,
  SeriesManifest,
  ShowcaseExample,
  SkillDocument,
  UpstreamStyleManifest,
} from '../renderer/types';

// --- Automatic Build-Time Discovery via Vite import.meta.glob ---
// Adding a new folder under productions/, series/, styles/custom/, or skills/
// automatically registers it in Cinema Studio with zero edits to src/.

const productionManifestModules = import.meta.glob<{ default: ProductionManifest }>(
  '../../productions/*/production.json',
  { eager: true },
);
const productionMetadataModules = import.meta.glob<{ default: PublicationMetadata }>(
  '../../productions/*/metadata.json',
  { eager: true },
);
const productionTreatmentModules = import.meta.glob<string>(
  '../../productions/*/treatment.md',
  { query: '?raw', import: 'default', eager: true },
);
const productionReviewModules = import.meta.glob<string>(
  '../../productions/*/review.md',
  { query: '?raw', import: 'default', eager: true },
);
const productionSubtitlesModules = import.meta.glob<string>(
  '../../productions/*/subtitles.srt',
  { query: '?raw', import: 'default', eager: true },
);
const productionRendererModules = import.meta.glob<{ createRenderer: () => ProductionRenderer }>(
  '../../productions/*/render.ts',
);
const productionAudioModules = import.meta.glob<{ createAudioTrack: () => ProductionAudioTrack }>(
  '../../productions/*/audio.ts',
);

const seriesManifestModules = import.meta.glob<{ default: SeriesManifest }>(
  '../../series/*/series.json',
  { eager: true },
);
const seriesDirectorModules = import.meta.glob<string>(
  '../../series/*/director.md',
  { query: '?raw', import: 'default', eager: true },
);

const customStyleManifestModules = import.meta.glob<{ default: CustomStyleManifest }>(
  '../../styles/custom/*/style.json',
  { eager: true },
);
const customStyleGuideModules = import.meta.glob<string>(
  '../../styles/custom/*/STYLE.md',
  { query: '?raw', import: 'default', eager: true },
);

const skillModules = import.meta.glob<string>(
  '../../skills/*/SKILL.md',
  { query: '?raw', import: 'default', eager: true },
);

const rootDocModules = import.meta.glob<string>(
  ['../../AGENTS.md', '../../DIRECTOR.md', '../../PRODUCTION.md', '../../STYLE-PACKAGE.md', '../../LICENSES.md'],
  { query: '?raw', import: 'default', eager: true },
);

function extractFolderSlug(globPath: string, parentDir: string): string {
  const regex = new RegExp(`${parentDir}/([^/]+)/`);
  const match = globPath.match(regex);
  return match ? match[1] : globPath;
}

function parseFrontmatter(md: string): { meta: Record<string, string>; body: string } {
  const match = md.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: md };
  const meta: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      meta[k] = v;
    }
  }
  return { meta, body: match[2].trim() };
}

// Build discovered productions list
const discoveredProductions: ProductionEntry[] = Object.entries(productionManifestModules)
  .map(([manifestPath, mod]) => {
    const slug = extractFolderSlug(manifestPath, 'productions');
    const manifest = mod.default;
    const basePrefix = manifestPath.replace(/production\.json$/, '');
    const rendererLoader = productionRendererModules[`${basePrefix}render.ts`];
    const audioLoader = productionAudioModules[`${basePrefix}audio.ts`];

    return {
      manifest,
      metadata: productionMetadataModules[`${basePrefix}metadata.json`]?.default ?? null,
      treatment: productionTreatmentModules[`${basePrefix}treatment.md`] ?? '',
      review: productionReviewModules[`${basePrefix}review.md`] ?? '',
      subtitlesSrt: productionSubtitlesModules[`${basePrefix}subtitles.srt`] ?? '',
      loadRenderer: async () => {
        if (!rendererLoader) {
          throw new Error(`Missing render.ts in productions/${slug}/`);
        }
        const loaded = await rendererLoader();
        return loaded.createRenderer();
      },
      loadAudio: audioLoader
        ? async () => {
            const loaded = await audioLoader();
            return loaded.createAudioTrack();
          }
        : null,
    };
  })
  .sort((a, b) => a.manifest.code.localeCompare(b.manifest.code));

// Build discovered series list with automatically linked episodes
const discoveredSeries: SeriesEntry[] = Object.entries(seriesManifestModules).map(
  ([manifestPath, mod]) => {
    const manifest = mod.default;
    const basePrefix = manifestPath.replace(/series\.json$/, '');
    const episodes = discoveredProductions
      .filter((p) => p.manifest.seriesId === manifest.id)
      .sort((a, b) => (a.manifest.episodeNumber ?? 999) - (b.manifest.episodeNumber ?? 999));

    return {
      manifest,
      directorNotes: seriesDirectorModules[`${basePrefix}director.md`] ?? '',
      episodes,
    };
  },
);

// Build discovered custom styles list
const discoveredCustomStyles: CustomStyleEntry[] = Object.entries(customStyleManifestModules).map(
  ([manifestPath, mod]) => {
    const manifest = mod.default;
    const basePrefix = manifestPath.replace(/style\.json$/, '');
    return {
      manifest,
      guideMarkdown: customStyleGuideModules[`${basePrefix}STYLE.md`] ?? '',
    };
  },
);

// Build discovered Agent Skills list
const SKILL_ORDER = [
  'director',
  'cinematography',
  'animation',
  'sound-design',
  'production-review',
  'style-development',
  'series-director',
];

const discoveredSkills: SkillDocument[] = Object.entries(skillModules)
  .map(([skillPath, raw]) => {
    const slug = extractFolderSlug(skillPath, 'skills');
    const { meta, body } = parseFrontmatter(raw);
    return {
      id: slug,
      title: meta.title || slug,
      role: meta.role || 'Studio Production Skill',
      path: `skills/${slug}/SKILL.md`,
      content: body,
    };
  })
  .sort((a, b) => {
    const ia = SKILL_ORDER.indexOf(a.id);
    const ib = SKILL_ORDER.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

const ROOT_DOC_META: Record<string, { title: string; role: string }> = {
  'AGENTS.md': { title: 'AGENTS.md', role: 'Primary ChatGPT & GitHub Filmmaking Workflow' },
  'DIRECTOR.md': { title: 'DIRECTOR.md', role: 'Studio Directing & Storytelling Principles' },
  'PRODUCTION.md': { title: 'PRODUCTION.md', role: 'Versioned Production Package Schema (v1.0.0)' },
  'STYLE-PACKAGE.md': { title: 'STYLE-PACKAGE.md', role: 'Reusable Custom Style Package Specification' },
  'LICENSES.md': { title: 'LICENSES.md', role: 'Upstream Provenance & Licensing Audit' },
};

const discoveredRootDocs: SkillDocument[] = Object.entries(rootDocModules)
  .map(([docPath, raw]) => {
    const filename = docPath.split('/').pop() || docPath;
    const info = ROOT_DOC_META[filename] || { title: filename, role: 'Studio Reference' };
    return {
      id: filename.toLowerCase().replace(/\.md$/, ''),
      title: info.title,
      role: info.role,
      path: filename,
      content: raw.trim(),
    };
  })
  .sort((a, b) => {
    const order = ['agents', 'director', 'production', 'style-package', 'licenses'];
    return order.indexOf(a.id) - order.indexOf(b.id);
  });

export const studioRegistry = {
  upstream: {
    repository: upstreamStylesCatalog.upstreamRepository,
    commitSha: upstreamStylesCatalog.upstreamCommitSha,
    commitDate: upstreamStylesCatalog.upstreamCommitDate,
    styles: upstreamStylesCatalog.styles as UpstreamStyleManifest[],
    showcaseCounts: showcaseCatalog.counts,
    showcaseExamples: showcaseCatalog.examples as ShowcaseExample[],
    originalStudies: studiesCatalog.studies as (ShowcaseExample & {studyKind:'motion'|'sheet';parentId:string;studySource:string})[],
    originalStills: studiesCatalog.stills,
    originalSubtitleReferences: studiesCatalog.subtitleReferences,
  },
  productions: discoveredProductions,
  series: discoveredSeries,
  customStyles: discoveredCustomStyles,
  skills: discoveredSkills,
  rootDocs: discoveredRootDocs,

  getProductionById(id: string): ProductionEntry | undefined {
    return discoveredProductions.find((p) => p.manifest.id === id);
  },

  getSeriesById(id: string): SeriesEntry | undefined {
    return discoveredSeries.find((s) => s.manifest.id === id);
  },

  getShowcaseById(id: string): ShowcaseExample | undefined {
    return (showcaseCatalog.examples as ShowcaseExample[]).find((e) => e.id === id) || (studiesCatalog.studies as ShowcaseExample[]).find(e=>e.id===id);
  },

  getUpstreamStyleById(id: string): UpstreamStyleManifest | undefined {
    return (upstreamStylesCatalog.styles as UpstreamStyleManifest[]).find((s) => s.id === id);
  },
};
