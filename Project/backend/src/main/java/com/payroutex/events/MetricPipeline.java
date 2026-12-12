package com.payroutex.events;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payroutex.anomaly.AnomalyService;
import com.payroutex.config.PayRouteXProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

/**
 * Provider metric snapshots flow monitor -> Kafka -> anomaly detector when Kafka is enabled.
 * With Kafka disabled they are handed to the detector in-process, so detection keeps working.
 */
@Configuration
public class MetricPipeline {
    private static final Logger log = LoggerFactory.getLogger(MetricPipeline.class);

    @Bean
    @ConditionalOnProperty(name = "payroutex.kafka.enabled", havingValue = "false")
    MetricSink directSink(AnomalyService anomalies) {
        return anomalies::evaluate;
    }

    @Bean
    @ConditionalOnProperty(name = "payroutex.kafka.enabled", havingValue = "true", matchIfMissing = true)
    MetricSink kafkaSink(KafkaTemplate<String, String> kafka, ObjectMapper mapper, PayRouteXProperties props, AnomalyService anomalies) {
        String topic = props.kafka().metricsTopic();
        return features -> {
            try {
                kafka.send(topic, features.providerId(), mapper.writeValueAsString(features));
            } catch (JsonProcessingException e) {
                log.error("Cannot serialise metric features", e);
            } catch (RuntimeException e) {
                // Broker unavailable: fall back to in-process evaluation so anomaly detection is not lost.
                log.warn("Kafka unavailable for metrics, evaluating in-process: {}", e.getMessage());
                anomalies.evaluate(features);
            }
        };
    }

    @Component
    @ConditionalOnProperty(name = "payroutex.kafka.enabled", havingValue = "true", matchIfMissing = true)
    static class MetricConsumer {
        private final ObjectMapper mapper;
        private final AnomalyService anomalies;

        MetricConsumer(ObjectMapper mapper, AnomalyService anomalies) {
            this.mapper = mapper;
            this.anomalies = anomalies;
        }

        @KafkaListener(topics = "${payroutex.kafka.metrics-topic:payroutex.provider-metrics}", groupId = "payroutex-anomaly-detector")
        void onMetrics(String payload) {
            try {
                anomalies.evaluate(mapper.readValue(payload, MetricFeatures.class));
            } catch (JsonProcessingException e) {
                log.error("Discarding malformed metric message", e);
            }
        }
    }
}
