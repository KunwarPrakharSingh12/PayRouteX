package com.payroutex.events;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payroutex.config.PayRouteXProperties;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.event.EventListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

/**
 * Publishes domain events to Kafka without ever blocking or failing the payment path.
 * Delivery is best effort: PostgreSQL stays the source of truth, so when the broker is unavailable events are
 * counted (metric payroutex.kafka.dropped) and logged, and the payment flow is unaffected.
 */
@Component
@ConditionalOnProperty(name = "payroutex.kafka.enabled", havingValue = "true", matchIfMissing = true)
public class KafkaEventRelay {
    private static final Logger log = LoggerFactory.getLogger(KafkaEventRelay.class);
    private static final int QUEUE_CAPACITY = 2000;

    private final KafkaTemplate<String, String> kafka;
    private final ObjectMapper mapper;
    private final String topic;
    private final Counter dropped;
    private final Counter sent;
    private final ThreadPoolExecutor sender = new ThreadPoolExecutor(1, 1, 0L, TimeUnit.MILLISECONDS,
            new ArrayBlockingQueue<>(QUEUE_CAPACITY), r -> {
                Thread t = new Thread(r, "kafka-event-relay");
                t.setDaemon(true);
                return t;
            });

    public KafkaEventRelay(KafkaTemplate<String, String> kafka, ObjectMapper mapper, PayRouteXProperties props, MeterRegistry meters) {
        this.kafka = kafka;
        this.mapper = mapper;
        this.topic = props.kafka().eventsTopic();
        this.dropped = meters.counter("payroutex.kafka.dropped");
        this.sent = meters.counter("payroutex.kafka.sent");
    }

    @EventListener
    public void on(DomainEvent event) {
        try {
            sender.execute(() -> send(event));
        } catch (RejectedExecutionException e) {
            dropped.increment();
            log.warn("Kafka relay queue full; dropped {}", event.type());
        }
    }

    private void send(DomainEvent event) {
        try {
            String key = event.providerId() != null ? event.providerId() : event.type().name();
            kafka.send(topic, key, mapper.writeValueAsString(event)).whenComplete((r, ex) -> {
                if (ex != null) {
                    dropped.increment();
                    log.warn("Kafka publish failed for {}: {}", event.type(), ex.getMessage());
                } else {
                    sent.increment();
                }
            });
        } catch (JsonProcessingException e) {
            dropped.increment();
            log.error("Cannot serialise event {}", event.type(), e);
        } catch (RuntimeException e) {
            dropped.increment();
            log.warn("Kafka unavailable, event {} dropped: {}", event.type(), e.getMessage());
        }
    }
}
