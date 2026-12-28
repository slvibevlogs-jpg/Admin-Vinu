export type SupportedMediaMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface CompressedImageResult {
  dataUrl: string;
  mimeType: SupportedMediaMime;
  width: number;
  height: number;
  byteEstimate: number;
}

const MAX_DATA_URL_CHARS = 185_000;
const DIMENSION_STEPS = [1200, 960, 780, 640];
const QUALITY_STEPS = [0.84, 0.72, 0.6, 0.48];
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read image from gallery. Please select a JPG, PNG, or WebP screenshot.'));
    img.src = src;
  });
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mime: 'image/webp' | 'image/jpeg',
  quality: number,
): string | null {
  try {
    const out = canvas.toDataURL(mime, quality);
    if (!out.startsWith(`data:${mime};base64,`)) {
      return null;
    }
    return out;
  } catch {
    return null;
  }
}

export async function compressImageFileToDataUrl(
  file: File,
  maxChars: number = MAX_DATA_URL_CHARS,
): Promise<CompressedImageResult> {
  const hasImageMime = file.type.startsWith('image/');
  const hasImageExt = IMAGE_EXT_REGEX.test(file.name);
  if (!hasImageMime && !hasImageExt) {
    throw new Error(`"${file.name}" is not a supported image file.`);
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error(`"${file.name}" is too large (max 25 MB).`);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) {
      throw new Error(`"${file.name}" appears empty or corrupted.`);
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image compression.');
    }

    let bestResult: CompressedImageResult | null = null;

    for (const maxDim of DIMENSION_STEPS) {
      const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
      const targetW = Math.max(1, Math.round(naturalW * scale));
      const targetH = Math.max(1, Math.round(naturalH * scale));

      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      // Fill solid dark slate backing so transparent PNGs become crisp JPEG/WebP
      ctx.fillStyle = '#080b12';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of QUALITY_STEPS) {
        const webp = encodeCanvas(canvas, 'image/webp', quality);
        const jpeg = encodeCanvas(canvas, 'image/jpeg', quality);

        const candidates: { dataUrl: string; mimeType: SupportedMediaMime }[] = [];
        if (webp) candidates.push({ dataUrl: webp, mimeType: 'image/webp' });
        if (jpeg) candidates.push({ dataUrl: jpeg, mimeType: 'image/jpeg' });
        candidates.sort((a, b) => a.dataUrl.length - b.dataUrl.length);

        const smallest = candidates[0];
        if (!smallest) continue;

        const current: CompressedImageResult = {
          dataUrl: smallest.dataUrl,
          mimeType: smallest.mimeType,
          width: targetW,
          height: targetH,
          byteEstimate: Math.round((smallest.dataUrl.length * 3) / 4),
        };

        if (!bestResult || current.dataUrl.length < bestResult.dataUrl.length) {
          bestResult = current;
        }

        if (current.dataUrl.length <= maxChars) {
          return current;
        }
      }
    }

    if (bestResult && bestResult.dataUrl.length <= 198_000) {
      return bestResult;
    }

    throw new Error(
      `"${file.name}" could not be compressed enough for cloud upload. Try a standard screenshot.`,
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
