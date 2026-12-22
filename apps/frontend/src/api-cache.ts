type CacheEntry = { expiresAt: number; value: unknown };

const cache = new Map<string, CacheEntry>();
const pending = new Map<string, Promise<unknown>>();
const generations = new Map<string, number>();
const MAX_ENTRIES = 250;

/** Short lived, user-scoped cache for authenticated GETs. Concurrent identical reads share one request. */
export async function readThrough<T>(userId: string, key: string, load: () => Promise<T>, ttlMs = 12_000): Promise<T> {
  const cacheKey = `${userId}:${generations.get(userId) ?? 0}:${key}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    cache.delete(cacheKey);
    cache.set(cacheKey, hit);
    return structuredClone(hit.value) as T;
  }
  if (hit) cache.delete(cacheKey);

  const existing = pending.get(cacheKey);
  if (existing) return structuredClone(await existing) as T;

  const request = load().then((value) => {
    cache.set(cacheKey, { value, expiresAt: Date.now() + ttlMs });
    while (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    return value;
  }).finally(() => pending.delete(cacheKey));
  pending.set(cacheKey, request);
  return structuredClone(await request) as T;
}

/** A successful write invalidates all cached reads for that user. */
export function invalidateUserCache(userId: string): void {
  generations.set(userId, (generations.get(userId) ?? 0) + 1);
  const prefix = `${userId}:`;
  for (const key of cache.keys()) if (key.startsWith(prefix)) cache.delete(key);
  for (const key of pending.keys()) if (key.startsWith(prefix)) pending.delete(key);
}

export function clearApiCache(): void {
  cache.clear();
  pending.clear();
  generations.clear();
}
