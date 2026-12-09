export type AdapterId =
  | 'canvas2d'
  | 'threejs'
  | 'webgl'
  | 'svg'
  | 'html-css'
  | 'upstream-iframe';

export interface RenderContext {
  canvas: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D | null;
  container: HTMLElement;
  width: number;
  height: number;
  fps: number;
  duration: number;
  pixelRatio: number;
  isExporting?: boolean;
}

export interface ProductionRenderer {
  readonly adapterId: AdapterId;
  initialize(context: RenderContext): Promise<void> | void;
  renderFrame(time: number, context: RenderContext): Promise<void> | void;
  resize(width: number, height: number): void;
  dispose(): void;
  /**
   * Copies the current rendered frame onto targetCanvas (used for MP4 export and PNG thumbnail capture
   * when rendering occurs inside a WebGL/Three.js canvas, SVG, or same-origin upstream iframe).
   */
  captureCanvas?(targetCanvas: HTMLCanvasElement): Promise<void> | void;
  getDiagnostics?(): string[];
}

export interface ProductionAudioTrack {
  readonly description: string;
  schedule(ctx: BaseAudioContext, destination: AudioNode, duration: number): void;
}

export interface SceneMarker {
  id: string;
  title: string;
  start: number;
  end: number;
  summary: string;
}

export interface AssetReference {
  path: string;
  type: 'svg' | 'texture' | 'font' | 'audio' | 'data' | 'procedural';
  author: string;
  license: string;
}

export interface ProductionManifest {
  schemaVersion: string;
  id: string;
  code: string;
  title: string;
  subtitle?: string;
  description: string;
  seriesId: string | null;
  episodeNumber?: number | null;
  styleId: string;
  styleName: string;
  rendererId: Exclude<AdapterId, 'upstream-iframe'>;
  duration: number;
  width: number;
  height: number;
  aspectRatio: string;
  fps: number;
  thumbnailTime: number;
  status: 'released' | 'in-review' | 'draft';
  scenes: SceneMarker[];
  audio: {
    enabled: boolean;
    sampleRate: number;
    channels: number;
    description: string;
  };
  assets: AssetReference[];
  export: {
    format: 'mp4';
    videoCodec: string;
    audioCodec: string;
    bitrate: number;
  };
  licensing: {
    code: string;
    media: string;
    attribution: string;
  };
}

export interface PublicationMetadata {
  publishTitle: string;
  shortDescription: string;
  longDescription: string;
  tags: string[];
  category: string;
  language: string;
  chapters: Array<{ time: string; title: string }>;
}

export interface ProductionEntry {
  manifest: ProductionManifest;
  metadata: PublicationMetadata | null;
  treatment: string;
  review: string;
  subtitlesSrt: string;
  loadRenderer: () => Promise<ProductionRenderer>;
  loadAudio: (() => Promise<ProductionAudioTrack>) | null;
}

export interface SeriesManifest {
  schemaVersion: string;
  id: string;
  title: string;
  tagline: string;
  description: string;
  styleId: string;
  styleName: string;
  rendererId: string;
  aspectRatio: string;
  defaultResolution: { width: number; height: number; fps: number };
  identity: {
    accentColor: string;
    paperTone: string;
    inkTone: string;
    displayFont: string;
    bodyFont: string;
  };
  thumbnailGuidelines: {
    composition: string;
    aspectRatio: string;
    overlayRule: string;
  };
  narrativeFormat: string[];
  publicationTemplate: {
    titlePattern: string;
    tags: string[];
  };
  license: string;
}

export interface SeriesEntry {
  manifest: SeriesManifest;
  directorNotes: string;
  episodes: ProductionEntry[];
}

export interface UpstreamStyleManifest {
  id: string;
  number: number;
  name: string;
  originalNameZh: string;
  category: string;
  description: string;
  uses: string[];
  exampleFilmTitle: string;
  duration: number;
  aspectRatio: string;
  width: number;
  height: number;
  renderingTechnique: string;
  rendererId: string;
  technicalRequirements: string[];
  associatedSkills: string[];
  implementationStatus: 'implemented' | 'cataloged' | 'restricted';
  browserCompatibility: string;
  exportCompatibility: string;
  poster: string | null;
  sourceReference: string;
  attribution: string;
  license: string;
}

export interface CustomStyleManifest {
  schemaVersion: string;
  id: string;
  name: string;
  category: string;
  author: string;
  version: string;
  description: string;
  rendererId: string;
  renderingTechnique: string;
  browserCompatibility: string;
  exportCompatibility: string;
  palette: Array<{ role: string; hex: string }>;
  typography: {
    display: string;
    editorial: string;
    mono: string;
  };
  cameraRules: string[];
  animationRules: string[];
  associatedSkills: string[];
  exampleProductionId?: string;
  license: string;
}

export interface CustomStyleEntry {
  manifest: CustomStyleManifest;
  guideMarkdown: string;
}

export interface ShowcaseExample {
  id: string;
  number: number;
  title: string;
  styleId: string;
  styleName: string;
  category: string;
  description: string;
  poster: string | null;
  sourceReference: string;
  demoEntryUrl: string | null;
  duration: number;
  width: number;
  height: number;
  aspectRatio: string;
  fps: number;
  renderingTechnique: string;
  rendererId: string;
  relevantSkill: string;
  status:
    | 'browser-adapted'
    | 'requires-future-adaptation'
    | 'reference-only'
    | 'licensing-restricted';
  browserCompatibility: string;
  exportCompatibility: string;
  license: string;
  attribution: string;
  notes?: string;
}

export interface SkillDocument {
  id: string;
  title: string;
  role: string;
  path: string;
  content: string;
}

export interface SubtitleCue {
  index: number;
  start: number;
  end: number;
  text: string;
}
