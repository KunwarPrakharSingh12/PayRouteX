package com.payroutex.health;

import java.util.List;
import java.util.Map;

/** Rolling-window store for provider call samples and the published health state. */
public interface MetricsStore {

    void add(String providerId, Sample sample);

    /** Samples with timestamp >= sinceMillis, oldest first. Also trims anything older. */
    List<Sample> since(String providerId, long sinceMillis);

    void clear(String providerId);

    /** Publishes the latest health snapshot of a provider for other instances and operators (best effort). */
    void publishHealth(String providerId, Map<String, String> fields);

    /** Short description of the active backing store, for the System Health page. */
    String backend();
}
