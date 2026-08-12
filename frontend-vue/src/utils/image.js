const LEGACY_LOCAL_IMAGE_RE = /^\/imgs\//i;
const EXTERNAL_PLACEHOLDER_RE = /^https:\/\/dummyimage\.com\//i;

export const DEFAULT_AVATAR =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"%3E%3Crect width="120" height="120" rx="60" fill="%23ff6700"/%3E%3Ccircle cx="60" cy="46" r="20" fill="%23fff7ef"/%3E%3Cpath d="M24 104c5-22 19-34 36-34s31 12 36 34" fill="%23fff7ef"/%3E%3C/svg%3E';

export function resolveImage(image, fallback = '') {
  const value = String(image || '').trim();
  if (!value) {
    return fallback;
  }
  if (LEGACY_LOCAL_IMAGE_RE.test(value) || EXTERNAL_PLACEHOLDER_RE.test(value)) {
    return fallback;
  }
  return value;
}

export function resolveImageList(images, fallbacks = [], limit = 3) {
  return String(images || '')
    .split(',')
    .map((item, index) => resolveImage(item, fallbacks[index % fallbacks.length] || ''))
    .filter(Boolean)
    .slice(0, limit);
}
