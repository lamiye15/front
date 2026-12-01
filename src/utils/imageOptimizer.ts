export const FALLBACK_VILLA_IMAGE =
  'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&fm=webp&w=1000&q=75';

/**
 * Optimizes Unsplash image URLs with WebP format, adaptive quality, and target width.
 * Non-Unsplash URLs (local assets or custom host uploads) are returned untouched.
 */
export function getOptimizedImageUrl(url: string, width = 800, quality = 75): string {
  if (!url || !url.includes('images.unsplash.com')) {
    return url;
  }

  try {
    const parsed = new URL(url);
    parsed.searchParams.set('auto', 'format');
    parsed.searchParams.set('fit', 'crop');
    parsed.searchParams.set('fm', 'webp');
    parsed.searchParams.set('w', String(width));
    parsed.searchParams.set('q', String(quality));
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Generates responsive srcset widths for Unsplash images so mobile devices
 * download smaller WebP files while desktop/retina gets crisp imagery.
 */
export function getResponsiveImageSrcSet(url: string, widths: number[] = [400, 800, 1200], quality = 75): string | undefined {
  if (!url || !url.includes('images.unsplash.com')) {
    return undefined;
  }
  return widths.map((w) => `${getOptimizedImageUrl(url, w, quality)} ${w}w`).join(', ');
}
