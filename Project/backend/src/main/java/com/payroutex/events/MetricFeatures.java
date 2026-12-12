package com.payroutex.events;

import com.payroutex.model.HealthState;
import java.time.Instant;

/** Rolling-window features of one provider, the input of anomaly detection. */
public record MetricFeatures(
        String providerId,
        Instant at,
        HealthState state,
        int samples,
        double avgLatencyMs,
        double p95LatencyMs,
        double failureRate,
        double timeoutRate,
        double requestsPerSecond,
        double expectedRequestsPerSecond,
        double rateLimitedShare,
        double baselineLatencyMs,
        double baselineFailureRate,
        double baselineTimeoutRate,
        double trafficShare) {}
