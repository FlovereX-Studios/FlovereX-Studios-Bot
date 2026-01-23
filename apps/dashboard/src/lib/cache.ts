// Simple in-memory cache with TTL for Discord API calls
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<any>>();

export function getCachedData<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }

  return entry.data as T;
}

export function setCachedData<T>(
  key: string,
  data: T,
  ttlSeconds: number = 60,
): void {
  cache.set(key, {
    data,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export function clearCache(pattern?: string): void {
  if (!pattern) {
    cache.clear();
    return;
  }

  const keysToDelete = Array.from(cache.keys()).filter((key) =>
    key.includes(pattern),
  );
  keysToDelete.forEach((key) => cache.delete(key));
}
