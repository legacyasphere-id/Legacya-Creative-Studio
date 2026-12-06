import { DEFAULT_BRAND_TOKENS } from '../tokens/defaultTokens.ts';
import type {
  AssetMetadataRow,
  BrandSystemTokens,
  CreativeBrief,
  SlideCategory,
  SlideImagePromptEntry,
  SlideVideoPromptEntry,
  StoryboardSlide,
  StudioAsset,
  VideoAspectRatio,
  VideoCameraMovement,
  VideoTargetGenerator,
} from '../types/studio.ts';

export const VIDEO_TARGET_GENERATORS: VideoTargetGenerator[] = [
  'Veo',
  'Runway',
  'Kling',
  'Google Flow',
];

export const VIDEO_NEGATIVE_PROMPT =
  'baked-in text, typography, letters, words, numbers, subtitles, captions, watermarks, signatures, logos, UI chrome, browser chrome, cursors, buttons, neon glow, warped geometry, flicker, morphing artifacts';

export const ASSET_METADATA_CSV_COLUMNS: ReadonlyArray<keyof AssetMetadataRow> = [
  'asset_id',
  'filename',
  'slide_id',
  'media_type',
  'title',
  'description',
  'prompt',
  'negative_prompt',
  'keywords',
  'category',
  'aspect_ratio',
  'dimensions',
  'duration_sec',
  'brand_palette',
  'provenance',
];

const STOPWORDS = new Set([
  'with',
  'from',
  'that',
  'this',
  'into',
  'your',
  'their',
  'they',
  'them',
  'over',
  'under',
  'without',
  'only',
  'most',
  'more',
  'than',
  'when',
  'what',
  'where',
  'which',
  'while',
  'have',
  'will',
  'across',
  'every',
  'three',
]);

function selectCameraSpecForSlide(category: SlideCategory): {
  cameraMovement: VideoCameraMovement;
  cameraMovementLabel: string;
  motionPacing: string;
  durationSec: number;
} {
  switch (category) {
    case 'cover_hook':
      return {
        cameraMovement: 'dolly',
        cameraMovementLabel: 'Slow precision dolly push-in along central architectural axis',
        motionPacing: 'Deliberate 24fps opening cadence with calm structural momentum',
        durationSec: 6,
      };
    case 'problem_statement':
    case 'summary':
      return {
        cameraMovement: 'locked_editorial_tripod',
        cameraMovementLabel: 'Locked editorial tripod frame with restrained directional shadow drift',
        motionPacing: 'Still architectural composure with subtle ambient light progression',
        durationSec: 5,
      };
    case 'closing_slide':
      return {
        cameraMovement: 'locked_editorial_tripod',
        cameraMovementLabel: 'Locked editorial tripod composition holding calm geometric equilibrium',
        motionPacing: 'Restrained closing hold with slow natural highlight settle',
        durationSec: 6,
      };
    case 'comparison':
    case 'process_steps':
      return {
        cameraMovement: 'slow_pan',
        cameraMovementLabel: 'Controlled horizontal slow pan across structured geometric planes',
        motionPacing: 'Measured lateral sweep matching analytical reading cadence',
        durationSec: 5,
      };
    case 'website_product_showcase':
    case 'service_showcase':
    case 'advertising_showcase':
    case 'case_study':
    case 'educational_content':
    default:
      return {
        cameraMovement: 'parallax',
        cameraMovementLabel:
          'Subtle lateral camera parallax revealing foreground travertine and background steel depth',
        motionPacing: 'Smooth shallow-depth parallax with tactile surface clarity',
        durationSec: 5,
      };
  }
}

export function resolveVideoCameraLabel(cameraMovement: VideoCameraMovement): string {
  switch (cameraMovement) {
    case 'dolly':
      return 'Slow precision dolly push-in along central architectural axis';
    case 'slow_pan':
      return 'Controlled horizontal slow pan across structured geometric planes';
    case 'locked_editorial_tripod':
      return 'Locked editorial tripod frame with restrained directional shadow drift';
    case 'parallax':
      return 'Subtle lateral camera parallax revealing foreground travertine and background steel depth';
  }
}

/**
 * Compiles the deterministic per-slide Video / Motion Prompt Matrix for Veo, Runway, Kling, and Google Flow.
 * Enforces zero baked-in text, watermarks, or UI chrome across every scene.
 */
export function buildVideoPromptMatrix(
  storyboard: StoryboardSlide[],
  brandTokens: BrandSystemTokens = DEFAULT_BRAND_TOKENS,
  aspectRatio: VideoAspectRatio = '3:4'
): SlideVideoPromptEntry[] {
  const validRatio: VideoAspectRatio =
    aspectRatio === '9:16' || aspectRatio === '16:9' || aspectRatio === '3:4'
      ? aspectRatio
      : '3:4';

  const bgPrimary = brandTokens.colors.backgroundPrimary;
  const bgSecondary = brandTokens.colors.backgroundSecondary;
  const surfaceDark = brandTokens.colors.surfaceDark;
  const textOnDark = brandTokens.colors.textOnDark;
  const borderStone = brandTokens.colors.border;

  return storyboard.map((slide) => {
    const cleanHeadline = slide.primaryHeadline
      .replace(/["']/g, '')
      .replace(/\.$/, '')
      .trim()
      .toLowerCase();
    const focalClean = (slide.visualFocalPoint || 'architectural geometric balance')
      .replace(/\.$/, '')
      .trim();

    const subjectFraming = `Medium-wide editorial architectural framing centered on ${focalClean.toLowerCase()}, translating ${cleanHeadline} into physical stone, brushed steel, and measured negative space`;

    const { cameraMovement, cameraMovementLabel, motionPacing, durationSec } =
      selectCameraSpecForSlide(slide.category);

    const isDarkSurface =
      slide.backgroundTreatment === 'deep_navy' || slide.backgroundTreatment === 'ink_black';

    const lightingAndColorGrade = isDarkSurface
      ? `Low-key architectural studio lighting anchored in ${surfaceDark} matte slate shadows, ${textOnDark} soft rim highlights, and ${borderStone} warm stone reflections`
      : `Diffused natural north-light studio color grade over ${bgPrimary} warm travertine and ${bgSecondary} architectural plaster with ${surfaceDark} structural steel accents`;

    const videoPrompt = `${subjectFraming}. Camera: ${cameraMovementLabel}. Lighting and color grade: ${lightingAndColorGrade}. Motion pacing: ${motionPacing}. Format: ${durationSec}s clip in ${validRatio} aspect ratio for Veo, Runway, Kling, and Google Flow, photorealistic editorial cinematography, strictly no text, no typography, no watermarks, and no UI chrome.`;

    return {
      slideId: slide.id,
      slideNumber: slide.slideNumber,
      category: slide.category,
      layoutPattern: slide.layoutPattern,
      headline: slide.primaryHeadline,
      subjectFraming,
      cameraMovement,
      cameraMovementLabel,
      lightingAndColorGrade,
      motionPacing,
      durationSec,
      aspectRatio: validRatio,
      videoPrompt,
      negativePrompt: VIDEO_NEGATIVE_PROMPT,
      targetGenerators: [...VIDEO_TARGET_GENERATORS],
      source: 'local_deterministic',
    };
  });
}

function slugifySegment(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  return cleaned || fallback;
}

export function resolveAspectDimensions(
  aspectRatio: string,
  brandTokens: BrandSystemTokens = DEFAULT_BRAND_TOKENS
): string {
  switch (aspectRatio) {
    case '3:4':
      return `${brandTokens.layout.canvasWidth || 1080}x${brandTokens.layout.canvasHeight || 1440}`;
    case '4:3':
      return '1440x1080';
    case '1:1':
      return '1080x1080';
    case '16:9':
      return '1920x1080';
    case '9:16':
      return '1080x1920';
    default:
      return '1080x1440';
  }
}

function extractBriefKeywords(brief?: Partial<CreativeBrief>): string[] {
  if (!brief) return [];
  const rawPool = [brief.projectName || '', brief.carouselTopic || '', brief.productOrService || '']
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 4 && !STOPWORDS.has(token));

  const unique: string[] = [];
  for (const word of rawPool) {
    if (!unique.includes(word)) {
      unique.push(word);
    }
    if (unique.length >= 5) break;
  }
  return unique;
}

function formatKeywordsTagString(tags: string[]): string {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const tag of tags) {
    const clean = tag.trim().toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      normalized.push(clean);
    }
  }
  return normalized.join('; ');
}

function formatBrandPaletteSummary(brandTokens: BrandSystemTokens): string {
  const { backgroundPrimary, surfaceDark, textPrimary, border } = brandTokens.colors;
  return `${backgroundPrimary}; ${surfaceDark}; ${textPrimary}; ${border}`;
}

export interface AssetMetadataCatalogInput {
  brief?: Partial<CreativeBrief>;
  storyboard: StoryboardSlide[];
  assets?: StudioAsset[];
  brandTokens?: BrandSystemTokens;
}

export interface AssetMetadataCatalogOptions {
  videoAspectRatio?: VideoAspectRatio;
  imagePromptMatrix?: SlideImagePromptEntry[];
  videoPromptMatrix?: SlideVideoPromptEntry[];
}

/**
 * Generates structured metadata rows covering all project image plates, video scene prompts,
 * and StudioAsset items for DAM ingestion, stock workflows, and campaign handoff.
 */
export function buildAssetMetadataCatalog(
  input: AssetMetadataCatalogInput,
  options: AssetMetadataCatalogOptions = {},
  buildImagePromptsFn?: (
    storyboard: StoryboardSlide[],
    brandTokens: BrandSystemTokens
  ) => SlideImagePromptEntry[]
): AssetMetadataRow[] {
  const brandTokens = input.brandTokens || DEFAULT_BRAND_TOKENS;
  const storyboard = input.storyboard || [];
  const assets = input.assets || [];
  const videoAspectRatio = options.videoAspectRatio || '3:4';
  const paletteSummary = formatBrandPaletteSummary(brandTokens);
  const briefKeywords = extractBriefKeywords(input.brief);
  const projectSlug = slugifySegment(input.brief?.projectName || 'legacya_studio', 'legacya_studio');

  const imageMatrix =
    options.imagePromptMatrix ||
    (buildImagePromptsFn ? buildImagePromptsFn(storyboard, brandTokens) : []);

  const videoMatrix =
    options.videoPromptMatrix || buildVideoPromptMatrix(storyboard, brandTokens, videoAspectRatio);

  const slideById = new Map<string, StoryboardSlide>();
  for (const slide of storyboard) {
    slideById.set(slide.id, slide);
  }

  const rows: AssetMetadataRow[] = [];
  const usedIds = new Set<string>();
  const ensureUniqueId = (candidate: string): string => {
    if (!usedIds.has(candidate)) {
      usedIds.add(candidate);
      return candidate;
    }
    let idx = 2;
    while (usedIds.has(`${candidate}_${idx}`)) {
      idx += 1;
    }
    const resolved = `${candidate}_${idx}`;
    usedIds.add(resolved);
    return resolved;
  };

  // 1. Per-slide Image Prompt Plates
  for (const imgEntry of imageMatrix) {
    const slide = slideById.get(imgEntry.slideId);
    const ratioSlug = imgEntry.aspectRatio.replace(':', 'x');
    const slideNumPadded = String(imgEntry.slideNumber).padStart(2, '0');
    const assetId = ensureUniqueId(`img_plate_${imgEntry.slideId}`);

    rows.push({
      asset_id: assetId,
      filename: `${projectSlug}_${imgEntry.slideId}_plate_${ratioSlug}.png`,
      slide_id: imgEntry.slideId,
      media_type: 'image',
      title: `Slide ${slideNumPadded} Image Plate - ${imgEntry.headline}`,
      description: `${slide?.narrativePurpose || 'Editorial slide visual plate.'} Focal point: ${imgEntry.visualConcept}`,
      prompt: imgEntry.flowMcpPrompt,
      negative_prompt: imgEntry.negativePrompt,
      keywords: formatKeywordsTagString([
        'legacya sphere',
        'editorial',
        'image',
        imgEntry.category.replace(/_/g, ' '),
        imgEntry.layoutPattern.replace(/_/g, ' '),
        imgEntry.recommendedAssetCategory.replace(/_/g, ' '),
        imgEntry.aspectRatio,
        'zero-baked-text',
        ...briefKeywords,
      ]),
      category: imgEntry.category,
      aspect_ratio: imgEntry.aspectRatio,
      dimensions: resolveAspectDimensions(imgEntry.aspectRatio, brandTokens),
      duration_sec: 0,
      brand_palette: paletteSummary,
      provenance: 'LEGACYA SPHERE Deterministic Image Prompt Matrix (Zero Baked-In Text)',
    });
  }

  // 2. Per-slide Video / Motion Scene Prompts
  for (const vidEntry of videoMatrix) {
    const ratioSlug = vidEntry.aspectRatio.replace(':', 'x');
    const slideNumPadded = String(vidEntry.slideNumber).padStart(2, '0');
    const assetId = ensureUniqueId(`vid_scene_${vidEntry.slideId}`);

    rows.push({
      asset_id: assetId,
      filename: `${projectSlug}_${vidEntry.slideId}_motion_${ratioSlug}.mp4`,
      slide_id: vidEntry.slideId,
      media_type: 'video',
      title: `Slide ${slideNumPadded} Motion Scene - ${vidEntry.headline}`,
      description: `${vidEntry.subjectFraming}. Camera: ${vidEntry.cameraMovementLabel}. Pacing: ${vidEntry.motionPacing}.`,
      prompt: vidEntry.videoPrompt,
      negative_prompt: vidEntry.negativePrompt,
      keywords: formatKeywordsTagString([
        'legacya sphere',
        'editorial motion',
        'video',
        vidEntry.category.replace(/_/g, ' '),
        vidEntry.cameraMovement.replace(/_/g, ' '),
        vidEntry.aspectRatio,
        'zero-baked-text',
        ...briefKeywords,
      ]),
      category: vidEntry.category,
      aspect_ratio: vidEntry.aspectRatio,
      dimensions: resolveAspectDimensions(vidEntry.aspectRatio, brandTokens),
      duration_sec: vidEntry.durationSec,
      brand_palette: paletteSummary,
      provenance:
        vidEntry.source === 'gemini_api'
          ? 'LEGACYA SPHERE Gemini API Video Prompt Matrix (Zero Baked-In Text)'
          : 'LEGACYA SPHERE Deterministic Video Prompt Matrix (Zero Baked-In Text)',
    });
  }

  // 3. Project StudioAsset Catalog Items
  for (const asset of assets) {
    const ext = asset.previewDataUrl.startsWith('data:image/svg+xml')
      ? 'svg'
      : asset.previewDataUrl.startsWith('data:image/jpeg')
      ? 'jpg'
      : 'png';
    const ratioSlug = asset.aspectRatio.replace(':', 'x');
    const assetSlug = slugifySegment(asset.id, 'studio_asset');
    const assetId = ensureUniqueId(asset.id);

    rows.push({
      asset_id: assetId,
      filename: `${assetSlug}_${ratioSlug}.${ext}`,
      slide_id: asset.intendedSlideId || 'global',
      media_type: 'image',
      title: asset.name,
      description: `Studio ${asset.category.replace(/_/g, ' ')} asset (${asset.status})${
        asset.intendedSlideId ? ` linked to ${asset.intendedSlideId}` : ' available across slides'
      }.`,
      prompt:
        asset.prompt ||
        'Deterministic studio vector geometry asset; no raster diffusion prompt required.',
      negative_prompt: 'baked-in text, typography, watermarks, signatures, third-party logos',
      keywords: formatKeywordsTagString([
        'legacya sphere',
        'studio asset',
        'image',
        asset.category.replace(/_/g, ' '),
        asset.aspectRatio,
        asset.status,
        ...briefKeywords,
      ]),
      category: asset.category,
      aspect_ratio: asset.aspectRatio,
      dimensions: resolveAspectDimensions(asset.aspectRatio, brandTokens),
      duration_sec: 0,
      brand_palette: paletteSummary,
      provenance: asset.provenance,
    });
  }

  return rows;
}

const FORMULA_TRIGGER_CHARS = new Set(['=', '+', '-', '@', '\t', '\r']);

/**
 * Neutralizes spreadsheet formula injection (CSV / DDE injection) by prefixing a single quote
 * whenever a cell begins with =, +, -, @, \t, or \r (or leading spaces before =, +, -, @).
 */
export function neutralizeCsvFormulaCell(value: string): string {
  if (!value) return '';
  const firstChar = value[0];
  const trimmedFirst = value.trimStart()[0];
  if (
    FORMULA_TRIGGER_CHARS.has(firstChar) ||
    (trimmedFirst !== undefined &&
      (trimmedFirst === '=' ||
        trimmedFirst === '+' ||
        trimmedFirst === '-' ||
        trimmedFirst === '@'))
  ) {
    return `'${value}`;
  }
  return value;
}

/**
 * Formats a single cell per RFC 4180 after formula-injection neutralization.
 */
export function escapeRfc4180CsvCell(raw: string | number | boolean | null | undefined): string {
  const asString = raw === null || raw === undefined ? '' : String(raw);
  const safeValue = neutralizeCsvFormulaCell(asString);
  if (
    safeValue.includes(',') ||
    safeValue.includes('"') ||
    safeValue.includes('\r') ||
    safeValue.includes('\n') ||
    safeValue.includes('\t')
  ) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

/**
 * Serializes AssetMetadataRow items into an RFC 4180 compliant CSV string with UTF-8 BOM
 * and CRLF record delimiters.
 */
export function serializeAssetMetadataCsv(rows: AssetMetadataRow[]): string {
  const headerLine = ASSET_METADATA_CSV_COLUMNS.join(',');
  const dataLines = rows.map((row) =>
    ASSET_METADATA_CSV_COLUMNS.map((col) => escapeRfc4180CsvCell(row[col])).join(',')
  );
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}\r\n`;
}
