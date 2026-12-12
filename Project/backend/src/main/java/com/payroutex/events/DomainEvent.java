package com.payroutex.events;

import java.time.Instant;
import java.util.Map;

/** Business event published to Kafka (when enabled) and to the live stream. */
public record DomainEvent(Type type, String providerId, Map<String, Object> data, Instant at) {

    public enum Type {
        PAYMENT_CREATED,
        PAYMENT_ATTEMPTED,
        PAYMENT_COMPLETED,
        PAYMENT_FAILED,
        PROVIDER_METRIC_UPDATED,
        PROVIDER_HEALTH_CHANGED,
        ROUTING_DECISION,
        ANOMALY_DETECTED,
        INCIDENT_CREATED,
        INCIDENT_RESOLVED,
        PROVIDER_RECOVERED
    }

    public static DomainEvent of(Type type, String providerId, Map<String, Object> data) {
        return new DomainEvent(type, providerId, data, Instant.now());
    }
}
