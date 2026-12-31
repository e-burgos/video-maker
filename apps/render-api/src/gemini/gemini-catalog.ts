export const GEMINI_API_HOST = 'generativelanguage.googleapis.com';
export const GEMINI_API_BASE_URL = `https://${GEMINI_API_HOST}/v1beta`;
export const GEMINI_API_REVISION = '2026-05-20';

export const GEMINI_IMAGE_SIZES = ['1K', '2K', '4K'] as const;
export type GeminiImageSize = (typeof GEMINI_IMAGE_SIZES)[number];

export const GEMINI_IMAGE_ASPECT_RATIOS = ['1:1', '4:5', '3:4', '9:16', '16:9', '4:3', '3:2', '2:3', '21:9', '5:4', '4:1', '1:4'] as const;
export type GeminiImageAspectRatio = (typeof GEMINI_IMAGE_ASPECT_RATIOS)[number];

export const GEMINI_VIDEO_ASPECT_RATIOS = ['9:16', '16:9'] as const;
export const GEMINI_VIDEO_RESOLUTIONS = ['360p', '720p', '1080p'] as const;
export type GeminiVideoResolution = (typeof GEMINI_VIDEO_RESOLUTIONS)[number];
export const GEMINI_VIDEO_MIN_SECONDS = 3;
export const GEMINI_VIDEO_MAX_SECONDS = 15;

export interface GeminiModelOption {
  readonly id: string;
  readonly label: string;
  readonly description: string;
}

export interface GeminiImageModel extends GeminiModelOption {
  readonly usdPerImage: Readonly<Record<GeminiImageSize, number>>;
}

export interface GeminiVideoModel extends GeminiModelOption {
  readonly usdPerSecond: Readonly<Record<GeminiVideoResolution, number>>;
}

export const GEMINI_IMAGE_MODELS: readonly GeminiImageModel[] = [
  {
    id: 'gemini-nano-banana-3',
    label: 'Nano Banana 3',
    description: 'El más nuevo y recomendado por Google: realista, edita con referencias',
    usdPerImage: { '1K': 0.0336, '2K': 0.0504, '4K': 0.113 },
  },
  {
    id: 'gemini-3-pro-image',
    label: 'Nano Banana Pro',
    description: 'Más detalle y mejor texto dentro de la imagen, más caro',
    usdPerImage: { '1K': 0.134, '2K': 0.134, '4K': 0.24 },
  },
  {
    id: 'gemini-3.1-flash-lite-image',
    label: 'Nano Banana 2 Lite',
    description: 'El más barato, para bocetos y pruebas',
    usdPerImage: { '1K': 0.0336, '2K': 0.0504, '4K': 0.113 },
  },
];

export const GEMINI_VIDEO_MODELS: readonly GeminiVideoModel[] = [
  {
    id: 'gemini-omni-1.2-flash',
    label: 'Gemini Omni Flash',
    description: 'Clips realistas de 3 a 15 segundos con audio, desde texto e imágenes de referencia',
    usdPerSecond: { '360p': 0.023, '720p': 0.07, '1080p': 0.104 },
  },
];

export const DEFAULT_GEMINI_IMAGE_MODEL = 'gemini-nano-banana-3';
export const DEFAULT_GEMINI_VIDEO_MODEL = 'gemini-omni-1.2-flash';

export function findGeminiImageModel(id: string): GeminiImageModel | null {
  return GEMINI_IMAGE_MODELS.find((model) => model.id === id) ?? null;
}

export function findGeminiVideoModel(id: string): GeminiVideoModel | null {
  return GEMINI_VIDEO_MODELS.find((model) => model.id === id) ?? null;
}

export function estimateGeminiImageUsd(modelId: string, size: GeminiImageSize, count: number): number {
  const model = findGeminiImageModel(modelId) ?? findGeminiImageModel(DEFAULT_GEMINI_IMAGE_MODEL);
  return (model?.usdPerImage[size] ?? 0) * count;
}

export function estimateGeminiVideoUsd(modelId: string, resolution: GeminiVideoResolution, seconds: number): number {
  const model = findGeminiVideoModel(modelId) ?? findGeminiVideoModel(DEFAULT_GEMINI_VIDEO_MODEL);
  return (model?.usdPerSecond[resolution] ?? 0) * seconds;
}
