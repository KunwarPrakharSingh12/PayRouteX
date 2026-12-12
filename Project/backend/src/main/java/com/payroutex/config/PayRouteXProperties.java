package com.payroutex.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Typed configuration. Secrets (JWT, user passwords, provider admin token) come from the environment only. */
@ConfigurationProperties("payroutex")
public record PayRouteXProperties(
        List<ProviderConfig> providers,
        @DefaultValue Health health,
        @DefaultValue Orchestration orchestration,
        @DefaultValue Traffic traffic,
        @DefaultValue Ml ml,
        @DefaultValue Kafka kafka,
        Security security,
        @DefaultValue Cors cors) {

    /** Reference behaviour of a provider sandbox: health baselines and capacity used for load scoring. */
    public record ProviderConfig(
            String id,
            String name,
            String baseUrl,
            @DefaultValue("99.0") double baselineSuccessRate,
            @DefaultValue("150") double baselineLatencyMs,
            @DefaultValue("0.3") double baselineTimeoutRate,
            @DefaultValue("8") double capacityRps) {}

    public record Health(
            @DefaultValue("20s") Duration window,
            @DefaultValue("1s") Duration evaluationInterval,
            @DefaultValue("10") int priorWeight,
            @DefaultValue("5") int latencyPriorWeight,
            @DefaultValue("0.80") double degradeBelow,
            @DefaultValue("3") int degradeAfterTicks,
            @DefaultValue("0.42") double tripBelow,
            @DefaultValue("0.40") double tripSuccessBelow,
            @DefaultValue("3") int tripAfterTicks,
            @DefaultValue("0.88") double recoverAbove,
            @DefaultValue("6") int recoverAfterTicks,
            @DefaultValue("6") int breakerConsecutiveFailures,
            @DefaultValue("2") int probesPerTick,
            @DefaultValue("1500") int probeMaxLatencyMs,
            @DefaultValue("8") int probesToRecover,
            @DefaultValue("0.10") double rampStart,
            @DefaultValue("0.05") double rampStep,
            @DefaultValue("10s") Duration metricBucket) {}

    public record Orchestration(
            @DefaultValue("3") int maxAttempts,
            @DefaultValue("2500ms") Duration attemptTimeout,
            @DefaultValue("1") int sameProviderRetries,
            @DefaultValue("40ms") Duration retryBackoff,
            @DefaultValue("30s") Duration breakerOpenDuration,
            @DefaultValue("20") int breakerWindow,
            @DefaultValue("60") int breakerFailureRatePercent) {}

    public record Traffic(
            @DefaultValue("true") boolean autostart,
            @DefaultValue("4.0") double baseRps) {}

    public record Ml(
            @DefaultValue("http://ml-service:8000") String baseUrl,
            @DefaultValue("1500ms") Duration timeout,
            @DefaultValue("true") boolean enabled) {}

    public record Kafka(
            @DefaultValue("true") boolean enabled,
            @DefaultValue("payroutex.events") String eventsTopic,
            @DefaultValue("payroutex.provider-metrics") String metricsTopic) {}

    public record Security(
            String jwtSecret,
            @DefaultValue("8h") Duration tokenTtl,
            String adminUsername,
            String adminPassword,
            String operatorUsername,
            String operatorPassword,
            String providerAdminToken,
            @DefaultValue("240") int rateLimitPerMinute,
            @DefaultValue("10") int loginRateLimitPerMinute) {}

    public record Cors(@DefaultValue("http://localhost:5173,http://localhost:8081") List<String> allowedOrigins) {}
}
