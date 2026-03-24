import Redis from "ioredis";

const ONE_DAY_SECONDS = 60 * 60 * 24;

type CacheValue = string;

const memoryCache = new Map<string, { value: CacheValue; expiresAt: number }>();
const memoryCounters = new Map<string, { value: number; expiresAt: number }>();
const memorySortedSets = new Map<string, { scoreMap: Map<string, number>; expiresAt: number }>();

let redisClient: Redis | null = null;

function getRedisClient(): Redis | null {
  if (redisClient) {
    return redisClient;
  }

  if (process.env.NODE_ENV !== "production") {
    // 개발 환경에서는 메모리 캐시만 사용해 ioredis 관련 경고를 피한다.
    return null;
  }

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    return null;
  }

  try {
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
    });
    redisClient.on("error", () => {
      // 개발 환경에서 Redis 미실행 상황을 허용하기 위해 에러를 소비한다.
    });
    return redisClient;
  } catch {
    return null;
  }
}

export async function getCache<T>(key: string): Promise<T | null> {
  const client = getRedisClient();
  if (client) {
    try {
      if (client.status === "wait") {
        await client.connect();
      }
      const cached = await client.get(key);
      if (!cached) {
        return null;
      }
      return JSON.parse(cached) as T;
    } catch {
      return null;
    }
  }

  const cached = memoryCache.get(key);
  if (!cached) {
    return null;
  }
  if (cached.expiresAt < Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  return JSON.parse(cached.value) as T;
}

export async function setCache<T>(
  key: string,
  value: T,
  ttlSeconds = ONE_DAY_SECONDS,
): Promise<void> {
  const payload = JSON.stringify(value);
  const client = getRedisClient();

  if (client) {
    try {
      if (client.status === "wait") {
        await client.connect();
      }
      await client.set(key, payload, "EX", ttlSeconds);
      return;
    } catch {
      // Redis 사용이 불가능할 때 메모리 캐시로 안전하게 대체한다.
    }
  }

  memoryCache.set(key, {
    value: payload,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function incrementCounter(key: string, ttlSeconds = ONE_DAY_SECONDS): Promise<number> {
  const client = getRedisClient();
  if (client) {
    try {
      if (client.status === "wait") {
        await client.connect();
      }
      const next = await client.incr(key);
      if (next === 1) {
        await client.expire(key, ttlSeconds);
      }
      return next;
    } catch {
      // Redis 실패 시 메모리 카운터로 폴백한다.
    }
  }

  const current = memoryCounters.get(key);
  if (!current || current.expiresAt < Date.now()) {
    memoryCounters.set(key, {
      value: 1,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    return 1;
  }
  const next = current.value + 1;
  memoryCounters.set(key, {
    value: next,
    expiresAt: current.expiresAt,
  });
  return next;
}

export async function getCounter(key: string): Promise<number> {
  const client = getRedisClient();
  if (client) {
    try {
      if (client.status === "wait") {
        await client.connect();
      }
      const value = await client.get(key);
      return value ? Number.parseInt(value, 10) : 0;
    } catch {
      // Redis 실패 시 메모리 카운터로 폴백한다.
    }
  }

  const current = memoryCounters.get(key);
  if (!current || current.expiresAt < Date.now()) {
    return 0;
  }
  return current.value;
}

export async function addToSortedSet(
  key: string,
  member: string,
  score: number,
  ttlSeconds = ONE_DAY_SECONDS,
): Promise<void> {
  const client = getRedisClient();
  if (client) {
    try {
      if (client.status === "wait") {
        await client.connect();
      }
      await client.zincrby(key, score, member);
      await client.expire(key, ttlSeconds);
      return;
    } catch {
      // Redis 실패 시 메모리 정렬셋으로 폴백한다.
    }
  }

  const existing = memorySortedSets.get(key);
  const scoreMap =
    !existing || existing.expiresAt < Date.now() ? new Map<string, number>() : existing.scoreMap;
  scoreMap.set(member, (scoreMap.get(member) ?? 0) + score);
  memorySortedSets.set(key, {
    scoreMap,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function getSortedSetTop(
  key: string,
  limit: number,
): Promise<Array<{ member: string; score: number }>> {
  const client = getRedisClient();
  if (client) {
    try {
      if (client.status === "wait") {
        await client.connect();
      }
      const rows = await client.zrevrange(key, 0, Math.max(0, limit - 1), "WITHSCORES");
      const results: Array<{ member: string; score: number }> = [];
      for (let index = 0; index < rows.length; index += 2) {
        const member = rows[index];
        const score = Number.parseFloat(rows[index + 1] ?? "0");
        results.push({ member, score });
      }
      return results;
    } catch {
      // Redis 실패 시 메모리 정렬셋으로 폴백한다.
    }
  }

  const existing = memorySortedSets.get(key);
  if (!existing || existing.expiresAt < Date.now()) {
    return [];
  }
  return Array.from(existing.scoreMap.entries())
    .map(([member, score]) => ({ member, score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
