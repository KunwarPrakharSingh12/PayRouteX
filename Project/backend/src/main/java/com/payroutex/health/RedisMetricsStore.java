package com.payroutex.health;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.data.redis.core.StringRedisTemplate;

/**
 * Redis-backed rolling window: one sorted set per provider (score = timestamp) plus a hash with the published
 * health snapshot. All methods throw on Redis errors; {@link ResilientMetricsStore} decides how to degrade.
 */
public class RedisMetricsStore implements MetricsStore {
    static final String WINDOW_KEY = "prx:window:";
    static final String HEALTH_KEY = "prx:health:";
    private static final long KEY_TTL_SECONDS = 600;

    private final StringRedisTemplate redis;
    private final AtomicLong nonce = new AtomicLong();

    public RedisMetricsStore(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public void add(String providerId, Sample s) {
        String key = WINDOW_KEY + providerId;
        redis.opsForZSet().add(key, s.encode(nonce.incrementAndGet()), s.ts());
        redis.expire(key, java.time.Duration.ofSeconds(KEY_TTL_SECONDS));
    }

    @Override
    public List<Sample> since(String providerId, long sinceMillis) {
        String key = WINDOW_KEY + providerId;
        redis.opsForZSet().removeRangeByScore(key, Double.NEGATIVE_INFINITY, sinceMillis - 1);
        Set<String> raw = redis.opsForZSet().rangeByScore(key, sinceMillis, Double.POSITIVE_INFINITY);
        List<Sample> out = new ArrayList<>();
        if (raw != null) raw.forEach(r -> out.add(Sample.decode(r)));
        return out;
    }

    @Override
    public void clear(String providerId) {
        redis.delete(WINDOW_KEY + providerId);
    }

    @Override
    public void publishHealth(String providerId, Map<String, String> fields) {
        String key = HEALTH_KEY + providerId;
        redis.opsForHash().putAll(key, fields);
        redis.expire(key, java.time.Duration.ofSeconds(KEY_TTL_SECONDS));
    }

    @Override
    public String backend() {
        return "redis";
    }
}
