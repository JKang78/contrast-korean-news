export const FALLBACK_SIGNATURE = 'photo-1504711434969-e33886168f5c';

export const isPlaceholderThumbnail = (url?: string | null) => {
  if (!url) return true;
  return url.includes(FALLBACK_SIGNATURE);
};
