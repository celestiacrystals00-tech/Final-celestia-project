export interface PreparedImagePayload {
  mimeType: string;
  dataUrl: string;
  fileName: string;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image file.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid image data.'));
    img.src = src;
  });
}

/**
 * Optimizes uploaded raster images to fit comfortably inside persistent Firestore media_assets (< 700 KB)
 * while preserving crisp resolution (up to 1400px) and PNG alpha transparency when needed.
 */
export async function prepareImageForUpload(file: File): Promise<PreparedImagePayload> {
  const rawDataUrl = await readAsDataUrl(file);
  if (file.type === 'image/gif' && rawDataUrl.length <= 680000) {
    return { mimeType: file.type, dataUrl: rawDataUrl, fileName: file.name };
  }

  try {
    const img = await loadHtmlImage(rawDataUrl);
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round((img.width || 1) * scale));
    const targetH = Math.max(1, Math.round((img.height || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { mimeType: file.type, dataUrl: rawDataUrl, fileName: file.name };
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Keep WEBP for crisp quality + small size + alpha support; fallback to JPEG if needed
    const tryFormats: Array<{ mime: string; quality: number }> = [
      { mime: 'image/webp', quality: 0.88 },
      { mime: 'image/webp', quality: 0.76 },
      { mime: 'image/jpeg', quality: 0.82 },
      { mime: 'image/jpeg', quality: 0.68 },
    ];

    if (file.type === 'image/png') {
      const pngUrl = canvas.toDataURL('image/png');
      if (pngUrl.length <= 680000) {
        return { mimeType: 'image/png', dataUrl: pngUrl, fileName: file.name };
      }
    }

    for (const fmt of tryFormats) {
      const candidate = canvas.toDataURL(fmt.mime, fmt.quality);
      if (candidate.startsWith(`data:${fmt.mime}`) && candidate.length <= 680000) {
        return { mimeType: fmt.mime, dataUrl: candidate, fileName: file.name };
      }
    }

    // Multi-step tighter resize passes so uploaded assets always fit persistent Firestore media_assets (< 700 KB)
    let curCanvas = canvas;
    for (let pass = 0; pass < 4; pass++) {
      const nextW = Math.max(240, Math.round(curCanvas.width * 0.72));
      const nextH = Math.max(240, Math.round(curCanvas.height * 0.72));
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = nextW;
      smallCanvas.height = nextH;
      const smallCtx = smallCanvas.getContext('2d');
      if (!smallCtx) break;
      smallCtx.drawImage(curCanvas, 0, 0, nextW, nextH);

      for (const fmt of [
        { mime: 'image/webp', quality: 0.72 },
        { mime: 'image/webp', quality: 0.56 },
        { mime: 'image/jpeg', quality: 0.7 },
        { mime: 'image/jpeg', quality: 0.55 },
      ]) {
        const compact = smallCanvas.toDataURL(fmt.mime, fmt.quality);
        if (compact.startsWith(`data:${fmt.mime}`) && compact.length <= 680000) {
          return { mimeType: fmt.mime, dataUrl: compact, fileName: file.name };
        }
      }
      curCanvas = smallCanvas;
    }
  } catch {
    // Fallback to raw data URL only if it fits within safe limits
  }

  if (rawDataUrl.length <= 680000) {
    return { mimeType: file.type, dataUrl: rawDataUrl, fileName: file.name };
  }
  throw new Error('Image is too large after optimization. Please choose a smaller image.');
}
