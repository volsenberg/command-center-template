export type CacheNamespace = "dataset" | "drilldown";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

interface NamespaceState {
  store: Map<string, CacheEntry<unknown>>;
  pending: Map<string, Promise<unknown>>;
  maxEntries: number;
}

interface ServerCacheState {
  namespaces: Record<CacheNamespace, NamespaceState>;
}

const DEFAULT_TTL_MS = 5 * 60 * 1000;

const globalForCache = globalThis as typeof globalThis & {
  __commandCenterServerCache?: ServerCacheState;
};

function getState(): ServerCacheState {
  if (!globalForCache.__commandCenterServerCache) {
    globalForCache.__commandCenterServerCache = {
      namespaces: {
        dataset: { store: new Map(), pending: new Map(), maxEntries: 20 },
        drilldown: { store: new Map(), pending: new Map(), maxEntries: 150 },
      },
    };
  }
  return globalForCache.__commandCenterServerCache;
}

function pruneStore(
  store: Map<string, CacheEntry<unknown>>,
  maxEntries: number,
  now: number,
): void {
  for (const [k, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(k);
    }
  }
  while (store.size >= maxEntries) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export interface ServerCacheOptions<T> {
  ttlMs?: number;
  namespace?: CacheNamespace;
  shouldCache?: (value: T) => boolean;
}

export async function getOrSetServerCache<T>(
  key: string,
  loader: () => Promise<T>,
  ttlOrOptions: number | ServerCacheOptions<T> = DEFAULT_TTL_MS,
): Promise<T> {
  const opts: ServerCacheOptions<T> =
    typeof ttlOrOptions === "number" ? { ttlMs: ttlOrOptions } : ttlOrOptions;
  const ttlMs = opts.ttlMs ?? DEFAULT_TTL_MS;
  const namespace = opts.namespace ?? "drilldown";
  const shouldCache = opts.shouldCache;

  const { store, pending, maxEntries } = getState().namespaces[namespace];
  const now = Date.now();

  const existing = store.get(key);
  if (existing && existing.expiresAt > now) {
    return existing.value as T;
  }

  const inflight = pending.get(key);
  if (inflight) {
    return inflight as Promise<T>;
  }

  const promise = loader()
    .then((value) => {
      if (!shouldCache || shouldCache(value)) {
        const writeTime = Date.now();
        if (store.size >= maxEntries) {
          pruneStore(store, maxEntries, writeTime);
        }
        store.set(key, { value, expiresAt: writeTime + ttlMs });
      }
      return value;
    })
    .finally(() => {
      pending.delete(key);
    });

  pending.set(key, promise);
  return promise;
}

export function clearServerCache(): void {
  const { namespaces } = getState();
  for (const ns of Object.values(namespaces)) {
    ns.store.clear();
  }
}
