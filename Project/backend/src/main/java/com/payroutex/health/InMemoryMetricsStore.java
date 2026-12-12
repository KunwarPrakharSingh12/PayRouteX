package com.payroutex.health;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

/** Process-local store. Used when Redis is disabled or temporarily unavailable. */
public class InMemoryMetricsStore implements MetricsStore {
    private final Map<String, ConcurrentLinkedDeque<Sample>> windows = new ConcurrentHashMap<>();

    @Override
    public void add(String providerId, Sample sample) {
        windows.computeIfAbsent(providerId, k -> new ConcurrentLinkedDeque<>()).add(sample);
    }

    @Override
    public List<Sample> since(String providerId, long sinceMillis) {
        ConcurrentLinkedDeque<Sample> d = windows.get(providerId);
        if (d == null) return List.of();
        while (true) {
            Sample first = d.peekFirst();
            if (first == null || first.ts() >= sinceMillis) break;
            d.pollFirst();
        }
        return new ArrayList<>(d);
    }

    @Override
    public void clear(String providerId) {
        windows.remove(providerId);
    }

    @Override
    public void publishHealth(String providerId, Map<String, String> fields) {
        // Nothing to share with in a single process.
    }

    @Override
    public String backend() {
        return "memory";
    }
}
