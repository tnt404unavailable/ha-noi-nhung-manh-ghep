import { assetUrl } from './assetUrl';

export const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v|3gp|ogv)(\?|#|$)/i;

export const SYMBOLIC_EAT_IMG = '/images/stock/pho-beef.webp';
export const SYMBOLIC_PLAY_IMG = '/images/stock/hanoi-old-quarter.webp';
export const SYMBOLIC_STORY_IMG = '/images/stock/long-bien-dusk.webp';

export function isVideoMediaUrl(url) {
  const s = String(url || '').trim();
  if (!s) return false;
  if (VIDEO_EXT_RE.test(s)) return true;
  if (/^data:video\//i.test(s)) return true;
  return false;
}

export function getSymbolicImageForCategory(category) {
  const c = String(category || '').toLowerCase();
  if (c.includes('ăn')) return assetUrl(SYMBOLIC_EAT_IMG);
  if (c.includes('tâm sự') || c.includes('phóng sự') || c.includes('chuyện')) {
    return assetUrl(SYMBOLIC_STORY_IMG);
  }
  return assetUrl(SYMBOLIC_PLAY_IMG);
}

/**
 * Returns a crisp static image URL for cards/thumbnails/backgrounds.
 * Never passes a video URL into <img src=...>; falls back to a symbolic Hanoi photo.
 */
export function resolveCardImage(url, category) {
  const s = String(url || '')
    .trim()
    .replace(/^http:\/\/hanoipins\.io\.vn\//i, 'https://hanoipins.io.vn/')
    .replace(/^http:\/\/www\.hanoipins\.io\.vn\//i, 'https://hanoipins.io.vn/');
  if (!s || isVideoMediaUrl(s)) {
    return getSymbolicImageForCategory(category);
  }
  return assetUrl(s);
}
