import type { SourceTier } from '../types/motolens.ts';

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export function clampText(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

export function isAllowedImageMime(mime: string): boolean {
  return ALLOWED_IMAGE_MIMES.has(mime.trim().toLowerCase());
}

/**
 * Allows only public http/https URLs and blocks loopback, link-local, and RFC1918 private hosts.
 */
export function sanitizeSafeWebUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Classifies external citations into Blueprint §3 priority tiers (2–6).
 * Tier 1 is reserved strictly for internal validated database entries.
 */
export function classifyExternalSourceTier(
  urlStr: string,
  titleStr: string
): {
  sourceTier: SourceTier;
  trustLevel: 'Tinggi' | 'Sedang' | 'Rendah';
} {
  const hay = `${urlStr} ${titleStr}`.toLowerCase();
  if (
    hay.includes('service manual') ||
    hay.includes('manual servis') ||
    hay.includes('buku pedoman') ||
    hay.includes('.pdf')
  ) {
    return { sourceTier: 2, trustLevel: 'Tinggi' };
  }
  if (
    hay.includes('parts') ||
    hay.includes('katalog') ||
    hay.includes('part-catalog') ||
    hay.includes('epc')
  ) {
    return { sourceTier: 3, trustLevel: 'Tinggi' };
  }
  if (
    hay.includes('astra-honda') ||
    hay.includes('yamaha-motor') ||
    hay.includes('suzuki.co.id') ||
    hay.includes('kawasaki-motor') ||
    hay.includes('vespa.co.id') ||
    hay.includes('official')
  ) {
    return { sourceTier: 4, trustLevel: 'Tinggi' };
  }
  if (
    hay.includes('forum') ||
    hay.includes('kaskus') ||
    hay.includes('reddit') ||
    hay.includes('blogspot') ||
    hay.includes('wordpress') ||
    hay.includes('facebook')
  ) {
    return { sourceTier: 6, trustLevel: 'Rendah' };
  }
  return { sourceTier: 5, trustLevel: 'Sedang' };
}
