export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type OutputMode = 'svg' | 'raster' | 'hybrid';
export type BookCategory = 'cozy' | 'mandala' | 'educational' | 'realistic' | 'story';
export type LineStyle =
  | 'monoline'
  | 'variable_weight'
  | 'double_outline'
  | 'sketch'
  | 'hatching'
  | 'continuous_line'
  | 'filled_shapes';

export type ComplexityLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6';

export type QAStatus =
  | 'PASS'
  | 'FAIL'
  | 'WARNING'
  | 'NOT_RUN'
  | 'STALE'
  | 'HUMAN_REVIEW'
  | 'BLOCKED';

export type RightsStatus = 'VERIFIED' | 'UNKNOWN' | 'RESTRICTED';

export type JobState =
  | 'QUEUED'
  | 'RUNNING'
  | 'PAUSED'
  | 'CANCEL_REQUESTED'
  | 'CANCELLED'
  | 'FAILED'
  | 'INTERRUPTED'
  | 'SUCCEEDED'
  | 'STALE'
  | 'BLOCKED';

export type NavSection =
  | 'dashboard'
  | 'projects'
  | 'setup'
  | 'knowledge'
  | 'stage_1'
  | 'stage_2'
  | 'stage_3'
  | 'stage_4'
  | 'stage_5'
  | 'stage_6'
  | 'marketing'
  | 'blueprint';

export interface PrintProfile {
  trimWidthIn: number;
  trimHeightIn: number;
  bleedIn: number;
  paperType: 'white_55lb' | 'cream_55lb' | 'color_60lb';
  inkType: 'black_white' | 'standard_color' | 'premium_color';
  singleSided: boolean;
  rulesSource: string;
  rulesDate: string;
}

export interface CharacterDNA {
  id: string;
  nameAr: string;
  nameEn: string;
  species: string;
  role: 'hero' | 'companion' | 'secondary';
  features: string;
  outfit: string;
  sheetMode: 'single' | '2x2' | '2x3';
  approved: boolean;
}

export interface EnvironmentDNA {
  id: string;
  nameAr: string;
  nameEn: string;
  setting: string;
  fixedProps: string[];
  mood: string;
  approved: boolean;
}

export interface CompositionProfile {
  framing: 'full_bleed' | 'framed_margin' | 'centered_vignette';
  perspective: 'eye_level' | 'top_down' | 'three_quarter';
  density: 'open' | 'balanced' | 'intricate';
  subjectScale: number;
}

export interface AssetInspection {
  actualType: 'native_svg' | 'embedded_raster_svg' | 'raster' | 'unknown';
  pathCount: number;
  hasEmbeddedImage: boolean;
  hasViewBox: boolean;
  warnings: string[];
}

export interface BlobRecord {
  hash: string;
  byteLength: number;
  mediaType: string;
  content: string;
  references: string[];
  createdAt: string;
}

export interface AssetRevision {
  id: string;
  revision: number;
  blobHash?: string;
  outputMode: OutputMode;
  svgContent?: string;
  fileName: string;
  inspection: AssetInspection;
  rightsStatus: RightsStatus;
  rightsNotes: string;
  approved: boolean;
  createdAt: string;
}

export interface PromptRevision {
  id: string;
  revision: number;
  language: Language;
  outputMode: OutputMode;
  renderedText: string;
  manualEdit?: string;
  contextFingerprint: string;
  createdAt: string;
}

export interface SceneItem {
  id: string;
  order: number;
  titleAr: string;
  titleEn: string;
  actionAr: string;
  actionEn: string;
  characterIds: string[];
  environmentId?: string;
  outputMode: OutputMode;
  composition: CompositionProfile;
  prompts: PromptRevision[];
  assets: AssetRevision[];
  qaStatus: QAStatus;
}

export interface PagePlanItem {
  id: string;
  pageNumber: number;
  kind: 'title' | 'copyright' | 'belongs_to' | 'welcome' | 'scene' | 'blank_back' | 'certificate' | 'outro';
  labelAr: string;
  labelEn: string;
  sceneId?: string;
  included: boolean;
}

export interface CoverConfig {
  mode: 'full_wrap' | 'artwork_only';
  subtitleAr: string;
  subtitleEn: string;
  authorName: string;
  backBlurbAr: string;
  backBlurbEn: string;
  showGuides: boolean;
  primaryColor: string;
  approved: boolean;
}

export interface SeriesTemplate {
  id: string;
  nameAr: string;
  nameEn: string;
  publisherName: string;
  defaultCategory: BookCategory;
  defaultStyle: string;
  defaultLineStyle: LineStyle;
  defaultComplexity: ComplexityLevel;
  defaultPrintProfile: PrintProfile;
  revision: number;
}

export interface BookProject {
  id: string;
  seriesId?: string;
  titleAr: string;
  titleEn: string;
  category: BookCategory;
  audience: string;
  artStyle: string;
  lineStyle: LineStyle;
  complexity: ComplexityLevel;
  defaultOutputMode: OutputMode;
  printProfile: PrintProfile;
  characters: CharacterDNA[];
  environments: EnvironmentDNA[];
  scenes: SceneItem[];
  frontMatter: {
    includeTitle: boolean;
    includeCopyright: boolean;
    includeBelongsTo: boolean;
    includeWelcome: boolean;
    includeCertificate: boolean;
  };
  cover: CoverConfig;
  marketing: {
    descriptionAr: string;
    descriptionEn: string;
    keywords: string[];
    samplePageLimit: number;
  };
  updatedAt: string;
  schemaVersion: number;
}

export interface KnowledgeItem {
  id: string;
  kind: 'style' | 'character_trait' | 'environment' | 'event' | 'print_rule';
  titleAr: string;
  titleEn: string;
  category: string;
  summaryAr: string;
  summaryEn: string;
  tags: string[];
  revision: number;
}

export interface JobRecord {
  jobId: string;
  kind: 'svg_inspect' | 'qa_evaluate' | 'portable_export' | 'batch_prompt';
  bookId: string;
  targetId: string;
  inputFingerprint: string;
  idempotencyKey: string;
  state: JobState;
  attempts: number;
  createdAt: string;
  updatedAt: string;
  error?: string;
}

export interface QACheckItem {
  id: string;
  scope: 'vector' | 'print' | 'cover' | 'rights' | 'identity' | 'pages';
  titleAr: string;
  titleEn: string;
  status: QAStatus;
  detailAr: string;
  detailEn: string;
  blocking: boolean;
}

export interface StudioState {
  schemaVersion: number;
  activeBookId: string;
  series: SeriesTemplate[];
  books: BookProject[];
  knowledge: KnowledgeItem[];
  blobs: Record<string, BlobRecord>;
  jobs: JobRecord[];
  lastSavedAt: string;
}

export interface StorageStatus {
  mode: 'indexeddb' | 'memory_fallback';
  messageAr: string;
  messageEn: string;
  lastSavedAt: string;
  error?: string;
}

export interface AppPreferences {
  language: Language;
  theme: ThemeMode;
  sidebarCollapsed: boolean;
}

export interface WorkspaceBackupEnvelope {
  format: 'bookevio.workspace.portable';
  schemaVersion: number;
  exportedAt: string;
  checksum: string;
  data: StudioState;
}

export interface PortableBookEnvelope {
  format: 'bookevio.project.portable';
  schemaVersion: number;
  exportedAt: string;
  checksum: string;
  book: BookProject;
  blobs: Record<string, BlobRecord>;
}

export interface PortableKnowledgeEnvelope {
  format: 'bookevio.knowledge.library';
  schemaVersion: number;
  exportedAt: string;
  checksum: string;
  items: KnowledgeItem[];
}
