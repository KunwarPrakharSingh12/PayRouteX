package com.payroutex.health;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Prefers Redis and degrades to a process-local window when Redis fails; Redis is retried after a cool-down.
 * Payment state lives in PostgreSQL only, so a Redis outage can reduce metric continuity but never corrupts payments.
 */
public class ResilientMetricsStore implements MetricsStore {
    private static final Logger log = LoggerFactory.getLogger(ResilientMetricsStore.class);

    private final MetricsStore redis; // null when Redis is disabled
    private final MetricsStore memory = new InMemoryMetricsStore();
    private final long retryAfterMillis;
    private final AtomicLong redisDownUntil = new AtomicLong(0);
    private volatile boolean degraded;

    public ResilientMetricsStore(MetricsStore redis, Duration retryAfter) {
        this.redis = redis;
        this.retryAfterMillis = retryAfter.toMillis();
    }

    private boolean redisUsable() {
        return redis != null && System.currentTimeMillis() >= redisDownUntil.get();
    }

    private void redisFailed(RuntimeException e) {
        redisDownUntil.set(System.currentTimeMillis() + retryAfterMillis);
        if (!degraded) log.warn("Redis unavailable, falling back to in-memory metrics window: {}", e.getMessage());
        degraded = true;
    }

    private void redisOk() {
        if (degraded) log.info("Redis available again, resuming Redis-backed metrics window");
        degraded = false;
    }

    @Override
    public void add(String providerId, Sample s) {
        memory.add(providerId, s);
        if (redisUsable()) {
            try {
                redis.add(providerId, s);
                redisOk();
            } catch (RuntimeException e) {
                redisFailed(e);
            }
        }
    }

    @Override
    public List<Sample> since(String providerId, long sinceMillis) {
        List<Sample> local = memory.since(providerId, sinceMillis);
        if (redisUsable()) {
            try {
                List<Sample> shared = redis.since(providerId, sinceMillis);
                redisOk();
                return shared;
            } catch (RuntimeException e) {
                redisFailed(e);
            }
        }
        return local;
    }

    @Override
    public void clear(String providerId) {
        memory.clear(providerId);
        if (redisUsable()) {
            try {
                redis.clear(providerId);
            } catch (RuntimeException e) {
                redisFailed(e);
            }
        }
    }

    @Override
    public void publishHealth(String providerId, Map<String, String> fields) {
        if (!redisUsable()) return;
        try {
            redis.publishHealth(providerId, fields);
            redisOk();
        } catch (RuntimeException e) {
            redisFailed(e);
        }
    }

    public boolean degraded() {
        return redis != null && degraded;
    }

    public boolean redisEnabled() {
        return redis != null;
    }

    @Override
    public String backend() {
        return redis == null ? "memory" : degraded ? "memory (redis unavailable)" : "redis";
    }
}
