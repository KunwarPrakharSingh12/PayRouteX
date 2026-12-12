package com.payroutex.provider;

/** Behaviour of a provider sandbox. Field names match the frontend ProviderConfig model. */
public record SandboxConfig(
        double successRate,
        double latencyMs,
        double failureRate,
        double timeoutRate,
        double rateLimitRps,
        double loadPct,
        boolean outage) {}
