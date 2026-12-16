// Cloudflare adds a default cache to the standard CacheStorage interface.
interface CacheStorage {
  readonly default: Cache;
}
