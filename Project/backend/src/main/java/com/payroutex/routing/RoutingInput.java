package com.payroutex.routing;

import com.payroutex.model.HealthState;

/** Snapshot of one provider as seen by the router. */
public record RoutingInput(
        String providerId,
        HealthState state,
        double successRate,
        double avgLatencyMs,
        double healthScore,
        double load,
        boolean recovering,
        double recoveryRamp) {}
