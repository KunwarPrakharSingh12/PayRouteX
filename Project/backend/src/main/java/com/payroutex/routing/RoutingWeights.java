package com.payroutex.routing;

/** Configurable weights of the routing score. The four component weights must sum to 1. */
public record RoutingWeights(double success, double latency, double health, double load, double degradedPenalty) {

    public static final RoutingWeights DEFAULT = new RoutingWeights(0.40, 0.30, 0.20, 0.10, 0.80);
    private static final double SUM_TOLERANCE = 0.005;

    public RoutingWeights {
        for (double w : new double[] {success, latency, health, load}) {
            if (w < 0 || w > 1) throw new IllegalArgumentException("Weights must be between 0 and 1");
        }
        if (Math.abs(success + latency + health + load - 1.0) > SUM_TOLERANCE) {
            throw new IllegalArgumentException("Routing weights must sum to 1.00");
        }
        if (degradedPenalty <= 0 || degradedPenalty > 1) {
            throw new IllegalArgumentException("Degraded penalty must be in (0, 1]");
        }
    }
}
